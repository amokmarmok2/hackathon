"""Версионированная система миграций БД без потери существующих данных."""
from sqlalchemy import inspect, text
from DB import engine, Base, utc_now_iso


def run_migrations():
    Base.metadata.create_all(bind=engine)

    with engine.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE IF NOT EXISTS schema_migrations ("
                "version TEXT PRIMARY KEY, applied_at TEXT NOT NULL)"
            )
        )
        applied = {
            row[0] for row in conn.execute(text("SELECT version FROM schema_migrations")).fetchall()
        }

        if "001_roles_and_state_machine" not in applied:
            # Миграция старых ролей к новым RBAC-ролям
            conn.execute(text("UPDATE accounts SET role = 'resident' WHERE role IN ('guest', 'basic user')"))
            conn.execute(
                text(
                    "UPDATE accounts SET role = 'executor' "
                    "WHERE role IN ('unverifed volunteer', 'verifed volunteer', 'trusted volunteer')"
                )
            )
            conn.execute(text("UPDATE accounts SET role = 'client' WHERE role IN ('b2b_client', 'company manager')"))
            conn.execute(text("UPDATE accounts SET role = 'coordinator' WHERE role = 'dispatcher'"))
            # Примечание: admin остаётся admin

            # Добавляем новые колонки в eco_problems при апгрейде старой БД
            existing_cols = {col["name"] for col in inspect(conn).get_columns("eco_problems")}
            additions = [
                ("district", "TEXT DEFAULT 'Центр'"),
                ("project_name", "TEXT DEFAULT 'Пилот Алматы'"),
                ("carrier_slot_id", "INTEGER"),
                ("estimated_weight_kg", "FLOAT DEFAULT 15.0"),
                ("estimated_volume_m3", "FLOAT DEFAULT 0.25"),
                ("actual_weight_kg", "FLOAT"),
                ("actual_volume_m3", "FLOAT"),
                ("photo_path", "TEXT"),
                ("photo_hash", "TEXT"),
                ("photo_uploaded_at", "TEXT"),
                ("after_photo_path", "TEXT"),
                ("after_photo_hash", "TEXT"),
                ("after_uploaded_at", "TEXT"),
                ("after_server_timestamp", "TEXT"),
                ("exif_timestamp", "TEXT"),
                ("rejection_reason", "TEXT"),
                ("rework_comment", "TEXT"),
                ("is_flagged", "BOOLEAN DEFAULT 0"),
                ("flag_reason", "TEXT"),
                ("confirmations_count", "INTEGER DEFAULT 1"),
                ("completed_at", "TEXT"),
            ]
            for col, ddl in additions:
                if col not in existing_cols:
                    conn.execute(text(f"ALTER TABLE eco_problems ADD COLUMN {col} {ddl}"))

            # Маппинг старых статусов на строгую машину состояний
            conn.execute(text("UPDATE eco_problems SET status = 'reported' WHERE status IN ('open', 'awaiting_slot')"))
            conn.execute(text("UPDATE eco_problems SET status = 'assigned' WHERE status = 'available'"))
            conn.execute(text("UPDATE eco_problems SET status = 'review_pending' WHERE status = 'bags_collected'"))
            conn.execute(text("UPDATE eco_problems SET status = 'completed' WHERE status IN ('resolved', 'pickup_confirmed')"))
            conn.execute(text("UPDATE eco_problems SET status = 'hazardous' WHERE status = 'hazardous_forwarded'"))

            conn.execute(
                text("INSERT INTO schema_migrations (version, applied_at) VALUES (:v, :t)"),
                {"v": "001_roles_and_state_machine", "t": utc_now_iso()},
            )

        if "002_rebuild_eco_problems_clean" not in applied:
            if engine.dialect.name == "sqlite":
                from DB import EcoProblem

                old_cols = {col["name"] for col in inspect(conn).get_columns("eco_problems")}
                model_cols = [c.name for c in EcoProblem.__table__.columns]
                common_cols = [c for c in model_cols if c in old_cols]
                cols_csv = ", ".join(common_cols)

                conn.execute(text("DROP TABLE IF EXISTS eco_problems_legacy"))
                conn.execute(text("ALTER TABLE eco_problems RENAME TO eco_problems_legacy"))
                EcoProblem.__table__.create(bind=conn)
                if common_cols:
                    conn.execute(text(f"INSERT INTO eco_problems ({cols_csv}) SELECT {cols_csv} FROM eco_problems_legacy"))
                conn.execute(text("DROP TABLE eco_problems_legacy"))

            conn.execute(
                text("INSERT INTO schema_migrations (version, applied_at) VALUES (:v, :t)"),
                {"v": "002_rebuild_eco_problems_clean", "t": utc_now_iso()},
            )


if __name__ == "__main__":
    run_migrations()
    print("Migrations applied successfully.")
