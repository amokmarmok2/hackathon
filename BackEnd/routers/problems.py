import base64
import csv
import io
import math
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Response, status
from PIL import Image
from sqlalchemy.orm import Session

from DB import get_db, EcoProblem, User
from parsing import extract_exif_metadata
from security import get_current_user, get_optional_current_user, require_role
import checking

router = APIRouter(prefix="/api/problems", tags=["Eco Problems"])

CARRIER_SLOTS = [
    "Сегодня 18:00–20:00 · ЭкоЛогистик #4",
    "Завтра 09:00–11:00 · СпецАвтоТБО #2",
    "Завтра 14:00–16:00 · GreenLine Almaty #7",
]

PAYOUT_BY_SCALE = {
    "small": (2500.0, 1.5, 15.0, 2, 2, "Мало (1–2 мешка, 1 чел.)"),
    "medium": (6000.0, 3.0, 55.0, 7, 4, "Средне (5–8 мешков, 3 чел.)"),
    "large": (15000.0, 6.0, 180.0, 16, 8, "Крупно (нужен грузовик)"),
}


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


def _extract_exif_dt_from_data_url(data_url: str) -> Optional[datetime]:
    try:
        if "," in data_url and data_url.startswith("data:"):
            _, b64_part = data_url.split(",", 1)
            raw = base64.b64decode(b64_part)
            img = Image.open(io.BytesIO(raw))
            meta = extract_exif_metadata(img)
            if meta.get("exif_timestamp"):
                return datetime.fromisoformat(meta["exif_timestamp"])
    except Exception:
        pass
    return None


@router.get("/slots")
def get_carrier_slots():
    return {"slots": CARRIER_SLOTS}


