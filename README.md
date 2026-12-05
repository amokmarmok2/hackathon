# EcoVolunteers — B2B-платформа верифицированного микро-клининга и ESG-аудита

Адаптивный веб-сервис (**Mobile-First PWA**) для управляемой очистки городских территорий «под ключ» с гарантированным вывозом отходов и защищенным от фрода фотоаудитом **«До / После»** для B2B ESG-отчетности.

---

## Проблема и решение

Классические «экокарты» умирают на двух этапах:
1. **Отсутствие последней мили:** мешки остаются лежать на месте без гарантированного вывоза.
2. **Недоверие бизнеса (гринвошинг):** нет аудируемого доказательства того, что бюджет превратился в реально очищенную территорию.

**EcoVolunteers** закрывает оба разрыва:
- **Фиксация в 1 тап (Guest-First UX):** работает в мобильном браузере без обязательной регистрации (привязка к `device_id`). Камера, GPS (или ручной выбор на карте) и предварительная смета запускаются автоматически.
- **Фильтр опасных отходов:** строительные, химические или биоотходы блокируются для обычных исполнителей и уходят в отдельный спецреестр (`hazardous`).
- **Схема «собрали → забрали»:** задача уходит в работу только после привязки координатором слота перевозчика ТБО из БД (`carrier_slots`).
- **Строгая машина состояний:**
  `reported` → `verified` / `rejected` → `assigned` → `in_progress` → `review_pending` → `rework` → `completed`.
- **Антифрод «До / После» и ESG-отчетность:** серверная проверка GPS (допуск до 50 м), хранение фото на диске с SHA-256 хэшем и серверным таймстампом, жесткое разделение оценки и фактического веса/объёма, выгрузка структурированных **CSV** и **PDF** отчетов только по заявкам `completed`.

---

## Стек и структура

- **Frontend:** [index.html](index.html) + модули в `frontend/` (`config.js`, `styles/app.css`, `js/api.js`, `js/map.js`, `js/app.js`, `manifest.json`, `sw.js`), карта на **MapLibre GL JS + OpenFreeMap** (с фолбэком на OSM).
- **Backend:** FastAPI + SQLAlchemy + SQLite ([BackEnd/API.py](BackEnd/API.py), [BackEnd/DB.py](BackEnd/DB.py)).
- **Безопасность и авторизация:** `httpOnly` + `SameSite=Strict` cookies, быстрый вход и регистрация по Email через одноразовый 6-значный код (`/api/auth/quick-email/request`, `/api/auth/quick-email/verify`), 5 RBAC-ролей (`resident`, `executor`, `coordinator`, `client`, `admin`), rate-limiting, журнал аудита `audit_logs`, асинхронные email-уведомления через Gmail SMTP.
- **AI-анализатор ([BackEnd/parsing.py](BackEnd/parsing.py)):** бесплатный локальный CV-анализатор на `Pillow` (работает без ключей) + опциональная поддержка `GROQ_API_KEY`, `OPENROUTER_API_KEY` или `OLLAMA_URL`.

---

## Запуск с нуля

### 1. Конфигурация и зависимости

```bash
cd BackEnd
cp .env.example .env
pip install -r requirements.txt
```

### 2. Миграции и демо-данные

```bash
python migrate.py
python seed.py
```

Демо-аккаунты после `seed.py`:
- `resident@eco.kz` / `DemoPass123!` (`resident`)
- `executor@eco.kz` / `DemoPass123!` (`executor`)
- `coordinator@eco.kz` / `DemoPass123!` (`coordinator`)
- `client@eco.kz` / `DemoPass123!` (`client`)
- `admin@eco.kz` / `AdminPass123!` (`admin`)

### 3. Запуск сервисов

Бэкенд:
```bash
cd BackEnd
uvicorn API:app --host 0.0.0.0 --port 8000 --reload
```

Фронтенд (в отдельном терминале из корня проекта):
```bash
python3 -m http.server 3000
```

После запуска откройте `http://127.0.0.1:3000` (Swagger API: `http://127.0.0.1:8000/docs`).

---

## Настройка HTTPS (Production)

Для работы `httpOnly` + `Secure` cookies и PWA Service Worker в продакшене используйте обратный прокси с TLS:
- **Nginx:** пример конфигурации в [nginx.conf.example](nginx.conf.example) + `certbot --nginx -d eco.example.com`.
- **Caddy:**
  ```caddyfile
  eco.example.com {
      handle /api/* {
          reverse_proxy 127.0.0.1:8000
      }
      handle {
          root * /var/www/ecovolunteers
          file_server
      }
  }
  ```
В `BackEnd/.env` установите `COOKIE_SECURE=true` и `CORS_ORIGINS=https://eco.example.com`.

---

## Бэкап и восстановление БД

```bash
# Горячий бэкап SQLite:
make backup

# Восстановление из файла:
make restore FILE=backups/eco_YYYYMMDD_HHMMSS.db
```
