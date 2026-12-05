window.EcoApp = (() => {
  const { request, uploadMediaFile, resolveMediaUrl, getBase } = window.EcoAPI;
  const { STATUS_META } = window.EcoMap;

  let problemsCache = {};
  let slotsCache = [];
  let currentUser = null;
  let currentProblemId = null;
  let currentAIResult = null;
  let uploadedBeforeMedia = null;
  let adminUsersCache = [];

  const ROLE_LABELS = {
    resident: "Житель",
    executor: "Исполнитель / Волонтер",
    coordinator: "Координатор",
    client: "Заказчик ESG",
    admin: "Администратор",
  };

  function esc(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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
    document.getElementById(tabId).classList.add("active");
    if (btn) btn.classList.add("active");

    if (tabId === "map-tab") window.EcoMap.resize();
    if (tabId === "volunteers-tab") {
      loadProblems();
      loadSlots();
    }
    if (tabId === "esg-tab") loadEsgReport();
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

  async function checkAuthStatus() {
    try {
      const user = await request("/users/me");
      currentUser = user;
      document.getElementById("login-section").style.display = "none";
      document.getElementById("register-section").style.display = "none";
      document.getElementById("profile-section").style.display = "block";

      document.getElementById("profile-avatar-letter").textContent = (user.NS || "?")[0].toUpperCase();
      document.getElementById("profile-name").textContent = user.NS;
      document.getElementById("profile-role").textContent = ROLE_LABELS[user.role] || user.role;
      document.getElementById("profile-id").textContent = user.id;
      document.getElementById("profile-email").textContent = user.Email;
      document.getElementById("profile-phone").textContent = user.Phone;
      document.getElementById("profile-bio").value = user.BIO || "";
      document.getElementById("profile-hours").textContent = user.verified_hours || 0;
      document.getElementById("profile-payout").textContent = user.earned_payout || 0;

      const isAdminOrCoord = ["admin", "coordinator"].includes(user.role);
      document.getElementById("admin-panel-btn").style.display = isAdminOrCoord ? "inline-flex" : "none";
      document.getElementById("create-slot-btn").style.display = isAdminOrCoord ? "inline-flex" : "none";
    } catch {
      currentUser = null;
      document.getElementById("login-section").style.display = "block";
      document.getElementById("register-section").style.display = "none";
      document.getElementById("profile-section").style.display = "none";
      document.getElementById("create-slot-btn").style.display = "none";
    }
  }

  async function loadSlots() {
    try {
      slotsCache = await request("/slots");
      const sel = document.getElementById("pd-slot-select");
      if (sel) {
        const openSlots = slotsCache.filter((s) => s.status === "open");
        sel.innerHTML = openSlots.length
          ? openSlots
              .map(
                (s) =>
                  `<option value="${s.id}">${esc(s.carrier_name)} · ${esc(s.slot_window)} (${s.current_load}/${s.capacity})</option>`
              )
              .join("")
          : '<option value="">Нет открытых слотов</option>';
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

      const problems = await request(`/problems${params.toString() ? "?" + params.toString() : ""}`);
      problemsCache = {};

      let activeCount = 0;
      let completedCount = 0;
      let actualKg = 0;

      problems.forEach((p) => {
        problemsCache[p.id] = p;
        if (p.status === "completed") {
          completedCount++;
          if (p.actual_weight_kg !== null && p.actual_weight_kg !== undefined) {
            actualKg += Number(p.actual_weight_kg);
          }
        } else if (!["rejected", "hazardous"].includes(p.status)) {
          activeCount++;
        }
      });

      document.getElementById("stat-active").textContent = activeCount;
      document.getElementById("stat-picked").textContent = completedCount;
      document.getElementById("stat-kg").textContent = Math.round(actualKg);

      window.EcoMap.renderMarkers(problems, openProblemDetail);
      renderProblemTasks(problems);
    } catch (err) {
      if (listEl) {
        const code = err.status ? `HTTP ${err.status}` : "OFFLINE / NETWORK";
        listEl.innerHTML = `
          <div class="error-page-card" style="margin:16px auto;">
            <div class="error-code mono">${code}</div>
            <h1>Не удалось загрузить реестр</h1>
            <p>${esc(err.message)}</p>
            <div class="error-actions">
              <button type="button" class="btn" onclick="window.EcoApp.loadProblems()">🔄 Повторить</button>
              <button type="button" class="btn btn-outline" onclick="window.EcoApp.openTab('map-tab', document.querySelector('.tab-btn'))">На карту</button>
            </div>
          </div>`;
      }
    }
  }

  function renderProblemTasks(problems) {
    const listEl = document.getElementById("problem-tasks-list");
    if (!listEl) return;
    if (!problems.length) {
      listEl.innerHTML = '<div class="empty-state">Заявок по выбранным фильтрам не найдено.</div>';
      return;
    }

    const rows = problems
      .map((p) => {
        const meta = STATUS_META[p.status] || STATUS_META.reported;
        return `
          <tr>
            <td data-label="ID" class="mono">#${p.id}</td>
            <td data-label="Район">${esc(p.district)}</td>
            <td data-label="Статус"><span class="badge ${meta.cls}">${meta.text}</span></td>
            <td data-label="Фракции">${esc(p.fractions || "ТБО")}</td>
            <td data-label="Оценка" class="mono">${p.estimated_weight_kg} кг (${esc(p.scale || "small")})</td>
            <td data-label="Подтв." class="mono">${p.confirmations_count || 1}${p.is_flagged ? " 🚩" : ""}</td>
            <td data-label="Действие">
              <button type="button" class="btn btn-outline" style="min-height:38px;padding:6px 12px;" onclick="window.EcoApp.openProblemDetail(${p.id})">
                Карточка
              </button>
            </td>
          </tr>`;
      })
      .join("");

    listEl.innerHTML = `
      <table class="ledger-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Район</th>
            <th>Статус</th>
            <th>Фракции</th>
            <th>Оценка</th>
            <th>Подтв.</th>
            <th>Действие</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  // ─── СОЗДАНИЕ ТОЧКИ + ДЕДУПЛИКАЦИЯ + ЗАГРУЗКА ФАЙЛА ───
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
      if (statusEl) statusEl.textContent = "Определяем GPS...";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
          if (targetInputId) document.getElementById(targetInputId).value = coords;
          if (statusEl) statusEl.textContent = `GPS: ±${Math.round(pos.coords.accuracy)} м`;
          checkDuplicateRadius(pos.coords.latitude, pos.coords.longitude);
          resolve(coords);
        },
        () => {
          if (statusEl) statusEl.textContent = "Доступ к GPS отклонён — нажмите «Выбрать на карте».";
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  function pickLocationOnMap() {
    document.getElementById("problem-modal").style.display = "none";
    showToast("Нажмите на карту, чтобы указать точку вручную");
    window.EcoMap.enableManualPick((coords) => {
      document.getElementById("problem-modal").style.display = "flex";
      document.getElementById("problem-location").value = coords;
      document.getElementById("geo-status").textContent = "Точка выбрана вручную на карте";
      const [lat, lng] = coords.split(",").map((x) => parseFloat(x.trim()));
      if (!isNaN(lat) && !isNaN(lng)) checkDuplicateRadius(lat, lng);
    });
  }

  async function checkDuplicateRadius(lat, lng) {
    const warn = document.getElementById("duplicate-warning");
    if (!warn) return;
    try {
      const data = await request(`/problems/check-duplicate?lat=${lat}&lng=${lng}&radius_m=50`);
      if (data.duplicates && data.duplicates.length > 0) {
        const d = data.duplicates[0];
        warn.style.display = "block";
        warn.innerHTML = `
          <strong>⚠️ Рядом (${d.distance_m} м) уже есть активная точка #${d.id}</strong><br>
          <span style="font-size:13px;">Вы можете подтвердить существующую точку вместо создания дубля.</span>
          <button type="button" class="btn btn-secondary" style="width:100%;margin-top:8px;"
            onclick="window.EcoApp.confirmDuplicate(${d.id})">
            🤝 Подтвердить точку #${d.id}
          </button>`;
      } else {
        warn.style.display = "none";
      }
    } catch {
      warn.style.display = "none";
    }
  }

  async function confirmDuplicate(probId) {
    try {
      await request(`/problems/${probId}/confirm-duplicate`, { method: "POST" });
      closeProblemModal();
      await loadProblems();
      showToast(`Подтверждение добавлено к точке #${probId}`, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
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
        `${aiData.bags_120l} меш. (120 л), ${aiData.gloves_pairs} пар перчаток (~${aiData.estimated_kg} кг)`;
      document.getElementById("ai-advice").textContent = aiData.ai_advice || "";

      const hazardBadge = document.getElementById("ai-hazard-badge");
      const submitBtn = document.getElementById("problem-submit-btn");
      if (aiData.is_hazardous) {
        aiBox.classList.add("hazardous");
        hazardBadge.style.display = "inline-block";
        submitBtn.textContent = "🚨 Отправить в спецреестр";
        submitBtn.className = "btn btn-danger";
      } else {
        aiBox.classList.remove("hazardous");
        hazardBadge.style.display = "none";
        submitBtn.textContent = "Отправить заявку";
        submitBtn.className = "btn";
      }
      aiBox.style.display = "flex";
    }
  }

  // ─── КАРТОЧКА ТОЧКИ И СТРОГАЯ МАШИНА СОСТОЯНИЙ ─────────
  function openProblemDetail(probId) {
    const p = problemsCache[probId];
    if (!p) return;
    currentProblemId = probId;
    window.EcoMap.closePopups();

    const meta = STATUS_META[p.status] || STATUS_META.reported;
    document.getElementById("pd-title").textContent = `Заявка #${p.id}`;
    const badge = document.getElementById("pd-status-badge");
    badge.textContent = meta.text;
    badge.className = "badge " + meta.cls;

    document.getElementById("pd-hazard-badge").style.display = p.is_hazardous ? "inline-block" : "none";

    const beforeUrl = resolveMediaUrl(p.photo_path);
    const afterUrl = resolveMediaUrl(p.after_photo_path);
    const baWrap = document.getElementById("pd-ba-wrap");
    const photoWrap = document.getElementById("pd-photo-wrap");

    if (beforeUrl && afterUrl) {
      document.getElementById("ba-before-img").src = beforeUrl;
      document.getElementById("ba-after-img").src = afterUrl;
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

    document.getElementById("pd-fractions").textContent = p.fractions || "ТБО";
    document.getElementById("pd-scale").textContent = p.scale_label || "Мало";
    document.getElementById("pd-inventory").textContent =
      `${p.bags_120l || 2} меш. (120 л), ${p.gloves_pairs || 2} пар перчаток`;
    document.getElementById("pd-addr").textContent = `${p.district} · ${p.coordinates}`;
    document.getElementById("pd-slot").textContent = p.carrier_slot || "Не назначен";
    document.getElementById("pd-actual").textContent =
      p.actual_weight_kg !== null && p.actual_weight_kg !== undefined
        ? `${p.actual_weight_kg} кг / ${p.actual_volume_m3 ?? "—"} м³`
        : "не измерялось (оценка: " + p.estimated_weight_kg + " кг)";

    const commentBox = document.getElementById("pd-comment-box");
    if (p.rejection_reason || p.rework_comment) {
      commentBox.style.display = "block";
      commentBox.textContent = p.rejection_reason
        ? `Причина отклонения: ${p.rejection_reason}`
        : `Комментарий на доработку: ${p.rework_comment}`;
    } else {
      commentBox.style.display = "none";
    }

    const role = currentUser?.role;
    const isCoord = ["coordinator", "admin"].includes(role);
    const isExec = ["executor", "coordinator", "admin"].includes(role);

    document.getElementById("pd-verify-wrap").style.display = p.status === "reported" && isCoord ? "block" : "none";
    document.getElementById("pd-assign-wrap").style.display = p.status === "verified" && isCoord ? "block" : "none";

    const takeWrap = document.getElementById("pd-take-wrap");
    if (p.status === "assigned" && isExec) {
      document.getElementById("pd-payout-val").textContent = p.payout_amount || 2500;
      document.getElementById("pd-hours-val").textContent = p.volunteer_hours || 1.5;
      takeWrap.style.display = "flex";
    } else {
      takeWrap.style.display = "none";
    }

    document.getElementById("pd-after-upload-wrap").style.display =
      ["in_progress", "rework"].includes(p.status) && isExec ? "block" : "none";

    document.getElementById("pd-review-wrap").style.display =
      ["review_pending", "hazardous"].includes(p.status) && isCoord ? "block" : "none";

    document.getElementById("problem-detail-modal").style.display = "flex";
  }

  function closeProblemDetail() {
    document.getElementById("problem-detail-modal").style.display = "none";
    currentProblemId = null;
  }

  function updateBeforeAfterSlider(val) {
    document.getElementById("ba-after-wrap").style.clipPath = `inset(0 0 0 ${val}%)`;
    document.getElementById("ba-divider").style.left = `${val}%`;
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
      showToast("Вывоз подтвержден (completed)!", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function flagCurrentProblem() {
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

  // ─── ЭТАП 4: ESG-ДАШБОРД, ФИЛЬТРЫ, CSV И PDF ────────────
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

  async function loadEsgReport() {
    const list = document.getElementById("esg-cases-list");
    list.innerHTML = '<div class="skeleton-row"></div><div class="skeleton-row"></div>';
    try {
      const data = await request(`/problems/esg-report${_esgQuery()}`);
      document.getElementById("esg-confirmed").textContent = data.completed_count;
      document.getElementById("esg-kg").textContent =
        data.actual_weight_kg !== null ? `${data.actual_weight_kg} кг` : "не измерялось";
      document.getElementById("esg-vol").textContent =
        data.actual_volume_m3 !== null ? `${data.actual_volume_m3} м³` : "не измерялось";
      document.getElementById("esg-hours").textContent = `${data.verified_hours} ч`;
      document.getElementById("esg-methodology").textContent = data.methodology;

      if (!data.verified_cases.length) {
        list.innerHTML = '<div class="empty-state">Нет завершённых уборок по выбранным фильтрам.</div>';
        return;
      }

      const rows = data.verified_cases
        .map(
          (c) => `
          <tr>
            <td data-label="ID" class="mono">#${c.id}</td>
            <td data-label="Район">${esc(c.district)}</td>
            <td data-label="Проект">${esc(c.project_name)}</td>
            <td data-label="Факт. вес" class="mono">${c.actual_weight_kg !== null ? c.actual_weight_kg + " кг" : "не измерялось"}</td>
            <td data-label="Факт. объём" class="mono">${c.actual_volume_m3 !== null ? c.actual_volume_m3 + " м³" : "не измерялось"}</td>
            <td data-label="Завершено" class="mono">${esc((c.completed_at || "").slice(0, 19).replace("T", " "))}</td>
            <td data-label="Аудит">
              <button type="button" class="btn btn-outline" style="min-height:38px;padding:6px 12px;" onclick="window.EcoApp.openProblemDetail(${c.id})">
                До / После
              </button>
            </td>
          </tr>`
        )
        .join("");

      list.innerHTML = `
        <table class="ledger-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Район</th>
              <th>Проект</th>
              <th>Факт. вес</th>
              <th>Факт. объём</th>
              <th>Завершено (UTC)</th>
              <th>Аудит</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>`;
    } catch (err) {
      const code = err.status ? `HTTP ${err.status}` : "OFFLINE / NETWORK";
      list.innerHTML = `
        <div class="error-page-card" style="margin:16px auto;">
          <div class="error-code mono">${code}</div>
          <h1>Не удалось загрузить ESG-отчёт</h1>
          <p>${esc(err.message)}</p>
          <div class="error-actions">
            <button type="button" class="btn" onclick="window.EcoApp.loadEsgReport()">🔄 Повторить</button>
          </div>
        </div>`;
    }
  }

  function downloadEsgCsv() {
    window.open(`${getBase()}/problems/esg-report.csv${_esgQuery()}`, "_blank");
  }

  function downloadEsgPdf() {
    window.open(`${getBase()}/problems/esg-report.pdf${_esgQuery()}`, "_blank");
  }

  // ─── СЛОТЫ ПЕРЕВОЗЧИКОВ И АДМИН-РОЛИ ────────────────────
  function openLegalModal(kind) {
    const title = document.getElementById("legal-title");
    const body = document.getElementById("legal-body");
    if (kind === "privacy") {
      title.textContent = "Политика обработки персональных данных";
      body.innerHTML = `
        <p>Настоящая Политика определяет порядок сбора, хранения и защиты персональных данных пользователей платформы EcoVolunteers в соответствии с Законом Республики Казахстан от 21 мая 2013 года № 94-V «О персональных данных и их защите».</p>
        <h4>1. Состав обрабатываемых данных</h4>
        <p>При использовании сервиса обрабатываются: адрес электронной почты, ФИО и номер телефона (при добровольной регистрации), технический идентификатор устройства (device_id) для анонимных обращений, геокоординаты точек загрязнения и фотоматериалы «До» и «После».</p>
        <h4>2. Цели обработки</h4>
        <p>Данные используются исключительно для координации уборки и вывоза ТБО, проверки достоверности выполненных работ (GPS-сверка в радиусе 50 м, SHA-256 контроль медиафайлов), расчёта вознаграждения исполнителей и формирования верифицированной B2B ESG-отчётности.</p>
        <h4>3. Защита и хранение</h4>
        <p>Сессионные токены передаются через защищённые httpOnly cookies (SameSite=Strict). Загружаемые изображения проходят проверку MIME-типа и хранятся с обезличенными именами файлов. Доступ к журналу аудита (audit_logs) ограничен ролями coordinator и admin.</p>
      `;
    } else {
      title.textContent = "Публичная оферта на оказание услуг по очистке территорий и вывозу отходов";
      body.innerHTML = `
        <p>г. Алматы, редакция от 05.12.2026 г. Настоящий документ является официальным предложением (публичной офертой) оператора платформы EcoVolunteers в соответствии со ст. 395 и ст. 683 Гражданского кодекса Республики Казахстан (ГК РК).</p>
        <h4>1. Термины и акцепт оферты</h4>
        <p>1.1. Акцептом оферты в силу ст. 396 ГК РК признаётся оформление заказа на организацию уборки/вывоза отходов через платформу и/или оплата выставленного счёта Заказчиком (юридическим лицом, УК, девелопером или ИП).</p>
        <p>1.2. Сторонами по договору выступают Исполнитель (оператор платформы и привлечённые подрядчики/перевозчики ТБО) и Заказчик.</p>
        <h4>2. Предмет договора</h4>
        <p>2.1. Исполнитель обязуется организовать точечную очистку указанной территории (микро-клининг), обеспечить вывоз собранных отходов в рамках подтверждённого слота перевозчика ТБО на специализированный полигон или пункт переработки в соответствии с нормами Экологического кодекса РК, а также предоставить верифицированный ESG-отчёт (CSV/PDF).</p>
        <p>2.2. Опасные, строительные, химические и биологические отходы не подлежат уборке силами волонтёров и передаются в специализированный реестр (статус hazardous).</p>
        <h4>3. Порядок приёмки и аудит «До / После»</h4>
        <p>3.1. Услуга считается оказанной только после перевода заявки в статус completed: при наличии исходного фото «До», фото «После» с GPS-отклонением не более 50 метров, прохождения проверки координатором и подтверждения фактического вывоза машиной.</p>
        <p>3.2. Фактический вес (кг) и объём (м³) отражаются в отчёте только при проведении реального замера; при отсутствии замера указывается «не измерялось» без подмены оценочными значениями.</p>
        <h4>4. Ответственность и разрешение споров</h4>
        <p>4.1. Все критические переходы статусов фиксируются в неизменяемом журнале аудита (audit_logs). Споры разрешаются в претензионном порядке (срок ответа 10 рабочих дней), а при недостижении согласия передаются в суд по месту нахождения Исполнителя в соответствии с законодательством РК.</p>
      `;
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
    document.getElementById("admin-users-list").innerHTML = users
      .map(
        (u) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:#f9fafb;border-radius:10px;gap:10px;">
          <div>
            <strong>${esc(u.NS)}</strong>
            <div style="font-size:12px;color:#4b5563;">${esc(u.Email)} · ${esc(u.Phone)}</div>
          </div>
          <select aria-label="Роль пользователя ${esc(u.NS)}" onchange="window.EcoApp.changeUserRole(${u.id}, this.value)"
            style="padding:8px;border-radius:8px;border:1px solid #d1d5db;min-height:40px;">
            ${Object.entries(ROLE_LABELS)
              .map(([k, v]) => `<option value="${k}" ${u.role === k ? "selected" : ""}>${v}</option>`)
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
      showToast("✅ Вход по почте выполнен", "success");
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

  function initLeaves() {
    const container = document.getElementById("leaf-backdrop");
    if (!container || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#1b5e3f", "#4a5d47", "#6b705c", "#3f5741"];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const wrap = document.createElement("div");
      wrap.className = "leaf-particle";
      const size = 26 + (i % 4) * 6;
      const left = ((i * 7 + 4) % 94) + "%";
      const duration = 18 + (i % 5) * 4;
      const delay = -(i * 2.3);
      const sway = (i % 2 === 0 ? 1 : -1) * (22 + (i % 3) * 12);
      const opacity = (0.16 + (i % 3) * 0.035).toFixed(3);
      const color = colors[i % colors.length];

      wrap.style.left = left;
      wrap.style.animationDuration = `${duration}s`;
      wrap.style.animationDelay = `${delay}s`;
      wrap.style.setProperty("--leaf-sway", `${sway}px`);
      wrap.style.setProperty("--leaf-opacity", opacity);

      wrap.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 0 0 8 20C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z"/></svg>`;
      container.appendChild(wrap);
    }
  }

  // ─── BIND FORMS & INIT ──────────────────────────────────
  function init() {
    initLeaves();
    window.addEventListener("online", updateOnlineBanner);
    window.addEventListener("offline", updateOnlineBanner);
    updateOnlineBanner();

    if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
      navigator.serviceWorker.register("/frontend/sw.js").catch(() => {});
    }

    document.getElementById("problem-upload-form").addEventListener("submit", async (e) => {
      e.preventDefault();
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
          created.is_hazardous ? "⚠️ Точка отправлена в спецреестр" : "✅ Заявка создана (reported)",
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
        document.getElementById("quick-email-send-btn").textContent = "🔄 Отправить код повторно";
        if (res.dev_mode && res.dev_code) {
          document.getElementById("quick-email-code").value = res.dev_code;
          showToast(`Dev-режим (SMTP не задан): код ${res.dev_code}`, "success");
        } else {
          showToast("Код отправлен на вашу почту!", "success");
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
        showToast("Добро пожаловать!", "success");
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
        showToast("Слот перевозчика создан", "success");
      } catch (err) {
        showToast(err.message, "error");
      }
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
    verifyQuickEmail,
    logout,
    saveBio,
    loadProblems,
    triggerCameraCapture,
    handleQuickCameraSelect,
    openProblemModal,
    closeProblemModal,
    onProblemFileChanged,
    getGeoLocation,
    pickLocationOnMap,
    confirmDuplicate,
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
    downloadEsgCsv,
    downloadEsgPdf,
    openLegalModal,
    closeLegalModal,
    openSlotModal,
    closeSlotModal,
    openAdminPanel,
    closeAdminPanel,
    filterAdminUsers,
    changeUserRole,
  };
})();

document.addEventListener("DOMContentLoaded", () => window.EcoApp.init());

