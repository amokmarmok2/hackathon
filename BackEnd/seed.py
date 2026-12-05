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

        if db.query(EcoProblem).filter(EcoProblem.project_name == "Пилот Алматы").count() == 0:
            slot = db.query(CarrierSlot).first()
            now = utc_now_iso()
            samples = [
                EcoProblem(
                    coordinates="43.238900, 76.889700",
                    district="Алмалинский",
                    project_name="Пилот Алматы",
                    fractions="ПЭТ / Смешанный ТБО",
                    scale="small",
                    scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=2,
                    gloves_pairs=2,
                    estimated_weight_kg=15.0,
                    estimated_volume_m3=0.25,
                    status="reported",
                    author_id=users_by_role["resident"].id,
                    created_at=now,
                ),
                EcoProblem(
                    coordinates="43.245200, 76.912500",
                    district="Бостандыкский",
                    project_name="Пилот Алматы",
                    fractions="ПЭТ / Стекло",
                    scale="medium",
                    scale_label="Средне (5–8 мешков, 3 чел.)",
                    bags_120l=7,
                    gloves_pairs=4,
                    estimated_weight_kg=55.0,
                    estimated_volume_m3=0.85,
                    status="assigned",
                    carrier_slot_id=slot.id if slot else None,
                    carrier_slot=f"{slot.carrier_name} · {slot.slot_window}" if slot else None,
                    author_id=users_by_role["resident"].id,
                    created_at=now,
                ),
                EcoProblem(
                    coordinates="43.251500, 76.942000",
                    district="Медеуский",
                    project_name="Чистый Есентай",
                    fractions="ПЭТ / Стекло / Смешанный ТБО",
                    scale="small",
                    scale_label="Мало (1–2 мешка, 1 чел.)",
                    bags_120l=2,
                    gloves_pairs=2,
                    estimated_weight_kg=18.0,
                    estimated_volume_m3=0.30,
                    actual_weight_kg=16.4,
                    actual_volume_m3=0.28,
                    status="completed",
                    work_mode="volunteer",
                    volunteer_hours=1.5,
                    payout_unlocked=True,
                    executor_id=users_by_role["executor"].id,
                    carrier_slot_id=slot.id if slot else None,
                    carrier_slot=f"{slot.carrier_name} · {slot.slot_window}" if slot else None,
                    gps_distance_m=12.4,
                    completed_at=now,
                    created_at=now,
                ),
            ]
            db.add_all(samples)
            db.commit()

        print("Seed completed. Demo accounts:")
        for _, _, email, role, pwd in demo_users:
            print(f"  [{role}] {email} / {pwd}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()

