import csv
import io
import math
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from DB import ALLOWED_TRANSITIONS, CarrierSlot, EcoProblem, User, get_db, utc_now_iso
from audit import write_audit_log
from mailer import send_notification_async
from pdf_report import build_esg_pdf
from security import get_current_user, get_optional_current_user, require_role
import checking

router = APIRouter(prefix="/api/problems", tags=["Eco Problems"])

PAYOUT_BY_SCALE = {
    "small": (2500.0, 1.5, 15.0, 0.25, 2, 2, "Мало (1–2 мешка, 1 чел.)"),
    "medium": (6000.0, 3.0, 55.0, 0.85, 7, 4, "Средне (5–8 мешков, 3 чел.)"),
    "large": (15000.0, 6.0, 180.0, 2.50, 16, 8, "Крупно (нужен грузовик)"),
}

ACTIVE_FOR_DEDUP = {"reported", "verified", "assigned", "in_progress", "review_pending", "rework"}


def _parse_lat_lng(coord_str: Optional[str]) -> Optional[tuple[float, float]]:
    if not coord_str:
        return None
    parts = [p.strip() for p in coord_str.split(",")]
    if len(parts) < 2:
        return None
    try:
        return float(parts[0]), float(parts[1])
    except ValueError:
        return None


def _haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _assert_transition(problem: EcoProblem, target_status: str):
    allowed = ALLOWED_TRANSITIONS.get(problem.status, set())
    if target_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Недопустимый переход статуса: {problem.status} -> {target_status}",
        )


def _find_nearby_active(db: Session, lat: float, lng: float, radius_m: float = 50.0) -> list[dict]:
    active = db.query(EcoProblem).filter(EcoProblem.status.in_(ACTIVE_FOR_DEDUP)).all()
    matches = []
    for p in active:
        ll = _parse_lat_lng(p.coordinates)
        if not ll:
            continue
        dist = _haversine_meters(lat, lng, ll[0], ll[1])
        if dist <= radius_m:
            matches.append({"id": p.id, "distance_m": round(dist, 1), "status": p.status, "fractions": p.fractions})
    return matches


@router.get("/check-duplicate")
def check_nearby_duplicate(
    lat: float = Query(...),
    lng: float = Query(...),
    radius_m: float = Query(50.0, ge=5.0, le=500.0),
    db: Session = Depends(get_db),
):
    matches = _find_nearby_active(db, lat, lng, radius_m=radius_m)
    return {"duplicates": matches}