@router.post("", response_model=checking.EcoProblemResponse, status_code=status.HTTP_201_CREATED)
def create_eco_problem(
    problem_in: checking.EcoProblemCreate,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    scale = problem_in.scale if problem_in.scale in PAYOUT_BY_SCALE else "small"
    payout, hours, default_kg, default_bags, default_gloves, default_label = PAYOUT_BY_SCALE[scale]

    fractions = (problem_in.fractions or problem_in.trash_type or "ПЭТ / Смешанный ТБО").strip()
    scale_label = problem_in.scale_label or default_label
    bags_120l = problem_in.bags_120l or default_bags
    gloves_pairs = problem_in.gloves_pairs or default_gloves
    estimated_kg = problem_in.estimated_kg or default_kg
    is_hazardous = bool(problem_in.is_hazardous)

    if is_hazardous:
        initial_status = "hazardous_forwarded"
    elif problem_in.carrier_slot:
        initial_status = "available"
    else:
        initial_status = "awaiting_slot"

    auto_desc = problem_in.description.strip() if problem_in.description else ""
    if not auto_desc:
        auto_desc = f"{fractions} · {scale_label} · {bags_120l} мешков (120 л)"

    new_problem = EcoProblem(
        coordinates=problem_in.coordinates,
        description=auto_desc,
        photo_url=problem_in.photo_url,
        status=initial_status,
        author_id=current_user.id if current_user else None,
        device_id=problem_in.device_id,
        payout_amount=payout,
        volunteer_hours=hours,
        fractions=fractions,
        scale=scale,
        scale_label=scale_label,
        bags_120l=bags_120l,
        gloves_pairs=gloves_pairs,
        estimated_kg=estimated_kg,
        is_hazardous=is_hazardous,
        hazard_reason=problem_in.hazard_reason,
        pollution_score=problem_in.pollution_score or 0,
        trash_type=fractions.split("/")[0].strip(),
        ai_advice=problem_in.ai_advice or "Соблюдайте технику безопасности и используйте перчатки.",
        carrier_slot=problem_in.carrier_slot,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
    db.add(new_problem)
    db.commit()
    db.refresh(new_problem)
    return new_problem


@router.get("", response_model=List[checking.EcoProblemResponse])
def get_all_problems(db: Session = Depends(get_db)):
    return db.query(EcoProblem).order_by(EcoProblem.id.desc()).all()


@router.patch("/{problem_id}/assign-slot", response_model=checking.EcoProblemResponse)
def assign_carrier_slot(
    problem_id: int,
    payload: checking.CarrierSlotAssign,
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")
    if problem.is_hazardous:
        raise HTTPException(status_code=400, detail="Опасные отходы передаются только в спецслужбы")

    problem.carrier_slot = payload.carrier_slot
    if problem.status == "awaiting_slot":
        problem.status = "available"
    db.commit()
    db.refresh(problem)
    return problem


@router.post("/{problem_id}/take", response_model=checking.EcoProblemResponse)
def take_problem_in_work(
    problem_id: int,
    payload: checking.TakeWorkRequest,
    current_user: User = Depends(require_role(["executor", "b2b_client", "dispatcher"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")
    if problem.is_hazardous or problem.status == "hazardous_forwarded":
        raise HTTPException(status_code=403, detail="Опасные отходы заблокированы для обычных исполнителей")
    if problem.status == "awaiting_slot" or not problem.carrier_slot:
        raise HTTPException(status_code=400, detail="Сначала привяжите слот вывоза перевозчика ТБО")
    if problem.status != "available":
        raise HTTPException(status_code=400, detail="Точка уже в работе или завершена")

    problem.executor_id = current_user.id
    problem.work_mode = payload.work_mode
    problem.status = "in_progress"
    db.commit()
    db.refresh(problem)
    return problem


@router.post("/{problem_id}/complete", response_model=checking.EcoProblemResponse)
def complete_work_after_photo(
    problem_id: int,
    payload: checking.CompleteWorkRequest,
    current_user: User = Depends(require_role(["executor", "b2b_client", "dispatcher"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")
    if problem.status != "in_progress":
        raise HTTPException(status_code=400, detail="Сначала возьмите точку в работу")

    # 1. Проверка совпадения GPS-координат (допуск до 50 метров)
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

    # 2. Проверка свежести EXIF-метаданных (защита от старых фото из галереи)
    exif_dt = _extract_exif_dt_from_data_url(payload.after_photo_url)
    if not exif_dt and payload.exif_timestamp:
        try:
            exif_dt = datetime.fromisoformat(payload.exif_timestamp.replace("Z", "+00:00"))
        except ValueError:
            exif_dt = None

    if exif_dt:
        now_naive = datetime.now(timezone.utc).replace(tzinfo=None)
        exif_naive = exif_dt.replace(tzinfo=None)
        age_seconds = (now_naive - exif_naive).total_seconds()
        if age_seconds > 7200:
            raise HTTPException(
                status_code=400,
                detail="Фото «После» сделано более 2 часов назад (EXIF). Загрузите свежий снимок с места уборки.",
            )

    problem.after_photo_url = payload.after_photo_url
    problem.after_coordinates = payload.after_coordinates
    problem.after_timestamp = payload.after_timestamp or datetime.now(timezone.utc).isoformat()
    problem.gps_distance_m = round(distance_m, 1)
    problem.exif_verified = True
    problem.status = "bags_collected"

    db.commit()
    db.refresh(problem)
    return problem


@router.post("/{problem_id}/confirm-pickup", response_model=checking.EcoProblemResponse)
def confirm_tbo_pickup(
    problem_id: int,
    current_user: User = Depends(require_role(["b2b_client", "dispatcher"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")
    if problem.status != "bags_collected":
        raise HTTPException(status_code=400, detail="Подтвердить вывоз можно только после загрузки фото «После»")

    problem.status = "pickup_confirmed"
    problem.pickup_confirmed_at = datetime.now(timezone.utc).isoformat()

    if not problem.payout_unlocked and problem.executor_id:
        executor = db.query(User).filter(User.id == problem.executor_id).first()
        if executor:
            if problem.work_mode == "paid":
                executor.earned_payout = round((executor.earned_payout or 0.0) + (problem.payout_amount or 0.0), 2)
            else:
                executor.verified_hours = round((executor.verified_hours or 0.0) + (problem.volunteer_hours or 0.0), 2)
        problem.payout_unlocked = True

    db.commit()
    db.refresh(problem)
    return problem


@router.patch("/{problem_id}/status", response_model=checking.EcoProblemResponse)
def update_problem_status(
    problem_id: int,
    status_update: checking.EcoProblemUpdateStatus,
    current_user: User = Depends(require_role(["b2b_client", "dispatcher"])),
    db: Session = Depends(get_db),
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Точка не найдена")
    problem.status = status_update.status
    db.commit()
    db.refresh(problem)
    return problem


@router.get("/esg-report")
def get_esg_report(db: Session = Depends(get_db)):
    all_problems = db.query(EcoProblem).order_by(EcoProblem.id.desc()).all()
    confirmed = [p for p in all_problems if p.status == "pickup_confirmed"]
    active = [p for p in all_problems if p.status not in ("pickup_confirmed", "hazardous_forwarded")]

    total_kg = round(sum((p.estimated_kg or 15.0) for p in confirmed), 1)
    total_payouts = round(sum((p.payout_amount or 0.0) for p in confirmed if p.work_mode == "paid"), 2)
    total_hours = round(sum((p.volunteer_hours or 0.0) for p in confirmed if p.work_mode != "paid"), 1)

    return {
        "active_points": len(active),
        "confirmed_pickups": len(confirmed),
        "recycled_kg": total_kg,
        "total_payouts": total_payouts,
        "verified_hours": total_hours,
        "verified_cases": [
            {
                "id": p.id,
                "coordinates": p.coordinates,
                "fractions": p.fractions or p.trash_type or "Смешанный ТБО",
                "scale_label": p.scale_label or "Мало",
                "estimated_kg": p.estimated_kg or 15.0,
                "carrier_slot": p.carrier_slot,
                "gps_distance_m": p.gps_distance_m,
                "exif_verified": p.exif_verified,
                "pickup_confirmed_at": p.pickup_confirmed_at,
                "photo_url": p.photo_url,
                "after_photo_url": p.after_photo_url,
            }
            for p in confirmed
        ],
    }


@router.get("/esg-report.csv")
def export_esg_csv(db: Session = Depends(get_db)):
    confirmed = (
        db.query(EcoProblem)
        .filter(EcoProblem.status == "pickup_confirmed")
        .order_by(EcoProblem.id.desc())
        .all()
    )
    buf = io.StringIO()
    buf.write("\ufeff")  # UTF-8 BOM для Excel
    writer = csv.writer(buf, delimiter=";")
    writer.writerow([
        "ID",
        "Координаты",
        "Фракции",
        "Масштаб",
        "Вес (кг)",
        "Слот вывоза ТБО",
        "GPS До/После (м)",
        "EXIF верифицирован",
        "Дата вывоза",
    ])
    for p in confirmed:
        writer.writerow([
            p.id,
            p.coordinates,
            p.fractions or p.trash_type or "",
            p.scale_label or p.scale or "",
            p.estimated_kg or 0,
            p.carrier_slot or "",
            p.gps_distance_m if p.gps_distance_m is not None else "",
            "Да" if p.exif_verified else "Нет",
            p.pickup_confirmed_at or "",
        ])

    return Response(
        content=buf.getvalue().encode("utf-8"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="esg_report.csv"'},
    )
