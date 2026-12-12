window.EcoApp = (() => {
  const { request, uploadMediaFile, resolveMediaUrl, getBase } = window.EcoAPI;
  const { STATUS_META } = window.EcoMap;

  let problemsCache = {};
  let allProblemsList = [];
  let slotsCache = [];
  let fieldTasksCache = [];
  let teamsByTask = {};
  let orgsCache = [];
  let auditLogsCache = [];
  let currentUser = null;
  let currentProblemId = null;
  let currentAIResult = null;
  let uploadedBeforeMedia = null;
  let adminUsersCache = [];

  let sandboxMode = false;
  let tasksViewMode = "table";
  let mapDistrictFilter = "";
  let railFilter = "all";
  let mapLayers = { active: true, hazard: true, done: true };

  const I18N_H = () => ({
    isEn: window.EcoI18n && window.EcoI18n.getLang() === "en",
    t: (k) => (window.EcoI18n ? window.EcoI18n.t(k) : k),
    tr: (v) => (window.EcoI18n ? window.EcoI18n.tr(v) : v),
    sm: (st) => (window.EcoI18n ? window.EcoI18n.statusMeta(st) : (STATUS_META[st] || STATUS_META.reported)),
  });

  // Realistic local sandbox dataset ONLY used if user explicitly activates Sandbox Preview when backend is offline
  const SANDBOX_DATA = {
    slots: [
      { id: 1, carrier_name: "ЭкоЛогистик #4", slot_window: "Сегодня 18:00–20:00", district: "Алмалинский", capacity: 6, current_load: 2, status: "open" },
      { id: 2, carrier_name: "СпецАвтоТБО #2", slot_window: "Завтра 09:00–11:00", district: "Бостандыкский", capacity: 8, current_load: 3, status: "open" },
      { id: 3, carrier_name: "GreenLine Almaty #7", slot_window: "Завтра 14:00–16:00", district: "Медеуский", capacity: 5, current_load: 5, status: "full" },
    ],
    problems: [
      {
        id: 101, coordinates: "43.238900, 76.889700", district: "Алмалинский", project_name: "Пилот Алматы",
        status: "reported", fractions: "ПЭТ / Смешанный ТБО", scale: "small", scale_label: "Мало (1–2 мешка, 1 чел.)",
        bags_120l: 2, gloves_pairs: 2, estimated_weight_kg: 15.0, estimated_volume_m3: 0.25,
        payout_amount: 2500, volunteer_hours: 1.5, confirmations_count: 3, is_hazardous: false, is_flagged: false,
        created_at: "2026-12-12T08:15:00Z", photo_hash: "e3b0c44298fc1c149afbf4c8996fb924",
      },
      {
        id: 102, coordinates: "43.245200, 76.912500", district: "Бостандыкский", project_name: "Пилот Алматы",
        status: "assigned", carrier_slot_id: 2, carrier_slot: "СпецАвтоТБО #2 · Завтра 09:00–11:00",
        fractions: "ПЭТ / Стекло", scale: "medium", scale_label: "Средне (5–8 мешков, 3 чел.)",
        bags_120l: 7, gloves_pairs: 4, estimated_weight_kg: 55.0, estimated_volume_m3: 0.85,
        payout_amount: 6000, volunteer_hours: 3.0, confirmations_count: 2, is_hazardous: false, is_flagged: false,
        created_at: "2026-12-12T07:40:00Z", photo_hash: "8f4e2a11c09d7b3a1204f9e81a7bc210",
      },
      {
        id: 103, coordinates: "43.251500, 76.942000", district: "Медеуский", project_name: "Чистый Есентай",
        status: "completed", work_mode: "volunteer", volunteer_hours: 1.5, payout_amount: 2500, payout_unlocked: true,
        carrier_slot_id: 3, carrier_slot: "GreenLine Almaty #7 · Завтра 14:00–16:00",
        fractions: "ПЭТ / Стекло / Смешанный ТБО", scale: "small", scale_label: "Мало (1–2 мешка, 1 чел.)",
        bags_120l: 2, gloves_pairs: 2, estimated_weight_kg: 18.0, estimated_volume_m3: 0.30,
        actual_weight_kg: 16.4, actual_volume_m3: 0.28, gps_distance_m: 12.4, confirmations_count: 4,
        is_hazardous: false, is_flagged: false, created_at: "2026-12-11T10:00:00Z", completed_at: "2026-12-12T09:10:00Z",
        photo_hash: "a19d8f440b21e8c77f01a943c11d820f", after_photo_hash: "d73c102f94b1e8a20118cf3309ab4412",
        after_server_timestamp: "2026-12-12T08:52:00Z",
      },
      {
        id: 104, coordinates: "43.256800, 76.931100", district: "Центр", project_name: "Чистый Есентай",
        status: "review_pending", work_mode: "paid", payout_amount: 6000, volunteer_hours: 3.0,
        carrier_slot_id: 1, carrier_slot: "ЭкоЛогистик #4 · Сегодня 18:00–20:00",
        fractions: "ПЭТ / Алюминий / Бумага", scale: "medium", scale_label: "Средне (5–8 мешков, 3 чел.)",
        bags_120l: 6, gloves_pairs: 4, estimated_weight_kg: 48.0, estimated_volume_m3: 0.72,
        gps_distance_m: 18.7, confirmations_count: 2, is_hazardous: false, is_flagged: false,
        created_at: "2026-12-11T14:20:00Z", photo_hash: "4b2a991c7712e04f881a3c09d12e5540",
        after_photo_hash: "9c81e20f114a7b2290d11c44b8103a77", after_server_timestamp: "2026-12-12T10:15:00Z",
      },
      {
        id: 105, coordinates: "43.229400, 76.876200", district: "Алмалинский", project_name: "Пилот Алматы",
        status: "hazardous", fractions: "Строительный бой / ЛКМ тара", scale: "large", scale_label: "Крупно (нужен грузовик)",
        bags_120l: 16, gloves_pairs: 8, estimated_weight_kg: 180.0, estimated_volume_m3: 2.50,
        is_hazardous: true, hazard_reason: "Обнаружены канистры с остатками химических растворителей",
        confirmations_count: 5, is_flagged: false, created_at: "2026-12-12T06:30:00Z",
        photo_hash: "77c091a82e3f4b10c928d771a044e81b",
      },
      {
        id: 106, coordinates: "43.233100, 76.918400", district: "Бостандыкский", project_name: "Пилот Алматы",
        status: "completed", work_mode: "paid", payout_amount: 6000, volunteer_hours: 3.0, payout_unlocked: true,
        carrier_slot_id: 2, carrier_slot: "СпецАвтоТБО #2 · Завтра 09:00–11:00",
        fractions: "Стекло / Смешанный ТБО", scale: "medium", scale_label: "Средне (5–8 мешков, 3 чел.)",
        bags_120l: 7, gloves_pairs: 4, estimated_weight_kg: 52.0, estimated_volume_m3: 0.80,
        actual_weight_kg: 58.2, actual_volume_m3: 0.91, gps_distance_m: 9.2, confirmations_count: 2,
        is_hazardous: false, is_flagged: false, created_at: "2026-12-10T09:00:00Z", completed_at: "2026-12-11T16:40:00Z",
        photo_hash: "31a8f90c22e4d1190b771c22e8840a11", after_photo_hash: "66f1d22a99c0e4187b33a110c44209e1",
        after_server_timestamp: "2026-12-11T16:20:00Z",
      },
      {
        id: 107, coordinates: "43.249100, 76.956200", district: "Медеуский", project_name: "Чистый Есентай",
        status: "in_progress", work_mode: "volunteer", payout_amount: 2500, volunteer_hours: 1.5,
        carrier_slot_id: 3, carrier_slot: "GreenLine Almaty #7 · Завтра 14:00–16:00",
        fractions: "ПЭТ / Картон", scale: "small", scale_label: "Мало (1–2 мешка, 1 чел.)",
        bags_120l: 2, gloves_pairs: 2, estimated_weight_kg: 14.0, estimated_volume_m3: 0.22,
        confirmations_count: 1, is_hazardous: false, is_flagged: false, created_at: "2026-12-12T09:00:00Z",
      },
      {
        id: 108, coordinates: "43.253500, 76.924800", district: "Центр", project_name: "Пилот Алматы",
        status: "verified", fractions: "Смешанный ТБО", scale: "small", scale_label: "Мало (1–2 мешка, 1 чел.)",
        bags_120l: 2, gloves_pairs: 2, estimated_weight_kg: 16.0, estimated_volume_m3: 0.25,
        payout_amount: 2500, volunteer_hours: 1.5, confirmations_count: 2, is_hazardous: false, is_flagged: false,
        created_at: "2026-12-12T08:45:00Z",
      },
      {
        id: 109, coordinates: "43.222500, 76.901200", district: "Бостандыкский", project_name: "Чистый двор",
        status: "reported", fractions: "ПЭТ / Пищевая упаковка", scale: "medium", scale_label: "Средне (5–8 мешков, 3 чел.)",
        bags_120l: 5, gloves_pairs: 3, estimated_weight_kg: 38.0, estimated_volume_m3: 0.60,
        payout_amount: 4500, volunteer_hours: 2.5, confirmations_count: 3, is_hazardous: false, is_flagged: false,
        created_at: "2026-12-12T09:15:00Z",
      },
      {
        id: 110, coordinates: "43.227900, 76.968800", district: "Медеуский", project_name: "Предгорья Алматы",
        status: "completed", work_mode: "volunteer", volunteer_hours: 4.5, payout_amount: 9500, payout_unlocked: true,
        carrier_slot_id: 3, carrier_slot: "GreenLine Almaty #7 · Завтра 14:00–16:00",
        fractions: "ПЭТ / Стекло", scale: "large", scale_label: "Крупно (нужен грузовик)",
        bags_120l: 12, gloves_pairs: 6, estimated_weight_kg: 115.0, estimated_volume_m3: 1.65,
        actual_weight_kg: 109.5, actual_volume_m3: 1.58, gps_distance_m: 14.1, confirmations_count: 7,
        is_hazardous: false, is_flagged: false, created_at: "2026-12-09T09:00:00Z", completed_at: "2026-12-11T18:00:00Z",
      },
      {
        id: 111, coordinates: "43.247100, 76.871900", district: "Алмалинский", project_name: "Пилот Алматы",
        status: "hazardous", fractions: "Ртутные лампы / Батарейки", scale: "small", scale_label: "Мало (1–2 мешка, 1 чел.)",
        bags_120l: 1, gloves_pairs: 2, estimated_weight_kg: 8.0, estimated_volume_m3: 0.10,
        is_hazardous: true, hazard_reason: "Опасные элементы питания и разбитые люминесцентные лампы",
        confirmations_count: 6, is_flagged: false, created_at: "2026-12-12T05:50:00Z",
      },
      {
        id: 112, coordinates: "43.216400, 76.892300", district: "Бостандыкский", project_name: "Чистый двор",
        status: "rework", work_mode: "paid", payout_amount: 5500, volunteer_hours: 2.5,
        carrier_slot_id: 2, carrier_slot: "СпецАвтоТБО #2 · Завтра 09:00–11:00",
        fractions: "Картон / Смешанный ТБО", scale: "medium", scale_label: "Средне (5–8 мешков, 3 чел.)",
        bags_120l: 6, gloves_pairs: 4, estimated_weight_kg: 44.0, estimated_volume_m3: 0.70,
        rework_comment: "На контрольном снимке остались мешки возле ограждения",
        confirmations_count: 2, is_hazardous: false, is_flagged: false, created_at: "2026-12-11T11:30:00Z",
      },
      {
        id: 113, coordinates: "43.260200, 76.948500", district: "Центр", project_name: "Чистый Есентай",
        status: "assigned", carrier_slot_id: 1, carrier_slot: "ЭкоЛогистик #4 · Сегодня 18:00–20:00",
        fractions: "Стекло / Металл", scale: "small", scale_label: "Мало (1–2 мешка, 1 чел.)",
        bags_120l: 2, gloves_pairs: 2, estimated_weight_kg: 19.0, estimated_volume_m3: 0.28,
        payout_amount: 2800, volunteer_hours: 1.5, confirmations_count: 2, is_hazardous: false, is_flagged: false,
        created_at: "2026-12-12T08:05:00Z",
      },
      {
        id: 114, coordinates: "43.258900, 76.921200", district: "Центр", project_name: "Пилот Алматы",
        status: "rejected", fractions: "Смешанный ТБО", scale: "small", scale_label: "Мало (1–2 мешка, 1 чел.)",
        bags_120l: 2, gloves_pairs: 2, estimated_weight_kg: 12.0, estimated_volume_m3: 0.20,
        rejection_reason: "Дубликат соседней заявки в радиусе 25 м",
        confirmations_count: 1, is_hazardous: false, is_flagged: false, created_at: "2026-12-11T07:10:00Z",
      },
    ],
    tasks: [
      {
        id: 1, title: "Санитарная очистка русла р. Есентай (участок B-2)",
        description: "Раздельный сбор ПЭТ и стекла с выносом к точке погрузки GreenLine #7.",
        date: "2026-12-13", people_needed: 6, creator_id: 3, eco_problem_id: 107,
      },
      {
        id: 2, title: "Очистка дворовой зоны мкр. Орбита-2",
        description: "Сбор рассыпанных ТБО и упаковка в мешки 120 л перед рейсом СпецАвтоТБО.",
        date: "2026-12-14", people_needed: 4, creator_id: 3, eco_problem_id: 102,
      },
    ],
    teams: {
      1: [{ id: 11, name: "Бригада Есентай-Север", max_members: 6, project_id: 1, leader_id: 2 }],
      2: [{ id: 12, name: "Мобильная группа Бостандык", max_members: 4, project_id: 2, leader_id: 2 }],
    },
    orgs: [
      { id: 1, name: "TechCorp ESG Kazakhstan", description: "Корпоративное спонсорство вывоза ТБО и верифицированный ESG-аудит.", contacts: "esg@techcorp.kz · +7 727 311 20 10", owner_id: 4 },
      { id: 2, name: "Almaty Clean Operators", description: "Оператор специализированного вывоза и раздельного сбора.", contacts: "ops@almatyclean.kz", owner_id: 3 },
    ],
    audit: [
      { id: 19, user_id: 3, role: "coordinator", action: "pickup_completed", entity_type: "eco_problem", entity_id: 103, old_value: "review_pending", new_value: "completed", reason: "actual_kg=16.4, actual_m3=0.28", timestamp: "2026-12-12T09:10:00Z" },
      { id: 18, user_id: 2, role: "executor", action: "after_photo_submitted", entity_type: "eco_problem", entity_id: 104, old_value: "in_progress", new_value: "review_pending", reason: "gps_dist=18.7m", timestamp: "2026-12-12T10:15:00Z" },
      { id: 17, user_id: 3, role: "coordinator", action: "slot_assigned", entity_type: "eco_problem", entity_id: 102, old_value: "verified", new_value: "assigned", reason: "СпецАвтоТБО #2 · Завтра 09:00–11:00", timestamp: "2026-12-12T08:05:00Z" },
      { id: 16, user_id: null, role: "anonymous", action: "hazardous_reported", entity_type: "eco_problem", entity_id: 105, old_value: null, new_value: "hazardous", reason: "Обнаружены канистры с остатками химических растворителей", timestamp: "2026-12-12T06:30:00Z" },
    ],
  };

  function pluralRu(n, one, few, many) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return `${n} ${many}`;
    if (last > 1 && last < 5) return `${n} ${few}`;
    if (last === 1) return `${n} ${one}`;
    return `${n} ${many}`;
  }

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shortHash(h) {
    if (!h) return "—";
    if (h.length <= 14) return h;
    return `${h.slice(0, 8)}...${h.slice(-6)}`;
  }

  function showToast(msg, type = "") {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.className = "show " + type;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => {
      t.className = "";
    }, 3400);
  }

  let lastConnState = "loading";

  function setConnectionState(state) {
    lastConnState = state;
    const pill = document.getElementById("api-conn-pill");
    const lbl = document.getElementById("api-conn-label");
    if (!pill || !lbl) return;
    pill.classList.remove("online", "offline");
    const t = window.EcoI18n ? window.EcoI18n.t : null;
    if (state === "online") {
      pill.classList.add("online");
      lbl.textContent = t ? t("conn_online") : "Сервер: в сети";
    } else if (state === "sandbox") {
      lbl.textContent = t ? t("conn_sandbox") : "Демо-режим";
    } else {
      pill.classList.add("offline");
      lbl.textContent = t ? t("conn_offline") : "Сервер: не в сети";
    }
  }

  function enableSandboxMode() {
    sandboxMode = true;
    document.getElementById("sandbox-banner").style.display = "flex";
    setConnectionState("sandbox");
    loadProblems();
    loadSlots();
    loadLogistics();
    loadEsgReport();
    loadAuditLogs();
    showToast("Включён локальный демонстрационный предпросмотр");
  }

  function disableSandboxMode() {
    sandboxMode = false;
    document.getElementById("sandbox-banner").style.display = "none";
    loadProblems();
    loadSlots();
  }

  function getDeviceId() {
    let id = localStorage.getItem("eco_device_id");
    if (!id) {
      id = "dev_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("eco_device_id", id);
    }
    return id;
  }

  function updateOnlineBanner() {
    const banner = document.getElementById("offline-banner");
    if (!banner) return;
    banner.classList.toggle("visible", !navigator.onLine);
  }

  function openTab(tabId, btn) {
    document.querySelectorAll(".tab-content").forEach((el) => el.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach((el) => el.classList.remove("active"));
    const target = document.getElementById(tabId);
    if (target) target.classList.add("active");
    if (btn) {
      btn.classList.add("active");
    } else {
      const matchBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
      if (matchBtn) matchBtn.classList.add("active");
    }

    if (tabId === "map-tab") window.EcoMap.resize();
    if (tabId === "volunteers-tab") {
      loadProblems();
      loadSlots();
    }
    if (tabId === "logistics-tab") {
      loadLogistics();
    }
    if (tabId === "esg-tab") {
      loadEsgReport();
      loadOrganizations();
    }
    if (tabId === "audit-tab") {
      renderStateMachineDiagram();
      loadAuditLogs();
    }
  }

  function toggleSidebar() {
    document.getElementById("sidebar").classList.toggle("open");
    checkAuthStatus();
  }

  function switchAuth(mode) {
    document.getElementById("login-section").style.display = mode === "login" ? "block" : "none";
    document.getElementById("register-section").style.display = mode === "register" ? "block" : "none";
    document.getElementById("profile-section").style.display = "none";
  }

  function fillDemoLogin(email, password) {
    document.getElementById("login-email").value = email;
    document.getElementById("login-password").value = password;
    document.getElementById("login-form").requestSubmit();
  }

  async function checkAuthStatus() {
    const headerUser = document.getElementById("header-user-label");
    try {
      const user = await request("/users/me");
      currentUser = user;
      document.getElementById("login-section").style.display = "none";
      document.getElementById("register-section").style.display = "none";
      document.getElementById("profile-section").style.display = "block";

      document.getElementById("profile-avatar-letter").textContent = (user.NS || "?")[0].toUpperCase();
      document.getElementById("profile-name").textContent = user.NS;
      const roleLbl = window.EcoI18n ? window.EcoI18n.roleLabel(user.role) : user.role;
      document.getElementById("profile-role").textContent = roleLbl;
      document.getElementById("profile-id").textContent = user.id;
      document.getElementById("profile-email").textContent = user.Email;
      document.getElementById("profile-phone").textContent = user.Phone;
      document.getElementById("profile-bio").value = user.BIO || "";
      document.getElementById("profile-hours").textContent = user.verified_hours || 0;
      document.getElementById("profile-payout").textContent = user.earned_payout || 0;

      if (headerUser) {
        const shortName = (user.NS || user.Email).split(" ")[0];
        headerUser.textContent = `${shortName} · ${roleLbl}`;
      }

      const isAdminOrCoord = ["admin", "coordinator"].includes(user.role);
      document.getElementById("admin-panel-btn").style.display = isAdminOrCoord ? "inline-flex" : "none";
      document.getElementById("create-slot-btn").style.display = isAdminOrCoord ? "inline-flex" : "none";
      const logSlotBtn = document.getElementById("logistics-create-slot-btn");
      if (logSlotBtn) logSlotBtn.style.display = isAdminOrCoord ? "inline-flex" : "none";
    } catch {
      currentUser = null;
      document.getElementById("login-section").style.display = "block";
      document.getElementById("register-section").style.display = "none";
      document.getElementById("profile-section").style.display = "none";
      document.getElementById("create-slot-btn").style.display = "none";
      const logSlotBtn = document.getElementById("logistics-create-slot-btn");
      if (logSlotBtn) logSlotBtn.style.display = "none";
      if (headerUser) headerUser.textContent = window.EcoI18n ? window.EcoI18n.t("btn_login_default") : "Вход / Бизнес";
    }
  }

  async function loadSlots() {
    try {
      slotsCache = sandboxMode ? SANDBOX_DATA.slots : await request("/slots");
      const openSlots = slotsCache.filter((s) => s.status === "open");
      const navSlots = document.getElementById("nav-count-slots");
      if (navSlots) navSlots.textContent = openSlots.length;
      const statSlots = document.getElementById("stat-open-slots");
      if (statSlots) statSlots.textContent = openSlots.length;

      const sel = document.getElementById("pd-slot-select");
      if (sel) {
        const { isEn, tr } = I18N_H();
        sel.innerHTML = openSlots.length
          ? openSlots
              .map(
                (s) =>
                  `<option value="${s.id}">${esc(tr(s.carrier_name))} · ${esc(tr(s.slot_window))} (${s.current_load}/${s.capacity})</option>`
              )
              .join("")
          : `<option value="">${isEn ? "No open slots" : "Нет открытых слотов"}</option>`;
      }
    } catch {
      // ignore silently if offline
    }
  }

  async function loadProblems() {
    const listEl = document.getElementById("problem-tasks-list");
    if (listEl) {
      listEl.innerHTML = '<div class="skeleton-row"></div><div class="skeleton-row"></div><div class="skeleton-row"></div>';
    }

    try {
      const statusFilter = document.getElementById("tasks-status-filter")?.value || "";
      const districtFilter = document.getElementById("tasks-district-filter")?.value || "";
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (districtFilter) params.set("district", districtFilter);

      let problems;
      if (sandboxMode) {
        problems = SANDBOX_DATA.problems.filter((p) => {
          if (statusFilter && p.status !== statusFilter) return false;
          if (districtFilter && p.district !== districtFilter) return false;
          return true;
        });
      } else {
        problems = await request(`/problems${params.toString() ? "?" + params.toString() : ""}`);
        setConnectionState("online");
      }

      allProblemsList = problems;
      problemsCache = {};

      let activeCount = 0;
      let reviewCount = 0;
      let hazardCount = 0;
      let completedCount = 0;
      let actualKg = 0;

      problems.forEach((p) => {
        problemsCache[p.id] = p;
        if (p.status === "completed") {
          completedCount++;
          if (p.actual_weight_kg !== null && p.actual_weight_kg !== undefined) {
            actualKg += Number(p.actual_weight_kg);
          }
        } else if (p.status === "hazardous") {
          hazardCount++;
        } else if (p.status !== "rejected") {
          activeCount++;
          if (p.status === "review_pending") reviewCount++;
        }
      });

      document.getElementById("stat-active").textContent = activeCount;
      document.getElementById("stat-review").textContent = reviewCount;
      document.getElementById("stat-hazard").textContent = hazardCount;
      document.getElementById("stat-picked").textContent = completedCount;
      document.getElementById("stat-kg").textContent = actualKg.toFixed(1).replace(/\.0$/, "");
      const navProb = document.getElementById("nav-count-problems");
      if (navProb) navProb.textContent = problems.length;

      renderMapAndRail();
      renderStatusStrip(problems);
      applyProblemFilters();
      renderStateMachineDiagram();
    } catch (err) {
      setConnectionState("offline");
      const { isEn } = I18N_H();
      const code = err.status ? `HTTP ${err.status}` : (isEn ? "OFFLINE / NETWORK" : "НЕТ СЕТИ");
      const errHtml = `
        <div class="error-page-card" style="margin:16px auto;">
          <div class="error-code mono">${code}</div>
          <h1>${isEn ? "No connection to server" : "Нет соединения с сервером"}</h1>
          <p>${esc(err.message)}. ${isEn ? "Start the backend on port 8000 or open demo preview mode." : "Запустите сервер на порту 8000 или откройте демо-просмотр интерфейса."}</p>
          <div class="error-actions">
            <button type="button" class="btn" onclick="window.EcoApp.loadProblems()">${isEn ? "Retry" : "Повторить"}</button>
            <button type="button" class="btn btn-secondary" onclick="window.EcoApp.enableSandboxMode()">${isEn ? "Demo preview" : "Демо-просмотр"}</button>
          </div>
        </div>`;
      if (listEl) listEl.innerHTML = errHtml;
      const rail = document.getElementById("dispatch-rail-list");
      if (rail) {
        rail.innerHTML = `
          <div class="empty-state">
            <p style="margin-bottom:10px;">${isEn ? "Server is not responding" : "Сервер не отвечает"} (${code}).</p>
            <button type="button" class="btn btn-sm btn-secondary" onclick="window.EcoApp.enableSandboxMode()">${isEn ? "Enable demo preview" : "Включить демо-просмотр"}</button>
          </div>`;
      }
    }
  }

  // ─── 01. MAP LAYERS & DISPATCH RAIL ─────────────────────
  function closeMapHudPanels() {
    document.querySelectorAll(".map-hud").forEach((el) => el.classList.remove("hud-open"));
    document.querySelectorAll(".hud-mobile-toggle").forEach((b) => b.setAttribute("aria-expanded", "false"));
  }

  function toggleMapHud(kind, btn) {
    const parent = btn ? btn.closest(".map-hud") : null;
    if (!parent) return;
    const isOpen = parent.classList.contains("hud-open");
    closeMapHudPanels();
    if (!isOpen) {
      parent.classList.add("hud-open");
      if (btn) btn.setAttribute("aria-expanded", "true");
    }
  }

  function selectMapDistrict(district, btn) {
    mapDistrictFilter = district;
    document.querySelectorAll(".map-hud-top-left .hud-chip").forEach((b) => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    closeMapHudPanels();
    window.EcoMap.flyToDistrict(district);
    renderMapAndRail();
  }

  function toggleMapLayer(layer, btn) {
    mapLayers[layer] = !mapLayers[layer];
    if (btn) btn.classList.toggle("active", mapLayers[layer]);
    renderMapAndRail();
  }

  function setMapStyle(styleKey, btn) {
    document.querySelectorAll('.map-hud-top-right [data-style]').forEach((b) => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    window.EcoMap.setMapStyle(styleKey);
  }

  function setRailFilter(filter, btn) {
    railFilter = filter;
    document.querySelectorAll(".rail-seg-tabs .seg-btn").forEach((b) => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    renderDispatchRail();
  }

  function _getFilteredMapProblems() {
    return allProblemsList.filter((p) => {
      if (mapDistrictFilter && p.district !== mapDistrictFilter) return false;
      if (p.status === "hazardous") return mapLayers.hazard;
      if (p.status === "completed") return mapLayers.done;
      if (p.status === "rejected") return false;
      return mapLayers.active;
    });
  }

  function renderMapAndRail() {
    const filtered = _getFilteredMapProblems();
    window.EcoMap.renderMarkers(filtered, openProblemDetail);
    renderDispatchRail();
  }

  function renderDispatchRail() {
    const rail = document.getElementById("dispatch-rail-list");
    if (!rail) return;
    const q = (document.getElementById("rail-search")?.value || "").trim().toLowerCase();
    const { isEn, tr, sm } = I18N_H();

    const list = _getFilteredMapProblems().filter((p) => {
      if (railFilter === "attention" && !["reported", "verified", "assigned", "in_progress", "rework"].includes(p.status)) return false;
      if (railFilter === "review" && p.status !== "review_pending") return false;
      if (railFilter === "hazardous" && p.status !== "hazardous") return false;
      if (q) {
        const hay = `#${p.id} ${p.district} ${tr(p.district)} ${p.fractions || ""} ${tr(p.fractions || "")} ${p.carrier_slot || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      rail.innerHTML = `<div class="empty-state">${isEn ? "No points match the current layer and search filters." : "Нет точек по заданным условиям слоя и поиска."}</div>`;
      return;
    }

    const noSlot = isEn ? "no slot" : "без слота";
    const unitKg = isEn ? "kg" : "кг";
    const locateLbl = isEn ? "Locate" : "На карте";

    rail.innerHTML = list
      .map((p) => {
        const meta = sm(p.status);
        return `
          <div class="rail-card" onclick="window.EcoApp.openProblemDetail(${p.id})">
            <div class="rail-card-top">
              <span class="rail-card-id mono">#${p.id} · ${esc(tr(p.district))}</span>
              <span class="badge ${meta.cls}">${meta.text}</span>
            </div>
            <div class="rail-card-title">${esc(tr(p.fractions || "Смешанный ТБО"))}</div>
            <div class="rail-card-meta">
              <span class="mono">${p.estimated_weight_kg} ${unitKg} · ${esc(p.carrier_slot ? tr(p.carrier_slot) : noSlot)}</span>
              <button type="button" class="rail-locate-btn mono" onclick="event.stopPropagation(); window.EcoMap.focusProblem(${p.id}, '${esc(p.coordinates)}')">
                ${locateLbl}
              </button>
            </div>
          </div>`;
      })
      .join("");
  }

  // ─── 02. REGISTRY TABLE & KANBAN PIPELINE ───────────────
  function setTasksViewMode(mode, btn) {
    tasksViewMode = mode;
    document.querySelectorAll(".view-switcher .view-btn").forEach((b) => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    document.getElementById("problem-tasks-list").style.display = mode === "table" ? "block" : "none";
    document.getElementById("problem-kanban-board").style.display = mode === "kanban" ? "grid" : "none";
    applyProblemFilters();
  }

  function renderStatusStrip(problems) {
    const strip = document.getElementById("tasks-status-strip");
    if (!strip) return;
    const { isEn, sm } = I18N_H();
    const activeStatus = document.getElementById("tasks-status-filter")?.value || "";
    const counts = {};
    problems.forEach((p) => {
      counts[p.status] = (counts[p.status] || 0) + 1;
    });

    const statuses = [
      ["", isEn ? "All" : "Все", problems.length],
      ["reported", sm("reported").text, counts.reported || 0],
      ["verified", sm("verified").text, counts.verified || 0],
      ["assigned", sm("assigned").text, counts.assigned || 0],
      ["in_progress", sm("in_progress").text, counts.in_progress || 0],
      ["review_pending", sm("review_pending").text, counts.review_pending || 0],
      ["rework", sm("rework").text, counts.rework || 0],
      ["completed", sm("completed").text, counts.completed || 0],
      ["hazardous", sm("hazardous").text, counts.hazardous || 0],
    ];

    strip.innerHTML = statuses
      .map(
        ([val, label, cnt]) => `
        <button type="button" class="status-pill-btn ${activeStatus === val ? "active" : ""}"
          onclick="window.EcoApp.quickSelectStatus('${val}')">
          <span class="mono">${label}</span>
          <strong class="mono">${cnt}</strong>
        </button>`
      )
      .join("");
  }

  function quickSelectStatus(statusVal) {
    const sel = document.getElementById("tasks-status-filter");
    if (sel) sel.value = statusVal;
    loadProblems();
  }

  function applyProblemFilters() {
    const q = (document.getElementById("tasks-search-input")?.value || "").trim().toLowerCase();
    const scale = document.getElementById("tasks-scale-filter")?.value || "";
    const sortBy = document.getElementById("tasks-sort-select")?.value || "id_desc";

    let list = [...allProblemsList].filter((p) => {
      if (scale && p.scale !== scale) return false;
      if (q) {
        const hay = `#${p.id} ${p.district} ${p.project_name} ${p.fractions || ""} ${p.coordinates || ""} ${p.carrier_slot || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "weight_desc") {
      list.sort((a, b) => (b.actual_weight_kg ?? b.estimated_weight_kg) - (a.actual_weight_kg ?? a.estimated_weight_kg));
    } else if (sortBy === "confirm_desc") {
      list.sort((a, b) => (b.confirmations_count || 1) - (a.confirmations_count || 1));
    } else {
      list.sort((a, b) => b.id - a.id);
    }

    renderProblemTasks(list);
    renderKanbanBoard(list);
  }

  function renderProblemTasks(problems) {
    const listEl = document.getElementById("problem-tasks-list");
    if (!listEl) return;
    const { isEn, tr, sm } = I18N_H();
    if (!problems.length) {
      listEl.innerHTML = `<div class="empty-state">${isEn ? "No requests found for the selected filters." : "Заявок по выбранным фильтрам не найдено."}</div>`;
      return;
    }

    const hId = isEn ? "ID" : "№";
    const hDist = isEn ? "District / Project" : "Район / Проект";
    const hStat = isEn ? "Status" : "Статус";
    const hFrac = isEn ? "Fractions" : "Фракции";
    const hSlot = isEn ? "Haul Slot" : "Слот вывоза";
    const hMass = isEn ? "Est. / Actual" : "Смета / Факт";
    const hGps = isEn ? "GPS / Conf." : "Коорд. / Подтв.";
    const hAct = isEn ? "Action" : "Действие";
    const dossierLbl = isEn ? "Dossier" : "Досье";
    const notMeas = isEn ? "n/a" : "не измер.";
    const notAsgn = isEn ? "not assigned" : "не назначен";
    const unitKg = isEn ? "kg" : "кг";
    const unitM = isEn ? "m" : "м";

    const rows = problems
      .map((p) => {
        const meta = sm(p.status);
        const gpsInfo = p.gps_distance_m !== null && p.gps_distance_m !== undefined ? `±${p.gps_distance_m} ${unitM}` : "—";
        const factMass =
          p.actual_weight_kg !== null && p.actual_weight_kg !== undefined ? `${p.actual_weight_kg} ${unitKg}` : notMeas;
        return `
          <tr>
            <td data-label="${hId}" class="mono"><strong>#${p.id}</strong></td>
            <td data-label="${hDist}">
              <div>${esc(tr(p.district))}</div>
              <div class="muted-note" style="font-size:11.5px;">${esc(tr(p.project_name))}</div>
            </td>
            <td data-label="${hStat}"><span class="badge ${meta.cls}">${meta.code} · ${meta.text}</span></td>
            <td data-label="${hFrac}">${esc(tr(p.fractions || "Смешанный ТБО"))}</td>
            <td data-label="${hSlot}" class="mono" style="font-size:12px;">${esc(p.carrier_slot ? tr(p.carrier_slot) : notAsgn)}</td>
            <td data-label="${hMass}" class="mono">${p.estimated_weight_kg} / <strong>${factMass}</strong></td>
            <td data-label="${hGps}" class="mono">${gpsInfo} · ${p.confirmations_count || 1}${p.is_flagged ? (isEn ? " [FLAG]" : " [ЖАЛОБА]") : ""}</td>
            <td data-label="${hAct}">
              <button type="button" class="btn btn-sm btn-outline" onclick="window.EcoApp.openProblemDetail(${p.id})">
                ${dossierLbl}
              </button>
            </td>
          </tr>`;
      })
      .join("");

    listEl.innerHTML = `
      <table class="ledger-table">
        <thead>
          <tr>
            <th>${hId}</th>
            <th>${hDist}</th>
            <th>${hStat}</th>
            <th>${hFrac}</th>
            <th>${hSlot}</th>
            <th>${hMass}</th>
            <th>${hGps}</th>
            <th>${hAct}</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  function renderKanbanBoard(problems) {
    const board = document.getElementById("problem-kanban-board");
    if (!board || tasksViewMode !== "kanban") return;
    const { isEn, tr, sm } = I18N_H();

    const cols = isEn
      ? [
          { key: "reported", title: "01. Reported", match: (p) => p.status === "reported" },
          { key: "ready", title: "02. Verified / Slot", match: (p) => ["verified", "assigned"].includes(p.status) },
          { key: "work", title: "03. In Progress / Rework", match: (p) => ["in_progress", "rework"].includes(p.status) },
          { key: "review", title: "04. In Review", match: (p) => p.status === "review_pending" },
          { key: "done", title: "05. Completed / Registry", match: (p) => ["completed", "hazardous", "rejected"].includes(p.status) },
        ]
      : [
          { key: "reported", title: "01. Фиксация", match: (p) => p.status === "reported" },
          { key: "ready", title: "02. Проверка / Слот", match: (p) => ["verified", "assigned"].includes(p.status) },
          { key: "work", title: "03. В работе / Доработка", match: (p) => ["in_progress", "rework"].includes(p.status) },
          { key: "review", title: "04. Приёмка", match: (p) => p.status === "review_pending" },
          { key: "done", title: "05. Завершено / Спецреестр", match: (p) => ["completed", "hazardous", "rejected"].includes(p.status) },
        ];

    const unitKg = isEn ? "kg" : "кг";
    const unitBags = isEn ? "bags" : "меш.";
    const emptyLbl = isEn ? "Empty" : "Пусто";

    board.innerHTML = cols
      .map((col) => {
        const items = problems.filter(col.match);
        const cards = items.length
          ? items
              .map((p) => {
                const meta = sm(p.status);
                return `
                  <div class="kanban-card ${p.is_hazardous ? "haz" : ""}" onclick="window.EcoApp.openProblemDetail(${p.id})">
                    <div class="kanban-card-top">
                      <strong class="mono">#${p.id} · ${esc(tr(p.district))}</strong>
                      <span class="badge ${meta.cls}">${meta.code}</span>
                    </div>
                    <div class="kanban-card-title">${esc(tr(p.fractions || "Смешанный ТБО"))}</div>
                    <div class="kanban-card-foot mono">
                      <span>${p.estimated_weight_kg} ${unitKg} · ${p.bags_120l || 2} ${unitBags}</span>
                      <span>${p.payout_amount || 2500} ₸</span>
                    </div>
                  </div>`;
              })
              .join("")
          : `<div class="empty-state" style="padding:16px 8px;">${emptyLbl}</div>`;

        return `
          <div class="kanban-col">
            <div class="kanban-col-head">
              <span>${col.title}</span>
              <span class="badge mono">${items.length}</span>
            </div>
            <div class="kanban-col-body">${cards}</div>
          </div>`;
      })
      .join("");
  }

  // ─── 03. LOGISTICS: CARRIER SLOTS & FIELD BRIGADES ──────
  async function loadLogistics() {
    const slotsEl = document.getElementById("slots-ledger-list");
    const tasksEl = document.getElementById("field-tasks-list");
    if (slotsEl) slotsEl.innerHTML = '<div class="skeleton-row"></div>';
    if (tasksEl) tasksEl.innerHTML = '<div class="skeleton-row"></div>';

    try {
      if (sandboxMode) {
        slotsCache = SANDBOX_DATA.slots;
        fieldTasksCache = SANDBOX_DATA.tasks;
        teamsByTask = SANDBOX_DATA.teams;
      } else {
        const [slots, tasks] = await Promise.all([request("/slots"), request("/tasks")]);
        slotsCache = slots;
        fieldTasksCache = tasks;
        const teamPairs = await Promise.all(
          tasks.map((t) =>
            request(`/tasks/${t.id}/teams`)
              .then((teams) => [t.id, teams])
              .catch(() => [t.id, []])
          )
        );
        teamsByTask = Object.fromEntries(teamPairs);
      }
      renderSlotsLedger();
      renderFieldTasks();
    } catch (err) {
      if (slotsEl) slotsEl.innerHTML = `<div class="error-state">${esc(err.message)}</div>`;
      if (tasksEl) tasksEl.innerHTML = `<div class="error-state">${esc(err.message)}</div>`;
    }
  }

  function renderSlotsLedger() {
    const el = document.getElementById("slots-ledger-list");
    if (!el) return;
    const { isEn, tr } = I18N_H();
    const totalCap = slotsCache.reduce((s, x) => s + (x.capacity || 0), 0);
    const totalLoad = slotsCache.reduce((s, x) => s + (x.current_load || 0), 0);
    const badge = document.getElementById("slots-utilization-badge");
    if (badge) badge.textContent = `${totalLoad} / ${totalCap} ${isEn ? "slots" : "мест"}`;

    if (!slotsCache.length) {
      el.innerHTML = `<div class="empty-state">${isEn ? "No carrier slots created yet." : "Слоты перевозчиков ещё не созданы."}</div>`;
      return;
    }

    const slotStLabels = isEn
      ? { open: "OPEN", full: "FULL", closed: "CLOSED" }
      : { open: "ОТКРЫТ", full: "ЗАПОЛНЕН", closed: "ЗАКРЫТ" };

    const isCoord = currentUser && ["coordinator", "admin"].includes(currentUser.role);
    el.innerHTML = slotsCache
      .map((s) => {
        const pct = s.capacity ? Math.min(100, Math.round((s.current_load / s.capacity) * 100)) : 0;
        const statusCls = s.status === "open" ? "badge-ok" : s.status === "full" ? "badge-warn" : "badge-danger";
        const linked = allProblemsList.filter((p) => p.carrier_slot_id === s.id);
        const linkedHtml = linked.length
          ? linked
              .map(
                (p) =>
                  `<button type="button" class="badge mono" style="cursor:pointer;" onclick="window.EcoApp.openProblemDetail(${p.id})">#${p.id}</button>`
              )
              .join(" ")
          : `<span class="muted-note">${isEn ? "No linked points" : "Нет привязанных точек"}</span>`;

        return `
          <div class="slot-card">
            <div class="slot-card-top">
              <div>
                <strong>${esc(tr(s.carrier_name))}</strong>
                <div class="muted-note mono">${esc(tr(s.district))} · ${esc(tr(s.slot_window))}</div>
              </div>
              <span class="badge ${statusCls} mono">${slotStLabels[s.status] || s.status} · ${s.current_load}/${s.capacity}</span>
            </div>
            <div class="capacity-bar">
              <div class="capacity-fill ${pct >= 100 ? "full" : ""}" style="width:${pct}%"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">${linkedHtml}</div>
              ${
                isCoord && s.status !== "closed"
                  ? `<button type="button" class="btn btn-sm btn-outline" onclick="window.EcoApp.closeCarrierSlot(${s.id})">${isEn ? "Close slot" : "Закрыть слот"}</button>`
                  : ""
              }
            </div>
          </div>`;
      })
      .join("");
  }

  async function closeCarrierSlot(slotId) {
    const { isEn } = I18N_H();
    if (sandboxMode) return showToast(isEn ? "Slot edits are unavailable in demo mode" : "В демо-режиме изменение слотов недоступно", "error");
    try {
      await request(`/slots/${slotId}/close`, { method: "PATCH" });
      showToast(isEn ? "Carrier slot closed" : "Слот перевозчика закрыт", "success");
      await loadSlots();
      await loadLogistics();
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function renderFieldTasks() {
    const el = document.getElementById("field-tasks-list");
    if (!el) return;
    const { isEn, tr } = I18N_H();
    const badge = document.getElementById("tasks-count-badge");
    if (badge) {
      badge.textContent = isEn
        ? `${fieldTasksCache.length} ${fieldTasksCache.length === 1 ? "task" : "tasks"}`
        : pluralRu(fieldTasksCache.length, "задание", "задания", "заданий");
    }

    if (!fieldTasksCache.length) {
      el.innerHTML = `<div class="empty-state">${isEn ? "No field tasks yet." : "Полевых заданий пока нет."}</div>`;
      return;
    }

    const canCreateTeam = currentUser && ["executor", "coordinator", "client", "admin"].includes(currentUser.role);
    const maxLbl = isEn ? "max." : "макс.";
    const pplLbl = isEn ? "volunteers" : "чел.";
    const joinLbl = isEn ? "Join" : "Вступить";
    const dateLbl = isEn ? "Date:" : "Дата:";
    const needLbl = isEn ? "Needed:" : "Требуется:";
    const pointLbl = isEn ? "Point" : "Точка";
    const formCrewLbl = isEn ? "+ Form crew" : "+ Сформировать бригаду";
    const noCrewsLbl = isEn ? "No crews formed yet." : "Бригады ещё не сформированы.";

    el.innerHTML = fieldTasksCache
      .map((t) => {
        const teams = teamsByTask[t.id] || [];
        const teamsHtml = teams.length
          ? teams
              .map(
                (tm) => `
              <div class="team-row">
                <div>
                  <strong>${esc(tm.name ? tr(tm.name) : `${isEn ? "Crew" : "Бригада"} #${tm.id}`)}</strong>
                  <span class="mono muted-note"> · ${maxLbl} ${tm.max_members} ${pplLbl}</span>
                </div>
                <button type="button" class="btn btn-sm btn-outline" onclick="window.EcoApp.joinFieldTeam(${tm.id})">${joinLbl}</button>
              </div>`
              )
              .join("")
          : `<div class="muted-note" style="margin-top:6px;">${noCrewsLbl}</div>`;

        return `
          <div class="task-card">
            <div class="task-card-top">
              <div>
                <strong>${esc(tr(t.title))}</strong>
                <div class="muted-note mono">${dateLbl} ${esc(t.date)} · ${needLbl} ${t.people_needed} ${pplLbl}</div>
              </div>
              ${
                t.eco_problem_id
                  ? `<button type="button" class="badge badge-info mono" style="cursor:pointer;" onclick="window.EcoApp.openProblemDetail(${t.eco_problem_id})">${pointLbl} #${t.eco_problem_id}</button>`
                  : ""
              }
            </div>
            <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:8px;">${esc(tr(t.description))}</p>
            <div>${teamsHtml}</div>
            ${
              canCreateTeam
                ? `<div style="margin-top:8px;">
                     <button type="button" class="btn btn-sm btn-outline" onclick="window.EcoApp.createFieldTeam(${t.id})">${formCrewLbl}</button>
                   </div>`
                : ""
            }
          </div>`;
      })
      .join("");
  }

  function openTaskModal() {
    if (!currentUser && !sandboxMode) {
      showToast("Войдите под ролью Исполнитель, Координатор или Заказчик", "error");
      toggleSidebar();
      return;
    }
    document.getElementById("task-create-modal").style.display = "flex";
  }

  function closeTaskModal() {
    document.getElementById("task-create-modal").style.display = "none";
  }

  async function createFieldTeam(taskId) {
    if (sandboxMode) return showToast("В sandbox-режиме создание бригад недоступно", "error");
    const name = prompt("Название бригады (например: Эко-группа Восток):");
    if (!name || !name.trim()) return;
    try {
      await request(`/tasks/${taskId}/teams`, {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), max_members: 6 }),
      });
      showToast("Бригада создана", "success");
      await loadLogistics();
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function joinFieldTeam(teamId) {
    if (sandboxMode) return showToast("В sandbox-режиме вступление недоступно", "error");
    try {
      const res = await request(`/tasks/teams/${teamId}/join`, { method: "POST" });
      showToast(res.message || "Вы вступили в бригаду", "success");
      await loadLogistics();
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  // ─── 04. ESG ANALYTICS, CHARTS & B2B ORGANIZATIONS ──────
  function _esgQuery() {
    const p = new URLSearchParams();
    const df = document.getElementById("esg-date-from")?.value;
    const dt = document.getElementById("esg-date-to")?.value;
    const dist = document.getElementById("esg-district")?.value;
    const proj = document.getElementById("esg-project")?.value;
    if (df) p.set("date_from", df);
    if (dt) p.set("date_to", dt);
    if (dist) p.set("district", dist);
    if (proj) p.set("project_name", proj);
    return p.toString() ? "?" + p.toString() : "";
  }

  function resetEsgFilters() {
    ["esg-date-from", "esg-date-to", "esg-district", "esg-project"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    loadEsgReport();
  }

  function _buildSandboxEsgReport() {
    const df = document.getElementById("esg-date-from")?.value;
    const dt = document.getElementById("esg-date-to")?.value;
    const dist = document.getElementById("esg-district")?.value;
    const proj = document.getElementById("esg-project")?.value;
    const completed = SANDBOX_DATA.problems.filter((p) => {
      if (p.status !== "completed") return false;
      if (dist && p.district !== dist) return false;
      if (proj && p.project_name !== proj) return false;
      const ts = (p.completed_at || "").slice(0, 10);
      if (df && ts && ts < df) return false;
      if (dt && ts && ts > dt) return false;
      return true;
    });
    const weights = completed.filter((p) => p.actual_weight_kg !== null && p.actual_weight_kg !== undefined).map((p) => p.actual_weight_kg);
    const vols = completed.filter((p) => p.actual_volume_m3 !== null && p.actual_volume_m3 !== undefined).map((p) => p.actual_volume_m3);
    return {
      completed_count: completed.length,
      actual_weight_kg: weights.length ? Math.round(weights.reduce((a, b) => a + b, 0) * 100) / 100 : null,
      actual_volume_m3: vols.length ? Math.round(vols.reduce((a, b) => a + b, 0) * 100) / 100 : null,
      verified_hours: completed.filter((p) => p.work_mode !== "paid").reduce((s, p) => s + (p.volunteer_hours || 0), 0),
      total_payouts: completed.filter((p) => p.work_mode === "paid").reduce((s, p) => s + (p.payout_amount || 0), 0),
      methodology:
        "Учитываются исключительно заявки в статусе 'completed' с загруженными фото До/После, GPS-сверкой (<=50 м) и подтверждением вывоза координатором.",
      verified_cases: completed,
    };
  }

  async function loadEsgReport() {
    const list = document.getElementById("esg-cases-list");
    list.innerHTML = '<div class="skeleton-row"></div><div class="skeleton-row"></div>';
    const { isEn, t, tr } = I18N_H();
    const unitKg = isEn ? "kg" : "кг";
    const unitM3 = isEn ? "m³" : "м³";
    const unitH = isEn ? "h" : "ч";
    const unitM = isEn ? "m" : "м";
    const notMeasLong = isEn ? "not measured" : "не измерялось";
    const notMeasShort = isEn ? "n/a" : "не измер.";

    try {
      const data = sandboxMode ? _buildSandboxEsgReport() : await request(`/problems/esg-report${_esgQuery()}`);

      document.getElementById("esg-confirmed").textContent = data.completed_count;
      document.getElementById("esg-kg").textContent =
        data.actual_weight_kg !== null ? `${data.actual_weight_kg} ${unitKg}` : notMeasLong;
      document.getElementById("esg-vol").textContent =
        data.actual_volume_m3 !== null ? `${data.actual_volume_m3} ${unitM3}` : notMeasLong;
      document.getElementById("esg-hours").textContent = `${data.verified_hours} ${unitH}`;
      document.getElementById("esg-payouts").textContent = `${data.total_payouts || 0} ₸`;
      document.getElementById("esg-methodology").textContent = t("method_text");
      const cntEl = document.getElementById("esg-cases-count");
      if (cntEl) {
        cntEl.textContent = isEn
          ? `${data.verified_cases.length} ${data.verified_cases.length === 1 ? "record" : "records"}`
          : pluralRu(data.verified_cases.length, "запись", "записи", "записей");
      }

      renderEsgCharts(data);

      if (!data.verified_cases.length) {
        list.innerHTML = `<div class="empty-state">${isEn ? "No completed cleanups for the selected filters." : "Нет завершённых уборок по выбранным фильтрам."}</div>`;
        return;
      }

      const hId = isEn ? "ID" : "№";
      const hDist = isEn ? "District / Project" : "Район / Проект";
      const hW = isEn ? "Actual Weight" : "Факт. вес";
      const hV = isEn ? "Actual Volume" : "Факт. объём";
      const hGps = isEn ? "GPS" : "Коорд.";
      const hComp = isEn ? "Completed (UTC)" : "Завершено (UTC)";
      const hAudit = isEn ? "Audit" : "Аудит";
      const btnDossier = isEn ? "Dossier" : "Досье";

      const rows = data.verified_cases
        .map(
          (c) => `
          <tr>
            <td data-label="${hId}" class="mono"><strong>#${c.id}</strong></td>
            <td data-label="${hDist}">
              <div>${esc(tr(c.district))}</div>
              <div class="muted-note" style="font-size:11.5px;">${esc(tr(c.project_name))}</div>
            </td>
            <td data-label="${hW}" class="mono">${c.actual_weight_kg !== null ? `${c.actual_weight_kg} ${unitKg}` : notMeasShort}</td>
            <td data-label="${hV}" class="mono">${c.actual_volume_m3 !== null ? `${c.actual_volume_m3} ${unitM3}` : notMeasShort}</td>
            <td data-label="${hGps}" class="mono">${c.gps_distance_m !== null && c.gps_distance_m !== undefined ? `±${c.gps_distance_m} ${unitM}` : "—"}</td>
            <td data-label="${hComp}" class="mono">${esc((c.completed_at || "").slice(0, 16).replace("T", " "))}</td>
            <td data-label="${hAudit}">
              <button type="button" class="btn btn-sm btn-outline" onclick="window.EcoApp.openProblemDetail(${c.id})">
                ${btnDossier}
              </button>
            </td>
          </tr>`
        )
        .join("");

      list.innerHTML = `
        <table class="ledger-table">
          <thead>
            <tr>
              <th>${hId}</th>
              <th>${hDist}</th>
              <th>${hW}</th>
              <th>${hV}</th>
              <th>${hGps}</th>
              <th>${hComp}</th>
              <th>${hAudit}</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>`;
    } catch (err) {
      const code = err.status ? `HTTP ${err.status}` : (isEn ? "OFFLINE / NETWORK" : "НЕТ СЕТИ");
      list.innerHTML = `
        <div class="error-page-card" style="margin:16px auto;">
          <div class="error-code mono">${code}</div>
          <h1>${isEn ? "Failed to load report" : "Не удалось загрузить отчёт"}</h1>
          <p>${esc(err.message)}</p>
          <div class="error-actions">
            <button type="button" class="btn" onclick="window.EcoApp.loadEsgReport()">${isEn ? "Retry" : "Повторить"}</button>
          </div>
        </div>`;
    }
  }

  function renderEsgCharts(esgData) {
    const { isEn, tr } = I18N_H();
    const unitPts = isEn ? "pts" : "шт";
    const doneWord = isEn ? "done" : "заверш.";
    const unitKg = isEn ? "kg" : "кг";

    // Chart 1: Districts Breakdown
    const distEl = document.getElementById("chart-districts");
    if (distEl) {
      const districts = ["Алмалинский", "Бостандыкский", "Медеуский", "Центр"];
      const stats = districts.map((d) => {
        const items = allProblemsList.filter((p) => p.district === d);
        return {
          name: tr(d),
          done: items.filter((p) => p.status === "completed").length,
          haz: items.filter((p) => p.status === "hazardous").length,
          active: items.filter((p) => !["completed", "hazardous", "rejected"].includes(p.status)).length,
          total: items.length,
        };
      });
      const maxTotal = Math.max(1, ...stats.map((s) => s.total));
      distEl.innerHTML =
        stats
          .map((s) => {
            const wDone = Math.round((s.done / maxTotal) * 100);
            const wAct = Math.round((s.active / maxTotal) * 100);
            const wHaz = Math.round((s.haz / maxTotal) * 100);
            return `
              <div class="bar-row">
                <div class="bar-row-head">
                  <span>${s.name}</span>
                  <span class="mono">${s.total} ${unitPts} (${s.done} ${doneWord})</span>
                </div>
                <div class="bar-track">
                  <div class="bar-seg-done" style="width:${wDone}%"></div>
                  <div class="bar-seg-active" style="width:${wAct}%"></div>
                  <div class="bar-seg-haz" style="width:${wHaz}%"></div>
                </div>
              </div>`;
          })
          .join("") +
        `<div class="chart-legend mono">
          <span><i class="lg-dot" style="background:var(--accent)"></i> ${isEn ? "Completed" : "Завершено"}</span>
          <span><i class="lg-dot" style="background:var(--info)"></i> ${isEn ? "Active" : "В работе"}</span>
          <span><i class="lg-dot" style="background:var(--danger)"></i> ${isEn ? "Hazardous" : "Опасные"}</span>
        </div>`;
    }

    // Chart 2: Waste Fractions Morphology
    const fracEl = document.getElementById("chart-fractions");
    if (fracEl) {
      const lblPet = isEn ? "PET / Plastic" : "ПЭТ / Пластик";
      const lblGlass = isEn ? "Glass" : "Стекло";
      const lblMix = isEn ? "Mixed Waste" : "Смешанные отходы";
      const lblHaz = isEn ? "Hazardous / Debris" : "Опасные / Строй";
      const buckets = { [lblPet]: 0, [lblGlass]: 0, [lblMix]: 0, [lblHaz]: 0 };
      allProblemsList.forEach((p) => {
        const f = (p.fractions || "").toLowerCase();
        if (p.is_hazardous || f.includes("строит") || f.includes("хим") || f.includes("ртут")) buckets[lblHaz]++;
        else if (f.includes("пэт") || f.includes("пласт")) buckets[lblPet]++;
        else if (f.includes("стекл")) buckets[lblGlass]++;
        else buckets[lblMix]++;
      });
      const total = Math.max(1, Object.values(buckets).reduce((a, b) => a + b, 0));
      const colors = {
        [lblPet]: "#193741",
        [lblGlass]: "#2b5f70",
        [lblMix]: "#9b7438",
        [lblHaz]: "#a43b31",
      };
      fracEl.innerHTML = Object.entries(buckets)
        .map(([label, cnt]) => {
          const pct = Math.round((cnt / total) * 100);
          return `
            <div class="bar-row">
              <div class="bar-row-head">
                <span>${label}</span>
                <span class="mono">${cnt} · ${pct}%</span>
              </div>
              <div class="bar-track">
                <div style="width:${pct}%;background:${colors[label]}"></div>
              </div>
            </div>`;
        })
        .join("");
    }

    // Chart 3: Estimated vs Actual Mass Audit (SVG)
    const massEl = document.getElementById("chart-audit-mass");
    if (massEl) {
      const cases = (esgData.verified_cases || []).slice(0, 5);
      if (!cases.length) {
        massEl.innerHTML = `<div class="empty-state" style="padding:20px 8px;">${isEn ? "No completed cases to compare estimate vs actual." : "Нет завершённых кейсов для сравнения сметы и факта."}</div>`;
        return;
      }
      const maxKg = Math.max(20, ...cases.map((c) => Math.max(c.estimated_weight_kg || 0, c.actual_weight_kg || 0)));
      const bars = cases
        .map((c, idx) => {
          const estH = Math.round(((c.estimated_weight_kg || 0) / maxKg) * 90);
          const actH = c.actual_weight_kg !== null ? Math.round((c.actual_weight_kg / maxKg) * 90) : 0;
          const x = 18 + idx * 54;
          return `
            <g>
              <rect x="${x}" y="${108 - estH}" width="16" height="${estH}" fill="#9da199" />
              <rect x="${x + 18}" y="${108 - actH}" width="16" height="${actH}" fill="#193741" />
              <text x="${x + 17}" y="124" text-anchor="middle" font-size="10" font-family="Onest, Inter, sans-serif" fill="#445960">#${c.id}</text>
            </g>`;
        })
        .join("");
      massEl.innerHTML = `
        <svg viewBox="0 0 295 132" width="100%" height="132" role="img" aria-label="${isEn ? "Estimated vs actual weight" : "Сравнение сметного и фактического веса"}">
          <line x1="10" y1="108" x2="285" y2="108" stroke="rgba(25,55,65,0.22)" stroke-width="1" />
          ${bars}
        </svg>
        <div class="chart-legend mono">
          <span><i class="lg-dot" style="background:#9da199"></i> ${isEn ? "Estimate" : "Смета"} (${unitKg})</span>
          <span><i class="lg-dot" style="background:#193741"></i> ${isEn ? "Actual" : "Факт. замер"} (${unitKg})</span>
        </div>`;
    }
  }

  async function loadOrganizations() {
    const el = document.getElementById("organizations-list");
    const invWrap = document.getElementById("org-invites-wrap");
    if (!el) return;
    const { isEn, tr } = I18N_H();
    try {
      orgsCache = sandboxMode ? SANDBOX_DATA.orgs : await request("/organizations");
      el.innerHTML = orgsCache.length
        ? orgsCache
            .map(
              (o) => `
            <div class="org-card">
              <strong>${esc(tr(o.name))}</strong>
              <p class="muted-note" style="margin:4px 0;">${esc(tr(o.description || (isEn ? "Corporate ESG partner" : "Корпоративный партнёр")))}</p>
              <div class="mono" style="font-size:11.5px;">${esc(o.contacts)}</div>
            </div>`
            )
            .join("")
        : `<div class="empty-state">${isEn ? "No registered organizations yet." : "Зарегистрированных организаций пока нет."}</div>`;

      if (currentUser && !sandboxMode && invWrap) {
        const invites = await request("/organizations/my-invites").catch(() => []);
        const pending = invites.filter((i) => i.status === "pending");
        if (pending.length) {
          invWrap.style.display = "block";
          invWrap.innerHTML = pending
            .map(
              (inv) => `
              <div class="alert-box alert-warn" style="margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span>${isEn ? "Invitation to organization" : "Приглашение в организацию"} #${inv.org_id}</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-sm" onclick="window.EcoApp.respondInvite(${inv.id}, 'accepted')">${isEn ? "Accept" : "Принять"}</button>
                  <button type="button" class="btn btn-sm btn-danger" onclick="window.EcoApp.respondInvite(${inv.id}, 'reject')">${isEn ? "Decline" : "Отклонить"}</button>
                </div>
              </div>`
            )
            .join("");
        } else {
          invWrap.style.display = "none";
        }
      }
    } catch {
      el.innerHTML = `<div class="empty-state">${isEn ? "Organizations registry temporarily unavailable." : "Реестр организаций временно недоступен."}</div>`;
    }
  }

  function openOrgModal() {
    if (!currentUser && !sandboxMode) {
      showToast("Войдите в систему, чтобы зарегистрировать организацию", "error");
      toggleSidebar();
      return;
    }
    document.getElementById("org-create-modal").style.display = "flex";
  }

  function closeOrgModal() {
    document.getElementById("org-create-modal").style.display = "none";
  }

  async function respondInvite(inviteId, statusVal) {
    try {
      await request(`/organizations/invites/${inviteId}/accept`, {
        method: "PATCH",
        body: JSON.stringify({ status: statusVal }),
      });
      showToast("Ответ на приглашение сохранён", "success");
      loadOrganizations();
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function downloadEsgCsv() {
    if (sandboxMode) return showToast("Экспорт CSV доступен при подключённом FastAPI сервере", "error");
    window.open(`${getBase()}/problems/esg-report.csv${_esgQuery()}`, "_blank");
  }

  function downloadEsgPdf() {
    if (sandboxMode) return showToast("Экспорт PDF доступен при подключённом FastAPI сервере", "error");
    window.open(`${getBase()}/problems/esg-report.pdf${_esgQuery()}`, "_blank");
  }

  // ─── 05. AUDIT LOGS & STATE MACHINE DIAGRAM ────────────
  function renderStateMachineDiagram() {
    const el = document.getElementById("state-machine-diagram");
    if (!el) return;
    const { isEn, sm } = I18N_H();
    const counts = {};
    allProblemsList.forEach((p) => {
      counts[p.status] = (counts[p.status] || 0) + 1;
    });

    const mainFlow = ["reported", "verified", "assigned", "in_progress", "review_pending", "completed"];
    const branchFlow = ["rework", "hazardous", "rejected"];

    const nodeHtml = (st) => {
      const m = sm(st);
      return `
        <button type="button" class="sm-node" onclick="window.EcoApp.jumpToStatusFilter('${st}')">
          <span class="badge ${m.cls} mono">${m.code}</span>
          <span>${m.text}</span>
          <strong class="mono">${counts[st] || 0}</strong>
        </button>`;
    };

    el.innerHTML =
      mainFlow.map((st, idx) => nodeHtml(st) + (idx < mainFlow.length - 1 ? '<span class="sm-arrow mono">→</span>' : "")).join("") +
      `<div class="sm-branch">
         <span class="mono muted-note" style="align-self:center;">${isEn ? "Branches:" : "Ветви:"}</span>
         ${branchFlow.map(nodeHtml).join("")}
       </div>`;
  }

  function jumpToStatusFilter(statusVal) {
    const sel = document.getElementById("tasks-status-filter");
    if (sel) sel.value = statusVal;
    openTab("volunteers-tab");
  }

  async function loadAuditLogs() {
    const el = document.getElementById("audit-logs-list");
    if (!el) return;
    const { isEn } = I18N_H();
    if (sandboxMode) {
      auditLogsCache = SANDBOX_DATA.audit;
      filterAuditLogs();
      return;
    }
    el.innerHTML = '<div class="skeleton-row"></div><div class="skeleton-row"></div>';
    try {
      auditLogsCache = await request("/users/audit-logs?limit=150");
      filterAuditLogs();
    } catch (err) {
      el.innerHTML = `<div class="empty-state">${esc(err.message)} — ${isEn ? "Audit log is restricted to Coordinator and Administrator roles." : "Журнал аудита доступен ролям Координатор и Администратор."}</div>`;
    }
  }

  function filterAuditLogs() {
    const el = document.getElementById("audit-logs-list");
    if (!el) return;
    const { isEn, tr } = I18N_H();
    const actLbl = (a) => (window.EcoI18n ? window.EcoI18n.actionLabel(a) : a);
    const roleLbl = (r) => (window.EcoI18n ? window.EcoI18n.roleLabel(r) : r);
    const q = (document.getElementById("audit-search")?.value || "").trim().toLowerCase();
    const act = document.getElementById("audit-action-filter")?.value || "";

    const rows = auditLogsCache.filter((l) => {
      if (act && l.action !== act) return false;
      if (q) {
        const hay = `${l.action} ${actLbl(l.action)} ${l.entity_type} ${l.entity_id || ""} ${l.reason || ""} ${l.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!rows.length) {
      el.innerHTML = `<div class="empty-state">${isEn ? "No audit entries match the current filters." : "Записей аудита по выбранным фильтрам нет."}</div>`;
      return;
    }

    const hLog = isEn ? "Log" : "Запись";
    const hTime = isEn ? "Time (UTC)" : "Время (UTC)";
    const hActor = isEn ? "Actor" : "Субъект";
    const hEvent = isEn ? "Event" : "Событие";
    const hEntity = isEn ? "Entity" : "Объект";
    const hTrans = isEn ? "Transition" : "Переход";
    const hReason = isEn ? "Reason" : "Основание";

    el.innerHTML = `
      <table class="ledger-table">
        <thead>
          <tr>
            <th>${hLog}</th>
            <th>${hTime}</th>
            <th>${hActor}</th>
            <th>${hEvent}</th>
            <th>${hEntity}</th>
            <th>${hTrans}</th>
            <th>${hReason}</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (l) => `
            <tr>
              <td data-label="${hLog}" class="mono">#${l.id}</td>
              <td data-label="${hTime}" class="mono">${esc((l.timestamp || "").slice(0, 19).replace("T", " "))}</td>
              <td data-label="${hActor}" class="mono">${l.user_id ? `${isEn ? "UID" : "УЗ"}:${l.user_id}` : (isEn ? "ANON" : "ГОСТЬ")} · ${esc(roleLbl(l.role))}</td>
              <td data-label="${hEvent}" class="mono"><strong>${esc(actLbl(l.action))}</strong></td>
              <td data-label="${hEntity}" class="mono">${esc(tr(l.entity_type))} #${l.entity_id ?? "—"}</td>
              <td data-label="${hTrans}" class="mono">${esc(tr(l.old_value || "∅"))} → ${esc(tr(l.new_value || "∅"))}</td>
              <td data-label="${hReason}">${esc(tr(l.reason || "—"))}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  }

  // ─── СОЗДАНИЕ ТОЧКИ + ДЕДУПЛИКАЦИЯ ─────────────────────
  function triggerCameraCapture() {
    const input = document.getElementById("camera-quick-input");
    input.value = "";
    input.click();
  }

  function handleQuickCameraSelect(input) {
    if (!input.files || !input.files[0]) return;
    const file = input.files[0];
    const modalInput = document.getElementById("problem-file");
    const dt = new DataTransfer();
    dt.items.add(file);
    modalInput.files = dt.files;
    openProblemModal();
    onProblemFileChanged(file);
  }

  function openProblemModal() {
    document.getElementById("problem-modal").style.display = "flex";
    document.getElementById("duplicate-warning").style.display = "none";
  }

  function closeProblemModal() {
    document.getElementById("problem-modal").style.display = "none";
    document.getElementById("problem-upload-form").reset();
    document.getElementById("problem-preview").style.display = "none";
    document.getElementById("ai-result").style.display = "none";
    document.getElementById("duplicate-warning").style.display = "none";
    currentAIResult = null;
    uploadedBeforeMedia = null;
  }

  function getGeoLocation(targetInputId = "problem-location", statusId = "geo-status") {
    return new Promise((resolve) => {
      const statusEl = statusId ? document.getElementById(statusId) : null;
      if (!navigator.geolocation) {
        if (statusEl) statusEl.textContent = "GPS не поддерживается — выберите точку на карте.";
        resolve(null);
        return;
      }
      if (statusEl) statusEl.textContent = "Определение GPS координат...";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
          if (targetInputId) document.getElementById(targetInputId).value = coords;
          if (statusEl) statusEl.textContent = `GPS точность: ±${Math.round(pos.coords.accuracy)} м`;
          checkDuplicateRadius(pos.coords.latitude, pos.coords.longitude);
          resolve(coords);
        },
        () => {
          if (statusEl) statusEl.textContent = "Доступ к GPS отклонён — нажмите «На карте».";
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  function pickLocationOnMap() {
    document.getElementById("problem-modal").style.display = "none";
    openTab("map-tab");
    showToast("Нажмите на карту, чтобы указать координаты точки");
    window.EcoMap.enableManualPick((coords) => {
      document.getElementById("problem-modal").style.display = "flex";
      document.getElementById("problem-location").value = coords;
      document.getElementById("geo-status").textContent = "Координаты отмечены вручную на карте";
      const [lat, lng] = coords.split(",").map((x) => parseFloat(x.trim()));
      if (!isNaN(lat) && !isNaN(lng)) checkDuplicateRadius(lat, lng);
    });
  }

  async function checkDuplicateRadius(lat, lng) {
    const warn = document.getElementById("duplicate-warning");
    if (!warn || sandboxMode) return;
    try {
      const data = await request(`/problems/check-duplicate?lat=${lat}&lng=${lng}&radius_m=50`);
      if (data.duplicates && data.duplicates.length > 0) {
        const d = data.duplicates[0];
        warn.style.display = "block";
        warn.innerHTML = `
          <strong>Рядом (${d.distance_m} м) уже зафиксирована активная точка #${d.id}</strong><br>
          <span style="font-size:12.5px;">Вы можете подтвердить существующую точку вместо создания дубля.</span>
          <button type="button" class="btn btn-secondary" style="width:100%;margin-top:8px;"
            onclick="window.EcoApp.confirmDuplicate(${d.id})">
            Подтвердить точку #${d.id}
          </button>`;
      } else {
        warn.style.display = "none";
      }
    } catch {
      warn.style.display = "none";
    }
  }

  async function confirmDuplicate(probId) {
    if (sandboxMode) return showToast("В sandbox-режиме подтверждение не сохраняется на сервер", "error");
    try {
      await request(`/problems/${probId}/confirm-duplicate`, { method: "POST" });
      closeProblemModal();
      await loadProblems();
      showToast(`Подтверждение добавлено к точке #${probId}`, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function confirmDuplicateFromDetail() {
    if (currentProblemId) confirmDuplicate(currentProblemId);
  }

  async function onProblemFileChanged(file) {
    if (!file) return;
    const preview = document.getElementById("problem-preview");
    preview.src = URL.createObjectURL(file);
    preview.style.display = "block";

    const aiLoading = document.getElementById("ai-loading");
    const aiBox = document.getElementById("ai-result");
    aiLoading.style.display = "block";
    aiBox.style.display = "none";

    const fd = new FormData();
    fd.append("file", file);

    const [coords, mediaInfo, aiData] = await Promise.all([
      getGeoLocation("problem-location", "geo-status"),
      uploadMediaFile(file).catch((err) => {
        showToast(err.message, "error");
        return null;
      }),
      request("/ai/analyze-trash", { method: "POST", body: fd }).catch(() => null),
    ]);

    aiLoading.style.display = "none";
    uploadedBeforeMedia = mediaInfo;

    if (aiData) {
      currentAIResult = aiData;
      if (!coords && aiData.exif_gps) {
        document.getElementById("problem-location").value = aiData.exif_gps;
      }
      document.getElementById("ai-fractions").textContent = aiData.fractions;
      document.getElementById("ai-scale").textContent = aiData.scale_label;
      document.getElementById("ai-inventory").textContent =
        `${aiData.bags_120l} меш. (120 л), ${aiData.gloves_pairs} пар перч. (~${aiData.estimated_kg} кг)`;
      document.getElementById("ai-advice").textContent = aiData.ai_advice || "";

      const hazardBadge = document.getElementById("ai-hazard-badge");
      const submitBtn = document.getElementById("problem-submit-btn");
      if (aiData.is_hazardous) {
        aiBox.classList.add("hazardous");
        hazardBadge.style.display = "inline-flex";
        submitBtn.textContent = "Передать в спецреестр (hazardous)";
        submitBtn.className = "btn btn-danger";
      } else {
        aiBox.classList.remove("hazardous");
        hazardBadge.style.display = "none";
        submitBtn.textContent = "Отправить заявку в реестр";
        submitBtn.className = "btn";
      }
      aiBox.style.display = "flex";
    }
  }

  // ─── ДОСЬЕ ЗАЯВКИ И МАШИНА СОСТОЯНИЙ ───────────────────
  function _renderStepper(status) {
    const stepper = document.getElementById("pd-lifecycle-stepper");
    if (!stepper) return;
    const { isEn } = I18N_H();
    const steps = isEn
      ? [
          ["reported", "01. Reported"],
          ["verified", "02. Verified"],
          ["assigned", "03. Haul Slot"],
          ["in_progress", "04. Cleanup"],
          ["review_pending", "05. Review"],
          ["completed", "06. ESG Done"],
        ]
      : [
          ["reported", "01. Фиксация"],
          ["verified", "02. Проверка"],
          ["assigned", "03. Слот вывоза"],
          ["in_progress", "04. Уборка"],
          ["review_pending", "05. Приёмка"],
          ["completed", "06. Зачёт"],
        ];

    const idxMap = Object.fromEntries(steps.map((s, i) => [s[0], i]));
    const curIdx = idxMap[status] ?? -1;

    stepper.innerHTML = steps
      .map(([st, label], i) => {
        let cls = "step-cell mono";
        if (["hazardous", "rejected"].includes(status) && i === 0) cls += " branch-danger";
        else if (status === "rework" && st === "review_pending") cls += " branch-danger";
        else if (curIdx === i) cls += " current";
        else if (curIdx > i) cls += " done";
        return `<div class="${cls}">${label}</div>`;
      })
      .join("");
  }

  function openProblemDetail(probId) {
    const p = problemsCache[probId];
    if (!p) return;
    currentProblemId = probId;
    window.EcoMap.closePopups();
    const { isEn, tr, sm } = I18N_H();

    const meta = sm(p.status);
    document.getElementById("pd-title").textContent = `${isEn ? "Request" : "Заявка"} #${p.id} · ${tr(p.district)}`;
    const badge = document.getElementById("pd-status-badge");
    badge.textContent = `${meta.code} · ${meta.text}`;
    badge.className = "badge " + meta.cls;

    document.getElementById("pd-hazard-badge").style.display = p.is_hazardous ? "inline-flex" : "none";
    document.getElementById("pd-confirm-badge").textContent = `${isEn ? "Confirmations" : "Подтверждений"}: ${p.confirmations_count || 1}`;
    _renderStepper(p.status);

    const beforeUrl = resolveMediaUrl(p.photo_path);
    const afterUrl = resolveMediaUrl(p.after_photo_path);
    const baWrap = document.getElementById("pd-ba-wrap");
    const photoWrap = document.getElementById("pd-photo-wrap");

    if (beforeUrl && afterUrl) {
      document.getElementById("ba-before-img").src = beforeUrl;
      document.getElementById("ba-after-img").src = afterUrl;
      const range = document.getElementById("ba-range-input");
      if (range) range.value = 50;
      updateBeforeAfterSlider(50);
      baWrap.style.display = "block";
      photoWrap.style.display = "none";
    } else if (beforeUrl) {
      document.getElementById("pd-photo").src = beforeUrl;
      photoWrap.style.display = "block";
      baWrap.style.display = "none";
    } else {
      baWrap.style.display = "none";
      photoWrap.style.display = "none";
    }

    const unitKg = isEn ? "kg" : "кг";
    const unitM3 = isEn ? "m³" : "м³";
    const unitM = isEn ? "m" : "м";
    const unitH = isEn ? "h" : "ч";

    document.getElementById("pd-fractions").textContent = tr(p.fractions || (isEn ? "Mixed Waste" : "Смешанные отходы"));
    document.getElementById("pd-scale").textContent = tr(p.scale_label || (isEn ? "Small" : "Мало"));
    document.getElementById("pd-inventory").textContent = isEn
      ? `${p.bags_120l || 2} bags (120 L), ${p.gloves_pairs || 2} pairs gloves`
      : `${p.bags_120l || 2} меш. (120 л), ${p.gloves_pairs || 2} пар перч.`;
    document.getElementById("pd-addr").textContent = `${tr(p.district)} · ${p.coordinates}`;
    document.getElementById("pd-slot").textContent = p.carrier_slot ? tr(p.carrier_slot) : (isEn ? "Not assigned" : "Не назначен");
    document.getElementById("pd-actual").textContent =
      p.actual_weight_kg !== null && p.actual_weight_kg !== undefined
        ? `${p.actual_weight_kg} ${unitKg} / ${p.actual_volume_m3 ?? "—"} ${unitM3}`
        : `${isEn ? "not measured (est.:" : "не измерялось (смета:"} ${p.estimated_weight_kg} ${unitKg})`;

    document.getElementById("pd-hash-before").textContent = shortHash(p.photo_hash);
    document.getElementById("pd-hash-after").textContent = shortHash(p.after_photo_hash);
    document.getElementById("pd-gps-delta").textContent =
      p.gps_distance_m !== null && p.gps_distance_m !== undefined
        ? `${p.gps_distance_m} ${unitM} (${p.gps_distance_m <= 50 ? (isEn ? "OK ≤50m" : "НОРМА ≤50м") : (isEn ? "EXCEEDED" : "ПРЕВЫШЕНИЕ")})`
        : (isEn ? "not checked" : "не проверялось");
    document.getElementById("pd-server-ts").textContent = p.after_server_timestamp
      ? p.after_server_timestamp.slice(0, 19).replace("T", " ")
      : "—";
    document.getElementById("pd-exif-ts").textContent = p.exif_timestamp || "—";
    const workModeLbl = p.work_mode === "paid" ? (isEn ? "paid" : "оплата") : (isEn ? "volunteer" : "волонтёр");
    document.getElementById("pd-work-meta").textContent = p.work_mode
      ? `${workModeLbl} (${p.work_mode === "paid" ? p.payout_amount + " ₸" : p.volunteer_hours + " " + unitH})`
      : `${p.payout_amount || 2500} ₸ / ${p.volunteer_hours || 1.5} ${unitH}`;

    const commentBox = document.getElementById("pd-comment-box");
    if (p.rejection_reason || p.rework_comment || p.hazard_reason) {
      commentBox.style.display = "block";
      commentBox.textContent = p.rejection_reason
        ? `${isEn ? "Rejection reason" : "Причина отклонения"}: ${tr(p.rejection_reason)}`
        : p.rework_comment
        ? `${isEn ? "Rework comment" : "Комментарий на доработку"}: ${tr(p.rework_comment)}`
        : `${isEn ? "Hazardous waste" : "Опасные отходы"}: ${tr(p.hazard_reason)}`;
    } else {
      commentBox.style.display = "none";
    }

    const role = currentUser?.role;
    const isCoord = ["coordinator", "admin"].includes(role);
    const isExec = ["executor", "coordinator", "admin"].includes(role);

    document.getElementById("pd-verify-wrap").style.display = p.status === "reported" && isCoord ? "flex" : "none";
    document.getElementById("pd-assign-wrap").style.display = p.status === "verified" && isCoord ? "flex" : "none";

    const takeWrap = document.getElementById("pd-take-wrap");
    if (p.status === "assigned" && isExec) {
      document.getElementById("pd-payout-val").textContent = p.payout_amount || 2500;
      document.getElementById("pd-hours-val").textContent = `${p.volunteer_hours || 1.5} ${unitH}`;
      takeWrap.style.display = "flex";
    } else {
      takeWrap.style.display = "none";
    }

    document.getElementById("pd-after-upload-wrap").style.display =
      ["in_progress", "rework"].includes(p.status) && isExec ? "flex" : "none";

    document.getElementById("pd-review-wrap").style.display =
      ["review_pending", "hazardous"].includes(p.status) && isCoord ? "flex" : "none";

    document.getElementById("problem-detail-modal").style.display = "flex";
  }

  function closeProblemDetail() {
    document.getElementById("problem-detail-modal").style.display = "none";
    currentProblemId = null;
  }

  function updateBeforeAfterSlider(val) {
    document.getElementById("ba-after-wrap").style.clipPath = `inset(0 0 0 ${val}%)`;
    document.getElementById("ba-divider").style.left = `${val}%`;
    const lbl = document.getElementById("ba-percent-label");
    if (lbl) lbl.textContent = `${val}%`;
  }

  async function verifyProblem(approved) {
    const reason = document.getElementById("pd-reject-reason").value.trim();
    if (!approved && !reason) {
      return showToast("Укажите причину отклонения", "error");
    }
    try {
      await request(`/problems/${currentProblemId}/verify`, {
        method: "POST",
        body: JSON.stringify({ approved, reason: reason || null }),
      });
      await loadProblems();
      openProblemDetail(currentProblemId);
      showToast(approved ? "Заявка проверена" : "Заявка отклонена", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function assignSlotFromDetail() {
    const slotId = Number(document.getElementById("pd-slot-select").value);
    if (!slotId) return showToast("Выберите открытый слот", "error");
    try {
      await request(`/problems/${currentProblemId}/assign`, {
        method: "POST",
        body: JSON.stringify({ carrier_slot_id: slotId }),
      });
      await loadProblems();
      await loadSlots();
      openProblemDetail(currentProblemId);
      showToast("Слот перевозчика назначен", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function takeProblemWork(workMode) {
    try {
      await request(`/problems/${currentProblemId}/take`, {
        method: "POST",
        body: JSON.stringify({ work_mode: workMode }),
      });
      await loadProblems();
      openProblemDetail(currentProblemId);
      showToast("Задача взята в работу", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function submitAfterPhoto(file) {
    if (!file || !currentProblemId) return;
    showToast("Загружаем фото «После» и сверяем GPS...");
    try {
      const [mediaInfo, gps] = await Promise.all([
        uploadMediaFile(file),
        getGeoLocation(null, null),
      ]);
      const fallbackCoords = problemsCache[currentProblemId]?.coordinates || "43.238900, 76.889700";
      await request(`/problems/${currentProblemId}/complete`, {
        method: "POST",
        body: JSON.stringify({
          after_photo_path: mediaInfo.photo_path,
          after_photo_hash: mediaInfo.photo_hash,
          after_coordinates: gps || fallbackCoords,
        }),
      });
      await loadProblems();
      openProblemDetail(currentProblemId);
      showToast("Фото «После» отправлено на проверку", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function sendToRework() {
    const comment = document.getElementById("pd-rework-comment").value.trim();
    if (!comment) return showToast("Укажите комментарий для доработки", "error");
    try {
      await request(`/problems/${currentProblemId}/rework`, {
        method: "POST",
        body: JSON.stringify({ comment }),
      });
      await loadProblems();
      openProblemDetail(currentProblemId);
      showToast("Возвращено на доработку", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function confirmCompleted() {
    const wRaw = document.getElementById("pd-actual-weight").value.trim();
    const vRaw = document.getElementById("pd-actual-volume").value.trim();
    try {
      await request(`/problems/${currentProblemId}/confirm-completed`, {
        method: "POST",
        body: JSON.stringify({
          actual_weight_kg: wRaw ? Number(wRaw) : null,
          actual_volume_m3: vRaw ? Number(vRaw) : null,
        }),
      });
      await loadProblems();
      await checkAuthStatus();
      openProblemDetail(currentProblemId);
      showToast("Вывоз подтверждён (completed)", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function flagCurrentProblem() {
    if (sandboxMode) return showToast("В sandbox-режиме жалоба не отправляется на сервер", "error");
    const reason = prompt("Укажите причину жалобы (спам, неверные координаты):");
    if (!reason || reason.trim().length < 3) return;
    try {
      await request(`/problems/${currentProblemId}/flag`, {
        method: "POST",
        body: JSON.stringify({ reason: reason.trim() }),
      });
      await loadProblems();
      showToast("Жалоба зафиксирована", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  // ─── LEGAL & ADMIN ──────────────────────────────────────
  function openLegalModal(kind) {
    const title = document.getElementById("legal-title");
    const body = document.getElementById("legal-body");
    const { t } = I18N_H();
    if (kind === "privacy") {
      title.textContent = t("legal_privacy_title");
      body.innerHTML = t("legal_privacy_html");
    } else {
      title.textContent = t("legal_offer_title");
      body.innerHTML = t("legal_offer_html");
    }
    document.getElementById("legal-modal").style.display = "flex";
  }

  function closeLegalModal() {
    document.getElementById("legal-modal").style.display = "none";
  }

  function openSlotModal() {
    document.getElementById("slot-create-modal").style.display = "flex";
  }
  function closeSlotModal() {
    document.getElementById("slot-create-modal").style.display = "none";
  }

  function openAdminPanel() {
    document.getElementById("admin-panel-modal").style.display = "flex";
    loadAdminUsers();
  }
  function closeAdminPanel() {
    document.getElementById("admin-panel-modal").style.display = "none";
  }

  async function loadAdminUsers() {
    try {
      adminUsersCache = await request("/users/all");
      renderAdminUsers(adminUsersCache);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function filterAdminUsers() {
    const q = document.getElementById("admin-search").value.toLowerCase();
    renderAdminUsers(
      adminUsersCache.filter((u) => u.NS.toLowerCase().includes(q) || u.Email.toLowerCase().includes(q))
    );
  }

  function renderAdminUsers(users) {
    const roleKeys = ["resident", "executor", "coordinator", "client", "admin"];
    const roleLbl = (r) => (window.EcoI18n ? window.EcoI18n.roleLabel(r) : r);
    document.getElementById("admin-users-list").innerHTML = users
      .map(
        (u) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:var(--bg-body);border:1px solid var(--border);border-radius:6px;gap:10px;">
          <div>
            <strong>${esc(u.NS)}</strong>
            <div class="muted-note mono" style="font-size:11.5px;">${esc(u.Email)} · ${esc(u.Phone)}</div>
          </div>
          <select aria-label="${esc(u.NS)}" onchange="window.EcoApp.changeUserRole(${u.id}, this.value)"
            style="padding:7px;border-radius:6px;border:1px solid var(--border-strong);background:#fff;min-height:36px;">
            ${roleKeys
              .map((k) => `<option value="${k}" ${u.role === k ? "selected" : ""}>${roleLbl(k)}</option>`)
              .join("")}
          </select>
        </div>`
      )
      .join("");
  }

  async function changeUserRole(userId, newRole) {
    try {
      await request(`/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      showToast("Роль обновлена", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function verifyQuickEmail() {
    const email = document.getElementById("quick-email-input").value.trim();
    const code = document.getElementById("quick-email-code").value.trim();
    if (!email || !/^\d{6}$/.test(code)) {
      return showToast("Введите 6-значный код из письма", "error");
    }
    try {
      await request("/auth/quick-email/verify", {
        method: "POST",
        body: JSON.stringify({ Email: email, code, device_id: getDeviceId() }),
      });
      document.getElementById("quick-email-code-wrap").style.display = "none";
      await checkAuthStatus();
      showToast("Вход по почте выполнен", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function logout() {
    await request("/auth/logout", { method: "POST" }).catch(() => {});
    await checkAuthStatus();
    showToast("Вы вышли из системы");
  }

  async function saveBio() {
    try {
      await request("/users/me", {
        method: "PATCH",
        body: JSON.stringify({ BIO: document.getElementById("profile-bio").value }),
      });
      showToast("Профиль обновлён", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function bindKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        if (e.key === "Escape") e.target.blur();
        return;
      }
      if (e.key === "Escape") {
        closeProblemModal();
        closeProblemDetail();
        closeSlotModal();
        closeTaskModal();
        closeOrgModal();
        closeLegalModal();
        closeAdminPanel();
        document.getElementById("sidebar")?.classList.remove("open");
        return;
      }
      const tabKeys = {
        "1": "map-tab",
        "2": "volunteers-tab",
        "3": "logistics-tab",
        "4": "esg-tab",
        "5": "audit-tab",
      };
      if (tabKeys[e.key]) {
        openTab(tabKeys[e.key]);
      } else if (e.key === "n" || e.key === "N") {
        openProblemModal();
      } else if (e.key === "/") {
        e.preventDefault();
        const activeTab = document.querySelector(".tab-content.active")?.id;
        if (activeTab === "map-tab") document.getElementById("rail-search")?.focus();
        else if (activeTab === "volunteers-tab") document.getElementById("tasks-search-input")?.focus();
        else if (activeTab === "audit-tab") document.getElementById("audit-search")?.focus();
      }
    });
  }

  // ─── BIND FORMS & INIT ──────────────────────────────────
  function init() {
    window.addEventListener("online", updateOnlineBanner);
    window.addEventListener("offline", updateOnlineBanner);
    updateOnlineBanner();
    bindKeyboardShortcuts();

    if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
      navigator.serviceWorker.register("/frontend/sw.js").catch(() => {});
    }

    document.getElementById("problem-upload-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (sandboxMode) return showToast("В sandbox-режиме отправка на сервер отключена", "error");
      const coords = document.getElementById("problem-location").value.trim();
      if (!coords || !uploadedBeforeMedia) {
        return showToast("Загрузите фото и укажите координаты", "error");
      }
      const btn = document.getElementById("problem-submit-btn");
      btn.disabled = true;
      try {
        const ai = currentAIResult || {};
        const created = await request("/problems", {
          method: "POST",
          body: JSON.stringify({
            coordinates: coords,
            district: document.getElementById("problem-district").value,
            project_name: document.getElementById("problem-project").value,
            device_id: getDeviceId(),
            fractions: ai.fractions || "ПЭТ / Смешанный ТБО",
            scale: ai.scale || "small",
            scale_label: ai.scale_label || "Мало (1–2 мешка, 1 чел.)",
            bags_120l: ai.bags_120l || 2,
            gloves_pairs: ai.gloves_pairs || 2,
            estimated_weight_kg: ai.estimated_kg || 15.0,
            is_hazardous: Boolean(ai.is_hazardous),
            hazard_reason: ai.hazard_reason || null,
            ai_advice: ai.ai_advice || "",
            photo_path: uploadedBeforeMedia.photo_path,
            photo_hash: uploadedBeforeMedia.photo_hash,
            photo_uploaded_at: uploadedBeforeMedia.uploaded_at,
            exif_timestamp: ai.exif_timestamp || null,
          }),
        });
        closeProblemModal();
        await loadProblems();
        showToast(
          created.is_hazardous ? "Точка передана в спецреестр (hazardous)" : "Заявка создана (reported)",
          "success"
        );
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById("quick-email-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("quick-email-input").value.trim();
      if (!email) return;
      try {
        const res = await request("/auth/quick-email/request", {
          method: "POST",
          body: JSON.stringify({ Email: email }),
        });
        document.getElementById("quick-email-code-wrap").style.display = "flex";
        document.getElementById("quick-email-send-btn").textContent = "Отправить код повторно";
        if (res.dev_mode && res.dev_code) {
          document.getElementById("quick-email-code").value = res.dev_code;
          showToast(`Dev-режим (SMTP не задан): код ${res.dev_code}`, "success");
        } else {
          showToast("Код отправлен на вашу почту", "success");
        }
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    document.getElementById("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new URLSearchParams();
      fd.append("username", document.getElementById("login-email").value.trim());
      fd.append("password", document.getElementById("login-password").value);
      try {
        await request("/auth/login", { method: "POST", body: fd });
        await checkAuthStatus();
        showToast("Вход выполнен", "success");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    document.getElementById("register-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await request("/users/register", {
          method: "POST",
          body: JSON.stringify({
            NS: document.getElementById("reg-ns").value.trim(),
            Phone: document.getElementById("reg-phone").value.trim(),
            Email: document.getElementById("reg-email").value.trim(),
            password: document.getElementById("reg-password").value,
            device_id: getDeviceId(),
          }),
        });
        showToast("Аккаунт создан (роль: Житель). Войдите в систему.", "success");
        switchAuth("login");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    document.getElementById("slot-create-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await request("/slots", {
          method: "POST",
          body: JSON.stringify({
            carrier_name: document.getElementById("slot-carrier").value.trim(),
            slot_window: document.getElementById("slot-window").value.trim(),
            district: document.getElementById("slot-district").value,
            capacity: Number(document.getElementById("slot-capacity").value),
          }),
        });
        closeSlotModal();
        await loadSlots();
        await loadLogistics();
        showToast("Слот перевозчика создан", "success");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    document.getElementById("task-create-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const probRaw = document.getElementById("task-problem-id").value.trim();
      try {
        await request("/tasks", {
          method: "POST",
          body: JSON.stringify({
            title: document.getElementById("task-title").value.trim(),
            description: document.getElementById("task-desc").value.trim(),
            date: document.getElementById("task-date").value,
            people_needed: Number(document.getElementById("task-people").value),
            eco_problem_id: probRaw ? Number(probRaw) : null,
          }),
        });
        closeTaskModal();
        await loadLogistics();
        showToast("Полевое задание опубликовано", "success");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    document.getElementById("org-create-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await request("/organizations", {
          method: "POST",
          body: JSON.stringify({
            name: document.getElementById("org-name").value.trim(),
            description: document.getElementById("org-desc").value.trim(),
            contacts: document.getElementById("org-contacts").value.trim(),
          }),
        });
        closeOrgModal();
        await loadOrganizations();
        showToast("Организация зарегистрирована", "success");
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    if (window.EcoI18n) window.EcoI18n.applyDom();

    window.addEventListener("eco:langchange", () => {
      setConnectionState(lastConnState);
      if (currentUser) {
        const headerUser = document.getElementById("header-user-label");
        if (headerUser) {
          const shortName = (currentUser.NS || currentUser.Email).split(" ")[0];
          const roleText = window.EcoI18n ? window.EcoI18n.roleLabel(currentUser.role) : currentUser.role;
          headerUser.textContent = `${shortName} · ${roleText}`;
        }
      } else {
        const headerUser = document.getElementById("header-user-label");
        if (headerUser && window.EcoI18n) headerUser.textContent = window.EcoI18n.t("btn_login_default");
      }
      if (allProblemsList.length) {
        renderMapAndRail();
        renderStatusStrip(allProblemsList);
        applyProblemFilters();
      }
      loadSlots();
      const activeTab = document.querySelector(".tab-content.active");
      if (activeTab?.id === "logistics-tab") loadLogistics();
      if (activeTab?.id === "esg-tab") {
        loadEsgReport();
        loadOrganizations();
      }
      if (activeTab?.id === "audit-tab") {
        renderStateMachineDiagram();
        loadAuditLogs();
      }
      sweepDynamicI18n();
    });

    function sweepDynamicI18n() {
      // Dynamic components re-render directly via window.EcoI18n inside eco:langchange.
      if (currentProblemId && document.getElementById("problem-detail-modal")?.style.display === "flex") {
        openProblemDetail(currentProblemId);
      }
    }

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".map-hud")) closeMapHudPanels();
    });

    window.EcoMap.init();
    checkAuthStatus();
    loadSlots();
    loadProblems();
  }

  return {
    init,
    esc,
    openTab,
    toggleSidebar,
    switchAuth,
    fillDemoLogin,
    verifyQuickEmail,
    logout,
    saveBio,
    loadProblems,
    selectMapDistrict,
    toggleMapHud,
    closeMapHudPanels,
    toggleMapLayer,
    setMapStyle,
    setRailFilter,
    renderDispatchRail,
    setTasksViewMode,
    quickSelectStatus,
    applyProblemFilters,
    loadLogistics,
    closeCarrierSlot,
    openTaskModal,
    closeTaskModal,
    createFieldTeam,
    joinFieldTeam,
    triggerCameraCapture,
    handleQuickCameraSelect,
    openProblemModal,
    closeProblemModal,
    onProblemFileChanged,
    getGeoLocation,
    pickLocationOnMap,
    confirmDuplicate,
    confirmDuplicateFromDetail,
    openProblemDetail,
    closeProblemDetail,
    updateBeforeAfterSlider,
    verifyProblem,
    assignSlotFromDetail,
    takeProblemWork,
    submitAfterPhoto,
    sendToRework,
    confirmCompleted,
    flagCurrentProblem,
    loadEsgReport,
    resetEsgFilters,
    downloadEsgCsv,
    downloadEsgPdf,
    loadOrganizations,
    openOrgModal,
    closeOrgModal,
    respondInvite,
    loadAuditLogs,
    filterAuditLogs,
    jumpToStatusFilter,
    openLegalModal,
    closeLegalModal,
    openSlotModal,
    closeSlotModal,
    openAdminPanel,
    closeAdminPanel,
    filterAdminUsers,
    changeUserRole,
    enableSandboxMode,
    disableSandboxMode,
    showToast,
  };
})();

document.addEventListener("DOMContentLoaded", () => window.EcoApp.init());
