"""Скрипт инициализации демо-данных для всех 5 ролей, слотов перевозчиков и заявок."""
from migrate import run_migrations
from DB import Session, User, CarrierSlot, EcoProblem, utc_now_iso
from Hashing import get_password_hash


def seed():
    run_migrations()
    db = Session()
    try:
        demo_users = [
            ("Алия Нурланова (Житель)", "+77010000001", "resident@eco.kz", "resident", "DemoPass123!"),
            ("Тимур Сериков (Исполнитель)", "+77010000002", "executor@eco.kz", "executor", "DemoPass123!"),
            ("Айгерим Болатова (Координатор)", "+77010000003", "coordinator@eco.kz", "coordinator", "DemoPass123!"),
            ("TechCorp ESG (Заказчик)", "+77010000004", "client@eco.kz", "client", "DemoPass123!"),
            ("Системный Администратор", "+77010000005", "admin@eco.kz", "admin", "AdminPass123!"),
        ]
        users_by_role = {}
        for ns, phone, email, role, pwd in demo_users:
            u = db.query(User).filter(User.Email == email).first()
            if not u:
                u = User(
                    NS=ns,
                    Phone=phone,
                    Email=email,
                    Password_hash=get_password_hash(pwd),
                    role=role,
                )
                db.add(u)
                db.commit()
                db.refresh(u)
            users_by_role[role] = u

        if db.query(CarrierSlot).count() == 0:
            slots = [
                CarrierSlot(carrier_name="ЭкоЛогистик #4", slot_window="Сегодня 18:00–20:00", district="Алмалинский", capacity=6),
                CarrierSlot(carrier_name="СпецАвтоТБО #2", slot_window="Завтра 09:00–11:00", district="Бостандыкский", capacity=8),
                CarrierSlot(carrier_name="GreenLine Almaty #7", slot_window="Завтра 14:00–16:00", district="Медеуский", capacity=5),
            ]
            db.add_all(slots)
            db.commit()

        if db.query(EcoProblem).count() < 12:
            slots = db.query(CarrierSlot).all()
            s1 = slots[0] if len(slots) > 0 else None
            s2 = slots[1] if len(slots) > 1 else s1
            s3 = slots[2] if len(slots) > 2 else s1
            now = utc_now_iso()
            extra_samples = [
                EcoProblem(
                    coordinates="43.241800, 76.898400", district="Алмалинский", project_name="Пилот Алматы",
                    fractions="ПЭТ / Бумага", scale="small", scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=2, gloves_pairs=2, estimated_weight_kg=14.0, estimated_volume_m3=0.22,
                    status="reported", confirmations_count=4, author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.256800, 76.931100", district="Центр", project_name="Чистый Есентай",
                    fractions="ПЭТ / Алюминий / Бумага", scale="medium", scale_label="Средне (5–8 мешков, 3 чел.)",
                    bags_120l=6, gloves_pairs=4, estimated_weight_kg=48.0, estimated_volume_m3=0.72,
                    status="review_pending", work_mode="paid", gps_distance_m=18.7, confirmations_count=2,
                    executor_id=users_by_role["executor"].id,
                    carrier_slot_id=s1.id if s1 else None, carrier_slot=f"{s1.carrier_name} · {s1.slot_window}" if s1 else None,
                    author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.229400, 76.876200", district="Алмалинский", project_name="Пилот Алматы",
                    fractions="Строительный бой / ЛКМ тара", scale="large", scale_label="Крупно (нужен грузовик)",
                    bags_120l=16, gloves_pairs=8, estimated_weight_kg=180.0, estimated_volume_m3=2.50,
                    status="hazardous", is_hazardous=True, hazard_reason="Обнаружены канистры с остатками химических растворителей",
                    confirmations_count=5, author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.233100, 76.918400", district="Бостандыкский", project_name="Пилот Алматы",
                    fractions="Стекло / Смешанный ТБО", scale="medium", scale_label="Средне (5–8 мешков, 3 чел.)",
                    bags_120l=7, gloves_pairs=4, estimated_weight_kg=52.0, estimated_volume_m3=0.80,
                    actual_weight_kg=58.2, actual_volume_m3=0.91, status="completed", work_mode="paid",
                    volunteer_hours=3.0, payout_unlocked=True, gps_distance_m=9.2, confirmations_count=3,
                    executor_id=users_by_role["executor"].id,
                    carrier_slot_id=s2.id if s2 else None, carrier_slot=f"{s2.carrier_name} · {s2.slot_window}" if s2 else None,
                    completed_at=now, author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.249100, 76.956200", district="Медеуский", project_name="Чистый Есентай",
                    fractions="ПЭТ / Картон", scale="small", scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=2, gloves_pairs=2, estimated_weight_kg=14.0, estimated_volume_m3=0.22,
                    status="in_progress", work_mode="volunteer", volunteer_hours=1.5, confirmations_count=1,
                    executor_id=users_by_role["executor"].id,
                    carrier_slot_id=s3.id if s3 else None, carrier_slot=f"{s3.carrier_name} · {s3.slot_window}" if s3 else None,
                    author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.253500, 76.924800", district="Центр", project_name="Пилот Алматы",
                    fractions="Смешанный ТБО", scale="small", scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=2, gloves_pairs=2, estimated_weight_kg=16.0, estimated_volume_m3=0.25,
                    status="verified", confirmations_count=2, author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.222500, 76.901200", district="Бостандыкский", project_name="Чистый двор",
                    fractions="ПЭТ / Пищевая упаковка", scale="medium", scale_label="Средне (5–8 мешков, 3 чел.)",
                    bags_120l=5, gloves_pairs=3, estimated_weight_kg=38.0, estimated_volume_m3=0.60,
                    status="reported", confirmations_count=3, author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.260200, 76.948500", district="Центр", project_name="Чистый Есентай",
                    fractions="Стекло / Металл", scale="small", scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=2, gloves_pairs=2, estimated_weight_kg=19.0, estimated_volume_m3=0.28,
                    status="assigned", confirmations_count=2,
                    carrier_slot_id=s1.id if s1 else None, carrier_slot=f"{s1.carrier_name} · {s1.slot_window}" if s1 else None,
                    author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.227900, 76.968800", district="Медеуский", project_name="Предгорья Алматы",
                    fractions="ПЭТ / Стекло", scale="large", scale_label="Крупно (нужен грузовик)",
                    bags_120l=12, gloves_pairs=6, estimated_weight_kg=115.0, estimated_volume_m3=1.65,
                    actual_weight_kg=109.5, actual_volume_m3=1.58, status="completed", work_mode="volunteer",
                    volunteer_hours=4.5, payout_unlocked=True, gps_distance_m=14.1, confirmations_count=7,
                    executor_id=users_by_role["executor"].id,
                    carrier_slot_id=s3.id if s3 else None, carrier_slot=f"{s3.carrier_name} · {s3.slot_window}" if s3 else None,
                    completed_at=now, author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.247100, 76.871900", district="Алмалинский", project_name="Пилот Алматы",
                    fractions="Ртутные лампы / Батарейки", scale="small", scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=1, gloves_pairs=2, estimated_weight_kg=8.0, estimated_volume_m3=0.10,
                    status="hazardous", is_hazardous=True, hazard_reason="Опасные элементы питания и разбитые люминесцентные лампы",
                    confirmations_count=6, author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.216400, 76.892300", district="Бостандыкский", project_name="Чистый двор",
                    fractions="Картон / Смешанный ТБО", scale="medium", scale_label="Средне (5–8 мешков, 3 чел.)",
                    bags_120l=6, gloves_pairs=4, estimated_weight_kg=44.0, estimated_volume_m3=0.70,
                    status="rework", rework_comment="На контрольном снимке остались мешки возле ограждения",
                    work_mode="paid", confirmations_count=2, executor_id=users_by_role["executor"].id,
                    carrier_slot_id=s2.id if s2 else None, carrier_slot=f"{s2.carrier_name} · {s2.slot_window}" if s2 else None,
                    author_id=users_by_role["resident"].id, created_at=now,
                ),
                EcoProblem(
                    coordinates="43.258900, 76.921200", district="Центр", project_name="Пилот Алматы",
                    fractions="Смешанный ТБО", scale="small", scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=2, gloves_pairs=2, estimated_weight_kg=12.0, estimated_volume_m3=0.20,
                    status="rejected", rejection_reason="Дубликат соседней заявки в радиусе 25 м",
                    confirmations_count=1, author_id=users_by_role["resident"].id, created_at=now,
                ),
            ]
            db.add_all(extra_samples)
            db.commit()

        print("Seed completed. Demo accounts:")
        for _, _, email, role, pwd in demo_users:
            print(f"  [{role}] {email} / {pwd}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()

