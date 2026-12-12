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
      btn_reg_org: "Добавить компанию",
      kpi_done: "Подтверждено вывозов",
      kpi_actual_kg: "Факт. вес (кг)",
      kpi_est_kg: "Прогноз. вес (кг)",
      kpi_actual_m3: "Факт. объём (м³)",
      kpi_hours: "Часы волонтёров",
      ch_dist_eyebrow: "ГЕОГРАФИЯ",
      ch_dist_title: "Распределение по районам",
      ch_frac_eyebrow: "СОСТАВ ОТХОДОВ",
      ch_frac_title: "Топ фракций отходов",
      ch_st_eyebrow: "СТАТУСЫ",
      ch_st_title: "Воронка жизненного цикла",
      method_eyebrow: "МЕТОДОЛОГИЯ ВЕРИФИКАЦИИ",
      method_text: "Каждая завершённая заявка содержит: (1) снимок «До» и контрольный снимок «После» с цифровыми отпечатками, (2) серверную метку времени и проверку координат в допуске 50 м, (3) привязку к слоту вывоза, (4) раздельный учёт прогнозного и фактического веса.",
      esg_table_title: "Подтверждённые акты (завершённые)",
      orgs_title: "Корпоративные организации",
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
      audit_hint: "Откройте вкладку под ролью Координатор или Администратор для просмотра журнала аудита.",
      disclaimer_html: "<strong>Внимание:</strong> все заявки, отметки на карте, названия перевозчиков, организации и показатели на этом сайте являются <strong>вымышленными (фейковыми)</strong> демонстрационными данными и созданы исключительно для показа работы платформы.",
      footer_brand: "✦ ЭкоВолонтёры · Реестр вывоза отходов и экологического аудита",
      footer_coords: "АЛМАТЫ · 43.2389° с. ш., 76.8897° в. д.",
      footer_privacy: "Конфиденциальность",
      footer_terms: "Условия",
      footer_sandbox: "Демо-режим",
      sb_title: "Личный кабинет",
      sb_login_title: "Вход в систему",
      sb_email: "Электронная почта",
      sb_password: "Пароль",
      sb_login_btn: "Войти",
      sb_no_acc: "Нет аккаунта? Регистрация",
      sb_quick_eyebrow: "БЫСТРЫЙ ВХОД ДЛЯ ПРОВЕРКИ",
      sb_reg_title: "Регистрация",
      sb_name: "Имя и фамилия",
      sb_phone: "Телефон",
      sb_reg_btn: "Создать аккаунт",
      sb_have_acc: "Уже есть аккаунт? Войти",
      sb_profile_hours: "Подтверждено часов",
      sb_profile_payout: "Начислено (₸)",
      sb_bio: "О себе",
      sb_save_bio: "Сохранить профиль",
      sb_admin_btn: "Управление ролями",
      sb_logout: "Выйти",
      mod_prob_eyebrow: "ФИКСАЦИЯ ТОЧКИ",
      mod_prob_title: "Новая заявка на уборку",
      mod_photo: "Фотография места загрязнения",
      mod_coords: "Координаты",
      mod_pick_map: "Выбрать на карте",
      mod_district: "Район",
      mod_project: "Проект / инициатива",
      mod_desc: "Описание / ориентиры",
      mod_submit_prob: "Отправить заявку",
      mod_slot_eyebrow: "ЛОГИСТИКА ВЫВОЗА",
      mod_slot_title: "Новый слот перевозчика",
      mod_task_eyebrow: "КООРДИНАЦИЯ КОМАНД",
      mod_task_title: "Новое полевое задание",
      mod_org_eyebrow: "РЕЕСТР КОМПАНИЙ",
      mod_org_title: "Регистрация организации",
      mod_admin_eyebrow: "УПРАВЛЕНИЕ ДОСТУПОМ",
      mod_admin_title: "Управление ролями пользователей",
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
      btn_reg_org: "Register Organization",
      kpi_done: "Confirmed Pickups",
      kpi_actual_kg: "Actual Weight (kg)",
      kpi_est_kg: "Est. Weight (kg)",
      kpi_actual_m3: "Actual Volume (m³)",
      kpi_hours: "Volunteer Hours",
      ch_dist_eyebrow: "GEOGRAPHY",
      ch_dist_title: "Distribution by District",
      ch_frac_eyebrow: "WASTE COMPOSITION",
      ch_frac_title: "Top Waste Fractions",
      ch_st_eyebrow: "STATUSES",
      ch_st_title: "Lifecycle Funnel",
      method_eyebrow: "VERIFICATION METHODOLOGY",
      method_text: "Every completed record includes: (1) Before & After photos with SHA-256 hashes, (2) server timestamp and GPS verification within 50 m tolerance, (3) assigned carrier slot, (4) separate estimated vs actual weight accounting.",
      esg_table_title: "Confirmed Records (Completed)",
      orgs_title: "Corporate Organizations",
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
      audit_hint: "Open this tab as Coordinator or Administrator to inspect the audit log.",
      disclaimer_html: "<strong>Disclaimer:</strong> All requests, map markers, carrier names, organizations, and metrics on this website are <strong>fictional (fake) demonstration data</strong> created solely to showcase platform workflows.",
      footer_brand: "✦ EcoVolunteers · Waste Dispatch & ESG Audit Platform",
      footer_coords: "ALMATY · 43.2389° N, 76.8897° E",
      footer_privacy: "Privacy",
      footer_terms: "Terms",
      footer_sandbox: "Demo Preview",
      sb_title: "Account",
      sb_login_title: "Sign In",
      sb_email: "Email",
      sb_password: "Password",
      sb_login_btn: "Sign In",
      sb_no_acc: "No account? Register",
      sb_quick_eyebrow: "QUICK DEMO SIGN-IN",
      sb_reg_title: "Registration",
      sb_name: "Full Name",
      sb_phone: "Phone",
      sb_reg_btn: "Create Account",
      sb_have_acc: "Already have an account? Sign In",
      sb_profile_hours: "Verified hours",
      sb_profile_payout: "Earned (₸)",
      sb_bio: "About",
      sb_save_bio: "Save profile",
      sb_admin_btn: "Manage roles",
      sb_logout: "Sign out",
      mod_prob_eyebrow: "POINT CAPTURE",
      mod_prob_title: "New Cleanup Request",
      mod_photo: "Site photo",
      mod_coords: "Coordinates",
      mod_pick_map: "Pick on map",
      mod_district: "District",
      mod_project: "Project / Initiative",
      mod_desc: "Description / Landmarks",
      mod_submit_prob: "Submit request",
      mod_slot_eyebrow: "HAUL LOGISTICS",
      mod_slot_title: "New Carrier Slot",
      mod_task_eyebrow: "TEAM COORDINATION",
      mod_task_title: "New Field Task",
      mod_org_eyebrow: "B2B ESG REGISTRY",
      mod_org_title: "Register Organization",
      mod_admin_eyebrow: "RBAC GOVERNANCE",
      mod_admin_title: "Manage User Roles",
    },
  };

  // Exact static text replacement dictionary for elements inside modals / tabs without data-i18n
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
    "ПЭТ / Пищевая упаковка": "PET / Food Packaging",
    "Стекло / Смешанный ТБО": "Glass / Mixed Waste",
    "Стекло / Металл": "Glass / Metal",
    "Смешанный ТБО": "Mixed Waste",
    "Картон / Смешанный ТБО": "Cardboard / Mixed Waste",
    "Строительный бой / ЛКМ тара": "Construction Debris / Paint Cans",
    "Ртутные лампы / Батарейки": "Fluorescent Lamps / Batteries",
    "Обнаружены канистры с остатками химических растворителей": "Canisters with chemical solvent residue detected",
    "Опасные элементы питания и разбитые люминесцентные лампы": "Hazardous batteries and broken fluorescent lamps",
    "На контрольном снимке остались мешки возле ограждения": "Follow-up photo still shows bags near the fence",
    "Дубликат соседней заявки в радиусе 25 м": "Duplicate of a nearby request within 25 m",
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
      // Catch residual Russian words inside common dynamic phrases
      s = s
        .replace(/меш\./gi, "bags")
        .replace(/ч\b/gi, "h")
        .replace(/кг/gi, "kg")
        .replace(/м³/gi, "m³")
        .replace(/мест/gi, "seats")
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
