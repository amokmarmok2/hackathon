window.EcoI18n = (() => {
  const STORAGE_KEY = "eco_lang";
  let lang = localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "ru";

  const PHRASES = {
    ru: {
      page_title: "ЭкоВолонтёры — Диспетчерский контур вывоза и экологического аудита",
      brand_name: "ЭкоВолонтёры",
      brand_sub: "АЛМАТЫ · КАРТА И ЭКОЛОГИЧЕСКИЙ АУДИТ",
      offline_banner: "АВТОНОМНЫЙ РЕЖИМ · Сетевое соединение отсутствует. Отображаются локально сохранённые данные.",
      sandbox_title: "ДЕМО-РЕЖИМ",
      sandbox_desc: " — Сервер недоступен, отображаются вымышленные демонстрационные данные (изменения не сохраняются).",
      sandbox_retry: "Переподключить сервер",
      nav_map: "Карта и контур",
      nav_ledger: "Реестр",
      nav_logistics: "Логистика",
      nav_esg: "Эко-аналитика",
      nav_audit: "Аудит",
      conn_loading: "Сервер...",
      conn_online: "Сервер: в сети",
      conn_offline: "Сервер: не в сети",
      conn_sandbox: "Демо-режим",
      btn_capture: "Фиксация",
      btn_capture_photo: "Зафиксировать точку",
      btn_login_default: "Вход / Бизнес",
      rib_active: "АКТИВНЫХ:",
      rib_review: "НА ПРИЁМКЕ:",
      rib_hazard: "ОПАСНЫЙ РЕЕСТР:",
      rib_done: "ЗАВЕРШЕНО:",
      rib_kg: "ФАКТ. ВЫВОЗ:",
      rib_kg_unit: "КГ",
      rib_slots: "СЛОТЫ ВЫВОЗА:",
      rib_open: "ОТКР.",
      rib_hints: "КЛАВИШИ: [1–5] РАЗДЕЛЫ · [Н] ФИКСАЦИЯ · [ВЫХ] ЗАКРЫТЬ",
      hero_kicker: "Заилийский Алатау · 43.24° с. ш.",
      hero_title: "Чистота города у подножия гор",
      hero_lead: "Реестр экологических точек, проверенная логистика вывоза отходов и прозрачный экологический аудит Алматы.",
      dist_all: "Весь город",
      hud_district_btn: "Район",
      hud_layers_btn: "Слои и вид",
      dist_alm: "Алмалинский",
      dist_bos: "Бостандыкский",
      dist_med: "Медеуский",
      dist_ctr: "Центр",
      layer_active: "Активные",
      layer_hazard: "Опасные",
      layer_done: "Завершённые",
      style_vector: "Вектор",
      style_osm: "Карта улиц",
      style_blueprint: "Контур",
      lg_rpt: "ЗАЯВ",
      lg_vrf: "ПРОВ/РАБ",
      lg_asn: "СЛОТ/ГОТ",
      lg_haz: "ОПАСН",
      rail_eyebrow: "ОПЕРАТИВНЫЙ ПОТОК",
      rail_title: "Очередь точек",
      rail_new: "Заявка",
      rail_search: "Поиск №, фракция, район...",
      rail_all: "Все",
      rail_work: "В работе",
      rail_review: "Приёмка",
      rail_haz: "Опасные",
      sec2_eyebrow: "РАЗДЕЛ 02 · ЖУРНАЛ ЖИЗНЕННОГО ЦИКЛА",
      sec2_title: "Реестр и этапы заявок",
      sec2_desc: "Полный контроль жизненного цикла: от фиксации жителем до привязки слота вывоза и подтверждения уборки.",
      view_table: "Таблица",
      view_kanban: "Доска этапов",
      btn_new_point: "Новая точка",
      btn_new_slot: "+ Слот перевозчика",
      filter_search_tasks: "Поиск №, фракция, слот...",
      filter_all_statuses: "Все статусы",
      st_reported: "Зафиксирована",
      st_verified: "Проверена",
      st_assigned: "Назначен слот",
      st_in_progress: "В работе",
      st_review_pending: "На проверке",
      st_rework: "На доработке",
      st_completed: "Вывоз подтверждён",
      st_hazardous: "Спецреестр опасных",
      st_rejected: "Отклонена",
      filter_all_districts: "Все районы",
      filter_all_projects: "Все проекты",
      proj_pilot: "Пилот Алматы",
      proj_esentai: "Чистый Есентай",
      btn_reset: "Сбросить",
      date_from_ph: "Дата с (ДД.ММ.ГГГГ)",
      date_to_ph: "Дата по (ДД.ММ.ГГГГ)",
      filter_any_scale: "Любой масштаб",
      sc_small: "Мало (1–2 мешка)",
      sc_medium: "Средне (5–8 мешков)",
      sc_large: "Крупно (грузовик)",
      sort_newest: "Сначала новые (№)",
      sort_weight: "По весу (убыв.)",
      sort_confirm: "По подтверждениям",
      sec3_eyebrow: "РАЗДЕЛ 03 · СЛОТЫ И ПОЛЕВЫЕ БРИГАДЫ",
      sec3_title: "Логистика вывоза и полевые бригады",
      sec3_desc: "Принцип «собрали → забрали»: контроль вместимости рейсов вывоза и формирование команд исполнителей.",
      btn_field_task: "Полевое задание",
      slots_eyebrow: "ГРАФИК ВЫВОЗА",
      slots_title: "Слоты перевозчиков",
      tasks_eyebrow: "КООРДИНАЦИЯ КОМАНД",
      tasks_title: "Полевые задания и бригады",
      sec4_eyebrow: "РАЗДЕЛ 04 · ЭКОЛОГИЧЕСКАЯ ОТЧЁТНОСТЬ",
      sec4_title: "Экологическая аналитика и корпоративный учёт",
      sec4_desc: "Жёсткое разделение прогнозных и фактических объёмов: в отчёт попадают только подтверждённые заявки.",
      btn_export_csv: "Выгрузка таблицы",
      btn_export_pdf: "Отчёт для печати",
      btn_reg_org: "+ Организация",
      kpi_done: "Завершённых уборок",
      kpi_actual_kg: "Факт. вес",
      kpi_actual_m3: "Факт. объём",
      kpi_hours: "Часы волонтёров",
      kpi_payouts: "Выплаты подрядчикам",
      ch_dist_eyebrow: "ДИАГРАММА 01",
      ch_dist_title: "Нагрузка по районам",
      ch_frac_eyebrow: "ДИАГРАММА 02",
      ch_frac_title: "Состав фракций отходов",
      ch_st_eyebrow: "ДИАГРАММА 03",
      ch_st_title: "Аудит: Смета и Факт (кг)",
      method_eyebrow: "МЕТОДИКА ВЕРИФИКАЦИИ:",
      method_text: "Учитываются исключительно заявки в статусе «Вывоз подтверждён» с загруженными фото «До / После», проверкой координат (≤ 50 м) и подтверждением вывоза координатором. Фактический вес и объём отражаются только при наличии реального замера и никогда не подменяются оценкой.",
      esg_cases_title: "Подтверждённые кейсы «До / После»",
      orgs_eyebrow: "БИЗНЕС-КОНТУР",
      orgs_title: "Организации и приглашения",
      orgs_loading: "Загрузка реестра организаций...",
      sec5_eyebrow: "РАЗДЕЛ 05 · НЕИЗМЕНЯЕМЫЙ ЖУРНАЛ",
      sec5_title: "Журнал аудита и схема этапов",
      sec5_desc: "Критические переходы статусов, сверка координат, фиксация отпечатков и изменение ролей в системе.",
      btn_refresh_audit: "Обновить журнал",
      sm_eyebrow: "СХЕМА ПЕРЕХОДОВ",
      sm_title: "Действующая схема этапов (нажмите узел для фильтрации реестра)",
      sm_tol: "Допуск координат: ≤ 50 м · контроль целостности",
      audit_search: "Фильтр по событию, сущности (№), причине...",
      audit_all: "Все события",
      audit_role_changed: "Изменение роли",
      audit_hint: "Откройте вкладку под ролью Координатор или Администратор для просмотра журнала аудита.",
      disclaimer_html: "<strong>Внимание:</strong> все заявки, отметки на карте, названия перевозчиков, организации и показатели на этом сайте являются <strong>вымышленными (фейковыми)</strong> демонстрационными данными и созданы исключительно для показа работы платформы.",
      footer_brand: "✦ ЭкоВолонтёры · Реестр вывоза отходов и экологического аудита",
      footer_coords: "АЛМАТЫ · 43.2389° с. ш., 76.8897° в. д.",
      footer_privacy: "Политика обработки данных",
      footer_terms: "Публичная оферта",
      err_strip_label: "ПРОВЕРКА СТРАНИЦ ОШИБОК",
      err_strip_403: "403 · Доступ запрещён",
      err_strip_404: "404 · Не найдено",
      err_strip_500: "500 · Ошибка сервера",
      sb_eyebrow: "ИДЕНТИФИКАЦИЯ И ДОСТУП",
      sb_login_title: "Вход в систему",
      sb_quick_email_lbl: "Быстрый вход / регистрация по почте",
      sb_code_lbl: "Код из письма (6 цифр)",
      sb_verify_code_btn: "Подтвердить и войти",
      sb_get_code_btn: "Получить код на почту",
      sb_email: "Электронная почта",
      sb_password: "Пароль",
      sb_login_pwd_btn: "Войти по паролю",
      sb_reg_pwd_btn: "Регистрация с паролем",
      sb_quick_eyebrow: "ДЕМО-АККАУНТЫ ДЛЯ ПРОВЕРКИ",
      role_resident: "Житель",
      role_executor: "Исполнитель",
      role_coordinator: "Координатор",
      role_client: "Заказчик",
      role_admin: "Администратор",
      sb_reg_title: "Регистрация (Житель)",
      sb_reg_note: "Повышение роли до Исполнителя или Координатора выполняется администратором.",
      sb_fio: "Имя и фамилия",
      sb_phone: "Телефон (+7XXXXXXXXXX)",
      sb_reg_pwd_lbl: "Пароль (мин. 6 символов)",
      sb_create_acc: "Создать аккаунт",
      sb_have_acc: "Уже есть аккаунт? Войти",
      sb_profile_contrib: "Вклад",
      sb_bio: "О себе / специализация",
      sb_save_bio: "Сохранить профиль",
      sb_admin_btn: "Управление ролями пользователей",
      sb_logout: "Выйти из системы",
      pm_eyebrow: "БЫСТРАЯ ФИКСАЦИЯ",
      pm_title: "Фиксация загрязнённой точки",
      pm_file_lbl: "Фото загрязнения (камера или галерея)",
      pm_coords_lbl: "Координаты (геолокация или выбор на карте)",
      pm_gps_btn: "Координаты",
      pm_map_btn: "На карте",
      pm_district_lbl: "Район",
      pm_project_lbl: "Проект",
      pm_ai_loading: "Выполняется загрузка файла (отпечаток) и оценка состава отходов...",
      pm_ai_head: "ПРЕДВАРИТЕЛЬНАЯ СМЕТА И КЛАССИФИКАЦИЯ",
      pm_hazard_badge: "Опасные отходы",
      pm_fractions: "Фракции:",
      pm_scale: "Масштаб:",
      pm_inventory: "Инвентарь:",
      pm_submit: "Отправить заявку",
      pd_eyebrow: "ДОСЬЕ ТОЧКИ · АУДИТ",
      pd_hazard_badge: "Опасные отходы (Спецреестр)",
      pd_confirm_btn: "+ Подтвердить точку",
      pd_flag_btn: "Жалоба",
      pd_before: "ДО",
      pd_after: "ПОСЛЕ",
      pd_params: "ПАРАМЕТРЫ ТОЧКИ",
      pd_fractions: "Фракции:",
      pd_scale: "Масштаб:",
      pd_inventory: "Инвентарь:",
      pd_location: "Локация:",
      pd_slot: "Слот вывоза:",
      pd_actual: "Факт. замер:",
      pd_forensics: "ЦИФРОВОЙ И ГЕО-АУДИТ",
      pd_hash_before: "Отпечаток До:",
      pd_hash_after: "Отпечаток После:",
      pd_gps_delta: "Отклонение координат:",
      pd_server_ts: "Сервер (После):",
      pd_exif_ts: "Метка снимка:",
      pd_work_meta: "Режим / Ставка:",
      pd_step1: "ЭТАП 1 · ПРОВЕРКА КООРДИНАТОРОМ",
      pd_reject_ph: "Причина (обязательна при отклонении)...",
      pd_approve_btn: "Подтвердить заявку",
      pd_reject_btn: "Отклонить",
      pd_step2: "ЭТАП 2 · ПРИВЯЗКА СЛОТА ПЕРЕВОЗЧИКА",
      pd_assign_btn: "Назначить слот",
      pd_step3: "ЭТАП 3 · ВЗЯТИЕ В РАБОТУ ИСПОЛНИТЕЛЕМ",
      pd_paid_trip: "Оплачиваемый выезд",
      pd_vol_trip: "Волонтёрский выход",
      pd_step4: "ЭТАП 4 · ФОТО-ОТЧЁТ «ПОСЛЕ» И СВЕРКА КООРДИНАТ",
      pd_upload_after: "Загрузить фото «После» (допуск ≤ 50 м)",
      pd_step5: "ЭТАП 5 · ПРИЁМКА И ФАКТИЧЕСКИЕ ЗАМЕРЫ",
      pd_actual_w_ph: "Факт. вес (кг, опц.)",
      pd_actual_v_ph: "Факт. объём (м³, опц.)",
      pd_confirm_done: "Подтвердить вывоз",
      pd_rework_ph: "Комментарий на доработку...",
      pd_rework_btn: "На доработку",
      mod_slot_eyebrow: "ЛОГИСТИКА ВЫВОЗА",
      mod_slot_title: "Новый слот перевозчика",
      mod_slot_carrier: "Перевозчик / борт",
      mod_slot_carrier_ph: "ЭкоЛогистик №5",
      mod_slot_window: "Дата и окно вывоза",
      mod_slot_window_ph: "Завтра 10:00–12:00",
      mod_slot_cap: "Вместимость (точек)",
      mod_slot_submit: "Создать слот вывоза",
      mod_task_eyebrow: "КООРДИНАЦИЯ БРИГАД",
      mod_task_title: "Новое полевое задание",
      mod_task_title_lbl: "Название задания",
      mod_task_title_ph: "Расчистка набережной Есентай (участок Б)",
      mod_task_desc_lbl: "Описание и инвентарь",
      mod_task_desc_ph: "Сбор пластика и стекла, разделение по фракциям...",
      mod_task_date_lbl: "Дата выхода",
      mod_task_people_lbl: "Нужно волонтёров",
      mod_task_prob_lbl: "Связанная точка № (опционально)",
      mod_task_prob_ph: "Например: 2",
      mod_task_submit: "Опубликовать задание",
      mod_org_eyebrow: "РЕЕСТР КОМПАНИЙ",
      mod_org_title: "Регистрация организации",
      mod_org_name: "Наименование компании / УК",
      mod_org_name_ph: "ТОО Алматы ЭкоСтрой",
      mod_org_desc: "Направление / эко-программа",
      mod_org_desc_ph: "Спонсорство вывоза отходов и верифицированный клининг",
      mod_org_contacts: "Контакты (почта / телефон)",
      mod_org_contacts_ph: "eco@company.kz · +7 727 000 00 00",
      mod_org_submit: "Зарегистрировать организацию",
      mod_admin_eyebrow: "УПРАВЛЕНИЕ ДОСТУПОМ",
      mod_admin_title: "Управление ролями пользователей",
      mod_admin_search: "Поиск по имени или почте...",
      legal_privacy_title: "Политика обработки персональных данных",
      legal_privacy_html: `
        <p>Настоящая Политика определяет порядок сбора, хранения и защиты персональных данных пользователей платформы ЭкоВолонтёры в соответствии с Законом Республики Казахстан от 21 мая 2013 года № 94-V «О персональных данных и их защите».</p>
        <h4>1. Состав обрабатываемых данных</h4>
        <p>При использовании сервиса обрабатываются: адрес электронной почты, имя и фамилия, номер телефона (при добровольной регистрации), технический идентификатор устройства для анонимных обращений, координаты точек загрязнения и фотоматериалы «До» и «После».</p>
        <h4>2. Цели обработки</h4>
        <p>Данные используются исключительно для координации уборки и вывоза отходов, проверки достоверности выполненных работ (сверка координат в радиусе 50 м, проверка цифровых отпечатков медиафайлов), расчёта вознаграждения исполнителей и формирования корпоративной экологической отчётности.</p>
        <h4>3. Защита и хранение</h4>
        <p>Сессионные токены передаются через защищённые серверные сессионные куки со строгим режимом проверки источника. Доступ к журналу аудита ограничен ролями координатора и администратора.</p>
      `,
      legal_offer_title: "Публичная оферта на оказание услуг по очистке территорий и вывозу отходов",
      legal_offer_html: `
        <p>г. Алматы, редакция от 05.12.2026 г. Настоящий документ является официальным предложением (публичной офертой) оператора платформы ЭкоВолонтёры в соответствии со ст. 395 и ст. 683 ГК РК.</p>
        <h4>1. Предмет договора</h4>
        <p>Исполнитель обязуется организовать точечную очистку указанной территории, обеспечить вывоз собранных отходов в рамках подтверждённого слота перевозчика и предоставить верифицированный экологический отчёт (таблица / документ для печати).</p>
        <h4>2. Порядок приёмки и аудит «До / После»</h4>
        <p>Услуга считается оказанной только после перевода заявки в статус «Вывоз подтверждён»: при наличии исходного фото «До», фото «После» с отклонением координат не более 50 метров, прохождения проверки координатором и подтверждения фактического вывоза. Фактический вес и объём указываются только при реальном замере.</p>
      `,
    },
    en: {
      page_title: "EcoVolunteers — Waste Dispatch & ESG Audit Platform",
      brand_name: "EcoVolunteers",
      brand_sub: "ALMATY · GIS CONTOUR & ESG AUDIT",
      offline_banner: "OFFLINE MODE · Network connection unavailable. Displaying locally cached data.",
      sandbox_title: "DEMO PREVIEW",
      sandbox_desc: " — Server unavailable, displaying fictional demonstration data (changes are not saved).",
      sandbox_retry: "Reconnect server",
      nav_map: "Map & Contour",
      nav_ledger: "Registry",
      nav_logistics: "Logistics",
      nav_esg: "ESG Analytics",
      nav_audit: "Audit",
      conn_loading: "API...",
      conn_online: "API: Online",
      conn_offline: "API: Offline",
      conn_sandbox: "Demo Preview",
      btn_capture: "Capture",
      btn_capture_photo: "Capture Point",
      btn_login_default: "Sign In / B2B",
      rib_active: "ACTIVE:",
      rib_review: "IN REVIEW:",
      rib_hazard: "HAZARDOUS:",
      rib_done: "COMPLETED:",
      rib_kg: "ACTUAL HAUL:",
      rib_kg_unit: "KG",
      rib_slots: "HAUL SLOTS:",
      rib_open: "OPEN",
      rib_hints: "KEYS: [1–5] MODULES · [N] CAPTURE · [ESC] CLOSE",
      hero_kicker: "Trans-Ili Alatau · 43.24° N",
      hero_title: "A cleaner city at the foot of the peaks",
      hero_lead: "Verified environmental points, coordinated waste hauling logistics, and transparent ESG auditing for Almaty.",
      dist_all: "Whole city",
      hud_district_btn: "District",
      hud_layers_btn: "Layers & View",
      dist_alm: "Almalinsky",
      dist_bos: "Bostandyksky",
      dist_med: "Medeusky",
      dist_ctr: "Center",
      layer_active: "Active",
      layer_hazard: "Hazardous",
      layer_done: "Completed",
      style_vector: "Vector",
      style_osm: "Street Map",
      style_blueprint: "Contour",
      lg_rpt: "RPT",
      lg_vrf: "VRF/WRK",
      lg_asn: "ASN/CMP",
      lg_haz: "HAZ",
      rail_eyebrow: "LIVE STREAM",
      rail_title: "Point Queue",
      rail_new: "Report",
      rail_search: "Search #ID, fraction, district...",
      rail_all: "All",
      rail_work: "In Progress",
      rail_review: "Review",
      rail_haz: "Hazardous",
      sec2_eyebrow: "MODULE 02 · LIFECYCLE LEDGER",
      sec2_title: "Request Registry & Stages",
      sec2_desc: "End-to-end lifecycle tracking: from resident report to carrier slot assignment and verified pickup.",
      view_table: "Table",
      view_kanban: "Kanban Board",
      btn_new_point: "New Point",
      btn_new_slot: "+ Carrier Slot",
      filter_search_tasks: "Search #ID, fraction, slot...",
      filter_all_statuses: "All statuses",
      st_reported: "Reported",
      st_verified: "Verified",
      st_assigned: "Slot assigned",
      st_in_progress: "In progress",
      st_review_pending: "Review pending",
      st_rework: "Rework",
      st_completed: "Pickup confirmed",
      st_hazardous: "Hazardous registry",
      st_rejected: "Rejected",
      filter_all_districts: "All districts",
      filter_all_projects: "All projects",
      proj_pilot: "Almaty Pilot",
      proj_esentai: "Clean Esentai",
      btn_reset: "Reset",
      date_from_ph: "From date (YYYY-MM-DD)",
      date_to_ph: "To date (YYYY-MM-DD)",
      filter_any_scale: "Any scale",
      sc_small: "Small (1–2 bags)",
      sc_medium: "Medium (5–8 bags)",
      sc_large: "Large (truck)",
      sort_newest: "Newest first (#ID)",
      sort_weight: "By weight (desc.)",
      sort_confirm: "By confirmations",
      sec3_eyebrow: "MODULE 03 · CARRIER SLOTS & FIELD BRIGADES",
      sec3_title: "Waste Logistics & Field Teams",
      sec3_desc: "Collect-then-haul principle: monitor truck slot capacity and coordinate field volunteer crews.",
      btn_field_task: "Field Task",
      slots_eyebrow: "PICKUP SCHEDULE",
      slots_title: "Carrier Slots",
      tasks_eyebrow: "TEAM COORDINATION",
      tasks_title: "Field Tasks & Brigades",
      sec4_eyebrow: "MODULE 04 · ESG REPORTING",
      sec4_title: "ESG Analytics & Corporate Ledger",
      sec4_desc: "Strict separation between estimated and actual volumes: only confirmed pickups enter official reports.",
      btn_export_csv: "Export CSV",
      btn_export_pdf: "Printable PDF",
      btn_reg_org: "+ Organization",
      kpi_done: "Confirmed Pickups",
      kpi_actual_kg: "Actual Weight",
      kpi_actual_m3: "Actual Volume",
      kpi_hours: "Volunteer Hours",
      kpi_payouts: "Contractor Payouts",
      ch_dist_eyebrow: "CHART 01",
      ch_dist_title: "Distribution by District",
      ch_frac_eyebrow: "CHART 02",
      ch_frac_title: "Waste Fractions Morphology",
      ch_st_eyebrow: "CHART 03",
      ch_st_title: "Audit: Est. vs Actual (kg)",
      method_eyebrow: "VERIFICATION METHODOLOGY:",
      method_text: "Only requests with 'completed' status, uploaded Before/After photos, GPS verification (<=50 m tolerance), and coordinator pickup confirmation are included. Actual weight and volume are shown only when physically measured and never replaced with estimates.",
      esg_cases_title: "Verified Before / After Cases",
      orgs_eyebrow: "B2B PORTAL",
      orgs_title: "Organizations & Invitations",
      orgs_loading: "Loading organizations registry...",
      sec5_eyebrow: "MODULE 05 · IMMUTABLE AUDIT TRAIL",
      sec5_title: "Audit Log & State Machine",
      sec5_desc: "Critical status transitions, GPS checks, hash verification, and role governance events.",
      btn_refresh_audit: "Refresh Log",
      sm_eyebrow: "TRANSITION TOPOLOGY",
      sm_title: "Active State Machine (click a node to filter the registry)",
      sm_tol: "GPS tolerance: ≤ 50 m · SHA-256 integrity",
      audit_search: "Filter by event, entity (#ID), reason...",
      audit_all: "All events",
      audit_role_changed: "Role changed",
      audit_hint: "Open this tab as Coordinator or Administrator to inspect the audit log.",
      disclaimer_html: "<strong>Disclaimer:</strong> All requests, map markers, carrier names, organizations, and metrics on this website are <strong>fictional (fake) demonstration data</strong> created solely to showcase platform workflows.",
      footer_brand: "✦ EcoVolunteers · Waste Dispatch & ESG Audit Platform",
      footer_coords: "ALMATY · 43.2389° N, 76.8897° E",
      footer_privacy: "Privacy Policy",
      footer_terms: "Terms of Service",
      err_strip_label: "ERROR PAGES PREVIEW",
      err_strip_403: "403 · Forbidden",
      err_strip_404: "404 · Not Found",
      err_strip_500: "500 · Server Error",
      sb_eyebrow: "IDENTITY & ACCESS",
      sb_login_title: "Sign In",
      sb_quick_email_lbl: "Quick sign in / register via email",
      sb_code_lbl: "Email code (6 digits)",
      sb_verify_code_btn: "Verify & Sign In",
      sb_get_code_btn: "Send code to email",
      sb_email: "Email",
      sb_password: "Password",
      sb_login_pwd_btn: "Sign in with password",
      sb_reg_pwd_btn: "Register with password",
      sb_quick_eyebrow: "DEMO ACCOUNTS (SEED.PY)",
      role_resident: "Resident",
      role_executor: "Executor",
      role_coordinator: "Coordinator",
      role_client: "ESG Client",
      role_admin: "Administrator",
      sb_reg_title: "Registration (Resident)",
      sb_reg_note: "Upgrading to Executor or Coordinator is performed by an administrator.",
      sb_fio: "Full Name",
      sb_phone: "Phone (+7XXXXXXXXXX)",
      sb_reg_pwd_lbl: "Password (min. 6 chars)",
      sb_create_acc: "Create Account",
      sb_have_acc: "Already have an account? Sign In",
      sb_profile_contrib: "Contribution",
      sb_bio: "About / Specialization",
      sb_save_bio: "Save profile",
      sb_admin_btn: "Manage user roles",
      sb_logout: "Sign out",
      pm_eyebrow: "GUEST-FIRST CAPTURE",
      pm_title: "Report Polluted Point",
      pm_file_lbl: "Site photo (camera or gallery)",
      pm_coords_lbl: "Coordinates (GPS or pick on map)",
      pm_gps_btn: "GPS",
      pm_map_btn: "On map",
      pm_district_lbl: "District",
      pm_project_lbl: "Project",
      pm_ai_loading: "Uploading file (SHA-256) and running CV waste composition estimate...",
      pm_ai_head: "PRELIMINARY ESTIMATE & CLASSIFICATION",
      pm_hazard_badge: "Hazardous waste",
      pm_fractions: "Fractions:",
      pm_scale: "Scale:",
      pm_inventory: "Equipment:",
      pm_submit: "Submit request",
      pd_eyebrow: "POINT DOSSIER · AUDIT",
      pd_hazard_badge: "Hazardous waste (Special Registry)",
      pd_confirm_btn: "+ Confirm point",
      pd_flag_btn: "Report",
      pd_before: "BEFORE",
      pd_after: "AFTER",
      pd_params: "POINT PARAMETERS",
      pd_fractions: "Fractions:",
      pd_scale: "Scale:",
      pd_inventory: "Equipment:",
      pd_location: "Location:",
      pd_slot: "Haul slot:",
      pd_actual: "Actual measure:",
      pd_forensics: "CRYPTO & GPS AUDIT",
      pd_hash_before: "SHA-256 Before:",
      pd_hash_after: "SHA-256 After:",
      pd_gps_delta: "GPS Offset:",
      pd_server_ts: "Server (After):",
      pd_exif_ts: "EXIF timestamp:",
      pd_work_meta: "Mode / Rate:",
      pd_step1: "STAGE 1 · COORDINATOR VERIFICATION",
      pd_reject_ph: "Reason (required when rejecting)...",
      pd_approve_btn: "Approve request",
      pd_reject_btn: "Reject",
      pd_step2: "STAGE 2 · CARRIER SLOT ASSIGNMENT",
      pd_assign_btn: "Assign slot",
      pd_step3: "STAGE 3 · EXECUTOR CLAIM",
      pd_paid_trip: "Paid trip",
      pd_vol_trip: "Volunteer shift",
      pd_step4: "STAGE 4 · AFTER PHOTO & GPS CHECK",
      pd_upload_after: "Upload After photo (GPS ≤ 50 m)",
      pd_step5: "STAGE 5 · ACCEPTANCE & ACTUAL MEASUREMENTS",
      pd_actual_w_ph: "Actual weight (kg, opt.)",
      pd_actual_v_ph: "Actual volume (m³, opt.)",
      pd_confirm_done: "Confirm pickup (completed)",
      pd_rework_ph: "Rework comment...",
      pd_rework_btn: "Send to rework",
      mod_slot_eyebrow: "WASTE LOGISTICS",
      mod_slot_title: "New Carrier Slot",
      mod_slot_carrier: "Carrier / Vehicle",
      mod_slot_carrier_ph: "EcoLogistic #5",
      mod_slot_window: "Date & pickup window",
      mod_slot_window_ph: "Tomorrow 10:00–12:00",
      mod_slot_cap: "Capacity (points)",
      mod_slot_submit: "Create pickup slot",
      mod_task_eyebrow: "TEAM COORDINATION",
      mod_task_title: "New Field Task",
      mod_task_title_lbl: "Task title",
      mod_task_title_ph: "Esentai embankment cleanup (Sector B)",
      mod_task_desc_lbl: "Description & equipment",
      mod_task_desc_ph: "Collecting plastic and glass, sorting by fraction...",
      mod_task_date_lbl: "Date",
      mod_task_people_lbl: "Volunteers needed",
      mod_task_prob_lbl: "Linked point #ID (optional)",
      mod_task_prob_ph: "Example: 2",
      mod_task_submit: "Publish task",
      mod_org_eyebrow: "B2B ESG REGISTRY",
      mod_org_title: "Register Organization",
      mod_org_name: "Company / Management Name",
      mod_org_name_ph: "Almaty EcoBuild LLP",
      mod_org_desc: "Focus / ESG program",
      mod_org_desc_ph: "Waste hauling sponsorship and verified cleanup",
      mod_org_contacts: "Contacts (Email / phone)",
      mod_org_contacts_ph: "esg@company.kz · +7 727 000 00 00",
      mod_org_submit: "Register organization",
      mod_admin_eyebrow: "RBAC GOVERNANCE",
      mod_admin_title: "Manage User Roles",
      mod_admin_search: "Search by name or email...",
      legal_privacy_title: "Personal Data Processing Policy",
      legal_privacy_html: `
        <p>This Policy defines the procedure for collecting, storing, and protecting personal data of EcoVolunteers platform users in accordance with the Law of the Republic of Kazakhstan dated May 21, 2013 No. 94-V "On Personal Data and Their Protection".</p>
        <h4>1. Processed Data</h4>
        <p>When using the service, the following data are processed: email address, full name and phone number (upon voluntary registration), a technical device identifier (device_id) for anonymous reports, pollution site coordinates, and "Before" and "After" photos.</p>
        <h4>2. Purpose of Processing</h4>
        <p>Data are used exclusively to coordinate site cleanup and waste hauling, verify completion authenticity (GPS check within 50 m radius, SHA-256 media integrity), calculate executor payouts, and generate verified B2B ESG reports.</p>
        <h4>3. Protection & Storage</h4>
        <p>Session tokens are transmitted via protected httpOnly cookies (SameSite=Strict). Access to the audit trail (audit_logs) is restricted to coordinator and admin roles.</p>
      `,
      legal_offer_title: "Public Offer for Territory Cleanup & Waste Hauling Services",
      legal_offer_html: `
        <p>Almaty, version dated Dec 5, 2026. This document constitutes an official public offer of the EcoVolunteers platform operator pursuant to Articles 395 and 683 of the Civil Code of the Republic of Kazakhstan.</p>
        <h4>1. Subject Matter</h4>
        <p>The Contractor undertakes to organize targeted cleanup of the designated area, ensure waste hauling within a confirmed carrier slot, and provide a verified ESG report (CSV/PDF).</p>
        <h4>2. Acceptance & Before/After Audit</h4>
        <p>A service is deemed rendered only after transitioning a request to the completed status: with an initial "Before" photo, an "After" photo with GPS deviation of at most 50 meters, coordinator verification, and confirmed physical hauling. Actual weight and volume are recorded only upon real measurement.</p>
      `,
    },
  };

  const RU_TO_EN_EXACT = {
    "Алмалинский": "Almalinsky",
    "Бостандыкский": "Bostandyksky",
    "Медеуский": "Medeusky",
    "Центр": "Center",
    "Пилот Алматы": "Almaty Pilot",
    "Чистый Есентай": "Clean Esentai",
    "Чистый двор": "Clean Courtyard",
    "Предгорья Алматы": "Almaty Foothills",
    "ЭкоЛогистик #4": "EcoLogistic #4",
    "СпецАвтоТБО #2": "SpecAutoWaste #2",
    "GreenLine Almaty #7": "GreenLine Almaty #7",
    "Сегодня 18:00–20:00": "Today 18:00–20:00",
    "Завтра 09:00–11:00": "Tomorrow 09:00–11:00",
    "Завтра 14:00–16:00": "Tomorrow 14:00–16:00",
    "Мало (1–2 мешка, 1 чел.)": "Small (1–2 bags, 1 person)",
    "Средне (5–8 мешков, 3 чел.)": "Medium (5–8 bags, 3 people)",
    "Крупно (нужен грузовик)": "Large (truck required)",
    "ПЭТ / Смешанный ТБО": "PET / Mixed Waste",
    "ПЭТ / Стекло": "PET / Glass",
    "ПЭТ / Стекло / Смешанный ТБО": "PET / Glass / Mixed Waste",
    "ПЭТ / Алюминий / Бумага": "PET / Aluminum / Paper",
    "ПЭТ / Бумага": "PET / Paper",
    "ПЭТ / Картон": "PET / Cardboard",
    "ПЭТ / Пластик": "PET / Plastic",
    "ПЭТ / Пищевая упаковка": "PET / Food Packaging",
    "Стекло / Смешанный ТБО": "Glass / Mixed Waste",
    "Стекло / Металл": "Glass / Metal",
    "Стекло": "Glass",
    "Смешанный ТБО": "Mixed Waste",
    "Картон / Смешанный ТБО": "Cardboard / Mixed Waste",
    "Опасные / Строй": "Hazardous / Debris",
    "Строительный бой / ЛКМ тара": "Construction Debris / Paint Cans",
    "Ртутные лампы / Батарейки": "Fluorescent Lamps / Batteries",
    "Обнаружены канистры с остатками химических растворителей": "Canisters with chemical solvent residue detected",
    "Опасные элементы питания и разбитые люминесцентные лампы": "Hazardous batteries and broken fluorescent lamps",
    "На контрольном снимке остались мешки возле ограждения": "Follow-up photo still shows bags near the fence",
    "Дубликат соседней заявки в радиусе 25 м": "Duplicate of a nearby request within 25 m",
    "Уборка Реки в роще Баума": "Baum Grove Riverbank Cleanup",
    "нужна помощь пару волонтеров для помощи в уборке реки в Турксибском районе": "Looking for a couple of volunteers to help clean up the river in Turksibsky district.",
    "Санитарная очистка русла р. Есентай (участок B-2)": "Sanitary cleanup of Esentai Riverbank (Sector B-2)",
    "Раздельный сбор ПЭТ и стекла с выносом к точке погрузки GreenLine #7.": "Separate collection of PET and glass carried to GreenLine #7 pickup point.",
    "Очистка дворовой зоны мкр. Орбита-2": "Courtyard cleanup in Orbita-2 microdistrict",
    "Сбор рассыпанных ТБО и упаковка в мешки 120 л перед рейсом СпецАвтоТБО.": "Bagging scattered waste into 120 L sacks before SpecAutoWaste pickup.",
    "Бригада Есентай-Север": "Esentai-North Crew",
    "Мобильная группа Бостандык": "Bostandyk Mobile Crew",
    "Корпоративное спонсорство вывоза ТБО и верифицированный ESG-аудит.": "Corporate waste-haul sponsorship and verified ESG audit.",
    "Оператор специализированного вывоза и раздельного сбора.": "Specialized hauling and separated waste operator.",
  };

  const EN_TO_RU_EXACT = {
    "GreenLine Almaty #7": "Зелёная Линия Алматы №7",
    "TechCorp ESG Kazakhstan": "ТехКорп Эко-Казахстан",
    "Almaty Clean Operators": "Операторы Чистого Алматы",
    "GreenLine #7": "Зелёная Линия №7",
  };

  const STATUS_I18N = {
    ru: {
      reported: { text: "Зафиксирована", code: "ЗАЯВ", cls: "badge-warn", color: "#9b7438" },
      verified: { text: "Проверена", code: "ПРОВ", cls: "badge-info", color: "#2b5f70" },
      rejected: { text: "Отклонена", code: "ОТКЛ", cls: "badge-danger", color: "#a43b31" },
      hazardous: { text: "Опасные отходы", code: "ОПАСН", cls: "badge-danger", color: "#8e2d24" },
      assigned: { text: "Назначен слот", code: "СЛОТ", cls: "badge-ok", color: "#193741" },
      in_progress: { text: "В работе", code: "РАБ", cls: "badge-info", color: "#235262" },
      review_pending: { text: "На проверке", code: "ПРИЁМ", cls: "badge-warn", color: "#866029" },
      rework: { text: "На доработке", code: "ДОРАБ", cls: "badge-danger", color: "#a43b31" },
      completed: { text: "Вывоз подтверждён", code: "ГОТ", cls: "badge-ok", color: "#132b33" },
    },
    en: {
      reported: { text: "Reported", code: "RPT", cls: "badge-warn", color: "#9b7438" },
      verified: { text: "Verified", code: "VRF", cls: "badge-info", color: "#2b5f70" },
      rejected: { text: "Rejected", code: "REJ", cls: "badge-danger", color: "#a43b31" },
      hazardous: { text: "Hazardous waste", code: "HAZ", cls: "badge-danger", color: "#8e2d24" },
      assigned: { text: "Slot assigned", code: "ASN", cls: "badge-ok", color: "#193741" },
      in_progress: { text: "In progress", code: "WRK", cls: "badge-info", color: "#235262" },
      review_pending: { text: "Review pending", code: "REV", cls: "badge-warn", color: "#866029" },
      rework: { text: "Rework", code: "RWK", cls: "badge-danger", color: "#a43b31" },
      completed: { text: "Pickup confirmed", code: "CMP", cls: "badge-ok", color: "#132b33" },
    },
  };

  const ROLE_I18N = {
    ru: {
      resident: "Житель",
      executor: "Исполнитель",
      coordinator: "Координатор",
      client: "Заказчик",
      admin: "Администратор",
      anonymous: "Гость",
    },
    en: {
      resident: "Resident",
      executor: "Executor",
      coordinator: "Coordinator",
      client: "ESG Client",
      admin: "Administrator",
      anonymous: "Anonymous",
    },
  };

  const ACTION_I18N = {
    ru: {
      problem_reported: "Заявка зафиксирована",
      hazardous_reported: "Опасный объект",
      problem_verified: "Заявка проверена",
      slot_assigned: "Назначен слот вывоза",
      work_started: "Работа начата",
      after_photo_submitted: "Загружено фото «После»",
      pickup_completed: "Вывоз подтверждён",
      sent_to_rework: "Отправлено на доработку",
      role_changed: "Изменена роль",
      problem_rejected: "Заявка отклонена",
    },
    en: {
      problem_reported: "Problem reported",
      hazardous_reported: "Hazardous reported",
      problem_verified: "Problem verified",
      slot_assigned: "Slot assigned",
      work_started: "Work started",
      after_photo_submitted: "After photo submitted",
      pickup_completed: "Pickup completed",
      sent_to_rework: "Sent to rework",
      role_changed: "Role changed",
      problem_rejected: "Problem rejected",
    },
  };

  function getLang() {
    return lang;
  }

  function t(key) {
    return (PHRASES[lang] && PHRASES[lang][key]) || PHRASES.ru[key] || key;
  }

  function tr(val) {
    if (val === null || val === undefined) return "";
    let s = String(val);
    if (lang === "en") {
      if (RU_TO_EN_EXACT[s]) return RU_TO_EN_EXACT[s];
      Object.keys(RU_TO_EN_EXACT).forEach((k) => {
        if (s.includes(k)) s = s.split(k).join(RU_TO_EN_EXACT[k]);
      });
      s = s
        .replace(/Бригада\s*#/g, "Crew #")
        .replace(/меш\./gi, "bags")
        .replace(/(\d+(?:[.,]\d+)?)\s*ч\b/g, "$1 h")
        .replace(/(\d+(?:[.,]\d+)?)\s*кг/gi, "$1 kg")
        .replace(/(\d+(?:[.,]\d+)?)\s*м³/gi, "$1 m³")
        .replace(/(\d+(?:[.,]\d+)?)\s*м\b/g, "$1 m")
        .replace(/чел\./gi, "ppl")
        .replace(/мест\b/gi, "seats")
        .replace(/заданий/gi, "tasks");
    } else {
      if (EN_TO_RU_EXACT[s]) return EN_TO_RU_EXACT[s];
      Object.keys(EN_TO_RU_EXACT).forEach((k) => {
        if (s.includes(k)) s = s.split(k).join(EN_TO_RU_EXACT[k]);
      });
      s = s
        .replace(/actual_kg=/g, "факт. вес=")
        .replace(/actual_m3=/g, "факт. объём=")
        .replace(/gps_dist=/g, "расст. коорд.=")
        .replace(/eco_problem/g, "эко-заявка")
        .replace(/\bESG\b/g, "эко-аудит")
        .replace(/\bB2B\b/g, "бизнес")
        .replace(/\bAPI\b/g, "сервер")
        .replace(/\bOSM\b/g, "карта улиц")
        .replace(/\bGPS\b/g, "координаты")
        .replace(/\bSHA-256\b/g, "цифровой отпечаток")
        .replace(/\bopen\b/g, "открыт")
        .replace(/\bfull\b/g, "заполнен")
        .replace(/\bclosed\b/g, "закрыт")
        .replace(/\breported\b/g, "зафиксирована")
        .replace(/\bverified\b/g, "проверена")
        .replace(/\bassigned\b/g, "назначен слот")
        .replace(/\bin_progress\b/g, "в работе")
        .replace(/\breview_pending\b/g, "на проверке")
        .replace(/\brework\b/g, "на доработке")
        .replace(/\bcompleted\b/g, "завершена")
        .replace(/\bhazardous\b/g, "опасная")
        .replace(/\brejected\b/g, "отклонена")
        .replace(/EcoVolunteers/g, "ЭкоВолонтёры");
    }
    return s;
  }

  function statusMeta(status) {
    return (STATUS_I18N[lang] && STATUS_I18N[lang][status]) || STATUS_I18N.ru[status] || {
      text: status,
      code: String(status || "").slice(0, 4).toUpperCase(),
      cls: "badge",
      color: "#193741",
    };
  }

  function roleLabel(role) {
    return (ROLE_I18N[lang] && ROLE_I18N[lang][role]) || role;
  }

  function actionLabel(action) {
    return (ACTION_I18N[lang] && ACTION_I18N[lang][action]) || action;
  }

  function applyDom() {
    document.documentElement.lang = lang;
    document.title = t("page_title");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      el.textContent = t(k);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const k = el.getAttribute("data-i18n-html");
      el.innerHTML = t(k);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.setAttribute("title", t(el.getAttribute("data-i18n-title")));
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-lang") === lang);
    });
  }

  function setLang(next) {
    lang = next === "en" ? "en" : "ru";
    localStorage.setItem(STORAGE_KEY, lang);
    applyDom();
    window.dispatchEvent(new CustomEvent("eco:langchange", { detail: { lang } }));
  }

  return { getLang, setLang, t, tr, statusMeta, roleLabel, actionLabel, applyDom };
})();