@router.post("", response_model=checking.EcoProblemResponse, status_code=status.HTTP_201_CREATED)
def create_eco_problem(
    problem_in: checking.EcoProblemCreate,
    background_tasks: BackgroundTasks,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    scale = problem_in.scale if problem_in.scale in PAYOUT_BY_SCALE else "small"
    payout, hours, def_kg, def_vol, def_bags, def_gloves, def_label = PAYOUT_BY_SCALE[scale]

    fractions = (problem_in.fractions or "ПЭТ / Смешанный ТБО").strip()
    scale_label = problem_in.scale_label or def_label
    is_hazardous = bool(problem_in.is_hazardous)

    initial_status = "hazardous" if is_hazardous else "reported"
    auto_desc = (problem_in.description or "").strip() or f"{fractions} · {scale_label}"

    new_problem = EcoProblem(
        coordinates=problem_in.coordinates,
        district=problem_in.district or "Центр",
        project_name=problem_in.project_name or "Пилот Алматы",
        description=auto_desc,
        status=initial_status,
        author_id=current_user.id if current_user else None,
        device_id=problem_in.device_id,
        payout_amount=payout,
        volunteer_hours=hours,
        estimated_weight_kg=problem_in.estimated_weight_kg or def_kg,
        estimated_volume_m3=problem_in.estimated_volume_m3 or def_vol,
        fractions=fractions,
        scale=scale,
        scale_label=scale_label,
        bags_120l=problem_in.bags_120l or def_bags,
        gloves_pairs=problem_in.gloves_pairs or def_gloves,
        is_hazardous=is_hazardous,
        hazard_reason=problem_in.hazard_reason,
        ai_advice=problem_in.ai_advice or "Соблюдайте технику безопасности и используйте перчатки.",
        photo_path=problem_in.photo_path,
        photo_hash=problem_in.photo_hash,
        photo_uploaded_at=problem_in.photo_uploaded_at or utc_now_iso(),
        exif_timestamp=problem_in.exif_timestamp,
        created_at=utc_now_iso(),
    )
    db.add(new_problem)
    db.commit()
    db.refresh(new_problem)

    write_audit_log(
        db,
        user=current_user,
        action="problem_reported" if not is_hazardous else "hazardous_reported",
        entity_id=new_problem.id,
        new_value=initial_status,
        reason=problem_in.hazard_reason,
    )
    db.commit()

    if is_hazardous:
        coords = db.query(User).filter(User.role.in_(["coordinator", "admin"])).all()
        background_tasks.add_task(
            send_notification_async,
            [u.Email for u in coords],
            f"[СПЕЦРЕЕСТР] Опасные отходы: точка #{new_problem.id}",
            f"Зафиксированы опасные отходы ({new_problem.hazard_reason or fractions}) по координатам {new_problem.coordinates}.",
        )

    return new_problem


@router.get("", response_model=List[checking.EcoProblemResponse])
def get_all_problems(
    status_filter: Optional[str] = Query(None, alias="status"),
    district: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(EcoProblem)
    if status_filter:
        q = q.filter(EcoProblem.status == status_filter)
    if district:
        q = q.filter(EcoProblem.district == district)
    return q.order_by(EcoProblem.id.desc()).all()


@router.post("/{problem_id}/confirm-duplicate", response_model=checking.EcoProblemResponse)
def confirm_duplicate(
    problem_id: int,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")
    problem.confirmations_count = (problem.confirmations_count or 1) + 1
    write_audit_log(
        db,
        user=current_user,
        action="duplicate_confirmed",
        entity_id=problem.id,
        new_value=str(problem.confirmations_count),
    )
    db.commit()
    db.refresh(problem)
    return problem


@router.post("/{problem_id}/flag", response_model=checking.EcoProblemResponse)
def flag_problem(
    problem_id: int,
    payload: checking.FlagProblemRequest,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")
    problem.is_flagged = True
    problem.flag_reason = payload.reason
    write_audit_log(
        db,
        user=current_user,
        action="problem_flagged",
        entity_id=problem.id,
        new_value="flagged",
        reason=payload.reason,
    )
    db.commit()
    db.refresh(problem)
    return problem


@router.post("/{problem_id}/verify", response_model=checking.EcoProblemResponse)
def verify_problem(
    problem_id: int,
    decision: checking.VerifyDecision,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(["coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    target_status = "verified" if decision.approved else "rejected"
    _assert_transition(problem, target_status)

    if not decision.approved and not (decision.reason and decision.reason.strip()):
        raise HTTPException(status_code=400, detail="При отклонении заявки необходимо указать причину.")

    old_status = problem.status
    problem.status = target_status
    if not decision.approved:
        problem.rejection_reason = decision.reason.strip()

    write_audit_log(
        db,
        user=current_user,
        action="problem_verified" if decision.approved else "problem_rejected",
        entity_id=problem.id,
        old_value=old_status,
        new_value=target_status,
        reason=decision.reason,
    )
    db.commit()
    db.refresh(problem)

    if problem.author_id:
        author = db.query(User).filter(User.id == problem.author_id).first()
        if author:
            background_tasks.add_task(
                send_notification_async,
                [author.Email],
                f"Заявка #{problem.id}: статус {target_status}",
                f"Статус вашей заявки #{problem.id} изменен на {target_status}."
                + (f" Причина: {problem.rejection_reason}" if problem.rejection_reason else ""),
            )
    return problem


@router.post("/{problem_id}/assign", response_model=checking.EcoProblemResponse)
def assign_slot_and_executor(
    problem_id: int,
    payload: checking.AssignSlotRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(["coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    _assert_transition(problem, "assigned")

    slot = db.query(CarrierSlot).filter(CarrierSlot.id == payload.carrier_slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Слот перевозчика не найден")
    if slot.status != "open" or slot.current_load >= slot.capacity:
        raise HTTPException(status_code=400, detail="Выбранный слот переполнен или закрыт")

    old_status = problem.status
    slot.current_load += 1
    if slot.current_load >= slot.capacity:
        slot.status = "full"

    problem.carrier_slot_id = slot.id
    problem.carrier_slot = f"{slot.carrier_name} · {slot.slot_window}"
    if payload.executor_id:
        problem.executor_id = payload.executor_id
    problem.status = "assigned"

    write_audit_log(
        db,
        user=current_user,
        action="slot_assigned",
        entity_id=problem.id,
        old_value=old_status,
        new_value="assigned",
        reason=problem.carrier_slot,
    )
    db.commit()
    db.refresh(problem)

    if payload.executor_id:
        ex = db.query(User).filter(User.id == payload.executor_id).first()
        if ex:
            background_tasks.add_task(
                send_notification_async,
                [ex.Email],
                f"Назначен вывоз по заявке #{problem.id}",
                f"Вам назначена точка #{problem.id} ({problem.coordinates}), слот: {problem.carrier_slot}.",
            )
    return problem


@router.post("/{problem_id}/take", response_model=checking.EcoProblemResponse)
def take_problem_in_work(
    problem_id: int,
    payload: checking.TakeWorkRequest,
    current_user: User = Depends(require_role(["executor", "coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    _assert_transition(problem, "in_progress")

    old_status = problem.status
    problem.executor_id = current_user.id
    problem.work_mode = payload.work_mode
    problem.status = "in_progress"

    write_audit_log(
        db,
        user=current_user,
        action="work_started",
        entity_id=problem.id,
        old_value=old_status,
        new_value="in_progress",
        reason=payload.work_mode,
    )
    db.commit()
    db.refresh(problem)
    return problem


@router.post("/{problem_id}/complete", response_model=checking.EcoProblemResponse)
def submit_after_photo(
    problem_id: int,
    payload: checking.CompleteWorkRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(["executor", "coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    _assert_transition(problem, "review_pending")

    if problem.executor_id and problem.executor_id != current_user.id and current_user.role not in ("coordinator", "admin"):
        raise HTTPException(status_code=403, detail="Эта задача закреплена за другим исполнителем")

    before_ll = _parse_lat_lng(problem.coordinates)
    after_ll = _parse_lat_lng(payload.after_coordinates)
    distance_m = 0.0
    if before_ll and after_ll:
        distance_m = _haversine_meters(before_ll[0], before_ll[1], after_ll[0], after_ll[1])
        if distance_m > 50.0:
            raise HTTPException(
                status_code=400,
                detail=f"GPS-координаты фото «После» отличаются от точки на {distance_m:.0f} м (допуск до 50 м).",
            )

    old_status = problem.status
    now_iso = utc_now_iso()
    problem.after_photo_path = payload.after_photo_path
    problem.after_photo_hash = payload.after_photo_hash
    problem.after_uploaded_at = now_iso
    problem.after_server_timestamp = now_iso
    problem.after_coordinates = payload.after_coordinates
    problem.gps_distance_m = round(distance_m, 1)
    if payload.exif_timestamp:
        problem.exif_timestamp = payload.exif_timestamp
    problem.status = "review_pending"

    write_audit_log(
        db,
        user=current_user,
        action="after_photo_submitted",
        entity_id=problem.id,
        old_value=old_status,
        new_value="review_pending",
        reason=f"gps_dist={problem.gps_distance_m}m",
    )
    db.commit()
    db.refresh(problem)

    coords = db.query(User).filter(User.role.in_(["coordinator", "admin"])).all()
    background_tasks.add_task(
        send_notification_async,
        [u.Email for u in coords],
        f"Заявка #{problem.id} ожидает проверки (review_pending)",
        f"Исполнитель загрузил фото «После» по точке #{problem.id}. Отклонение GPS: {problem.gps_distance_m} м.",
    )
    return problem


@router.post("/{problem_id}/rework", response_model=checking.EcoProblemResponse)
def send_to_rework(
    problem_id: int,
    payload: checking.ReworkRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(["coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    _assert_transition(problem, "rework")

    old_status = problem.status
    problem.status = "rework"
    problem.rework_comment = payload.comment.strip()

    write_audit_log(
        db,
        user=current_user,
        action="sent_to_rework",
        entity_id=problem.id,
        old_value=old_status,
        new_value="rework",
        reason=problem.rework_comment,
    )
    db.commit()
    db.refresh(problem)

    if problem.executor_id:
        ex = db.query(User).filter(User.id == problem.executor_id).first()
        if ex:
            background_tasks.add_task(
                send_notification_async,
                [ex.Email],
                f"Возврат на доработку: заявка #{problem.id}",
                f"Координатор вернул точку #{problem.id} на доработку. Комментарий: {problem.rework_comment}",
            )
    return problem


@router.post("/{problem_id}/confirm-completed", response_model=checking.EcoProblemResponse)
def confirm_completed(
    problem_id: int,
    payload: checking.ConfirmCompletedRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(["coordinator", "admin"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")

    _assert_transition(problem, "completed")

    old_status = problem.status
    problem.status = "completed"
    problem.completed_at = utc_now_iso()
    # Фактический вес/объём никогда не подменяются оценкой
    problem.actual_weight_kg = payload.actual_weight_kg
    problem.actual_volume_m3 = payload.actual_volume_m3

    if not problem.payout_unlocked and problem.executor_id:
        executor = db.query(User).filter(User.id == problem.executor_id).first()
        if executor:
            if problem.work_mode == "paid":
                executor.earned_payout = round((executor.earned_payout or 0.0) + (problem.payout_amount or 0.0), 2)
            else:
                executor.verified_hours = round((executor.verified_hours or 0.0) + (problem.volunteer_hours or 0.0), 2)
        problem.payout_unlocked = True

    write_audit_log(
        db,
        user=current_user,
        action="pickup_completed",
        entity_id=problem.id,
        old_value=old_status,
        new_value="completed",
        reason=f"actual_kg={problem.actual_weight_kg}, actual_m3={problem.actual_volume_m3}",
    )
    db.commit()
    db.refresh(problem)

    notify_emails = []
    if problem.executor_id:
        ex = db.query(User).filter(User.id == problem.executor_id).first()
        if ex:
            notify_emails.append(ex.Email)
    if problem.author_id:
        au = db.query(User).filter(User.id == problem.author_id).first()
        if au:
            notify_emails.append(au.Email)
    if notify_emails:
        background_tasks.add_task(
            send_notification_async,
            notify_emails,
            f"Вывоз подтвержден: заявка #{problem.id}",
            f"Уборка точки #{problem.id} завершена (completed). Данные включены в ESG-отчетность.",
        )

    return problem


def _build_esg_report_data(
    db: Session,
    date_from: Optional[str],
    date_to: Optional[str],
    district: Optional[str],
    project_name: Optional[str],
) -> dict:
    q = db.query(EcoProblem).filter(EcoProblem.status == "completed")
    if district:
        q = q.filter(EcoProblem.district == district)
    if project_name:
        q = q.filter(EcoProblem.project_name == project_name)

    rows = q.order_by(EcoProblem.id.desc()).all()

    filtered: list[EcoProblem] = []
    for p in rows:
        ts = (p.completed_at or p.created_at or "")[:10]
        if date_from and ts and ts < date_from:
            continue
        if date_to and ts and ts > date_to:
            continue
        filtered.append(p)

    measured_weights = [p.actual_weight_kg for p in filtered if p.actual_weight_kg is not None]
    measured_volumes = [p.actual_volume_m3 for p in filtered if p.actual_volume_m3 is not None]

    total_payouts = round(sum((p.payout_amount or 0.0) for p in filtered if p.work_mode == "paid"), 2)
    total_hours = round(sum((p.volunteer_hours or 0.0) for p in filtered if p.work_mode != "paid"), 1)

    return {
        "generated_at": utc_now_iso(),
        "filters": {
            "date_from": date_from,
            "date_to": date_to,
            "district": district,
            "project_name": project_name,
        },
        "methodology": (
            "Учитываются исключительно заявки в статусе 'completed' с загруженными фото До/После, "
            "GPS-сверкой (<=50 м) и подтверждением вывоза координатором. Фактический вес/объём "
            "отражается только при наличии реального замера и никогда не подменяется оценкой."
        ),
        "completed_count": len(filtered),
        "verified_hours": total_hours,
        "total_payouts": total_payouts,
        "actual_weight_kg": round(sum(measured_weights), 2) if measured_weights else None,
        "actual_volume_m3": round(sum(measured_volumes), 2) if measured_volumes else None,
        "verified_cases": [
            {
                "id": p.id,
                "district": p.district,
                "project_name": p.project_name,
                "coordinates": p.coordinates,
                "fractions": p.fractions or "Смешанный ТБО",
                "estimated_weight_kg": p.estimated_weight_kg,
                "estimated_volume_m3": p.estimated_volume_m3,
                "actual_weight_kg": p.actual_weight_kg,
                "actual_volume_m3": p.actual_volume_m3,
                "carrier_slot": p.carrier_slot,
                "gps_distance_m": p.gps_distance_m,
                "photo_path": p.photo_path,
                "photo_uploaded_at": p.photo_uploaded_at,
                "after_photo_path": p.after_photo_path,
                "after_server_timestamp": p.after_server_timestamp,
                "completed_at": p.completed_at,
            }
            for p in filtered
        ],
    }


@router.get("/esg-report")
def get_esg_report(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    project_name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    return _build_esg_report_data(db, date_from, date_to, district, project_name)


@router.get("/esg-report.csv")
def export_esg_csv(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    project_name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    report = _build_esg_report_data(db, date_from, date_to, district, project_name)
    buf = io.StringIO()
    buf.write("\ufeff")
    writer = csv.writer(buf, delimiter=";")
    writer.writerow(["Отчёт ESG EcoVolunteers", f"Сформирован: {report['generated_at']}"])
    writer.writerow([
        "Фильтры",
        f"Период: {date_from or 'все'}..{date_to or 'все'}",
        f"Район: {district or 'все'}",
        f"Проект: {project_name or 'все'}",
    ])
    writer.writerow(["Методика", report["methodology"]])
    writer.writerow([])
    writer.writerow([
        "ID",
        "Район",
        "Проект",
        "Координаты",
        "Фракции",
        "Факт. вес (кг)",
        "Факт. объём (м3)",
        "Оценка (кг)",
        "Слот ТБО",
        "GPS До/После (м)",
        "Время До",
        "Время После (сервер)",
        "Завершено",
    ])
    for c in report["verified_cases"]:
        writer.writerow([
            c["id"],
            c["district"],
            c["project_name"],
            c["coordinates"],
            c["fractions"],
            c["actual_weight_kg"] if c["actual_weight_kg"] is not None else "не измерялось",
            c["actual_volume_m3"] if c["actual_volume_m3"] is not None else "не измерялось",
            c["estimated_weight_kg"],
            c["carrier_slot"] or "",
            c["gps_distance_m"] if c["gps_distance_m"] is not None else "",
            c["photo_uploaded_at"] or "",
            c["after_server_timestamp"] or "",
            c["completed_at"] or "",
        ])

    return Response(
        content=buf.getvalue().encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="esg_report.csv"'},
    )


@router.get("/esg-report.pdf")
def export_esg_pdf(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    project_name: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    report = _build_esg_report_data(db, date_from, date_to, district, project_name)
    pdf_bytes = build_esg_pdf(report, report["filters"])
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="esg_report.pdf"'},
    )
