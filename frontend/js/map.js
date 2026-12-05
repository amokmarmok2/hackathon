window.EcoMap = (() => {
  let map = null;
  let markers = [];
  let manualPickCallback = null;

  const STATUS_META = {
    reported: { text: "Зафиксирована", cls: "badge-warn", color: "#d97706" },
    verified: { text: "Проверена", cls: "badge-info", color: "#2563eb" },
    rejected: { text: "Отклонена", cls: "badge-danger", color: "#dc2626" },
    hazardous: { text: "⚠️ Опасные отходы", cls: "badge-danger", color: "#b91c1c" },
    assigned: { text: "Назначен слот", cls: "badge", color: "#059669" },
    in_progress: { text: "В работе", cls: "badge-info", color: "#1d4ed8" },
    review_pending: { text: "На проверке", cls: "badge-warn", color: "#7c3aed" },
    rework: { text: "На доработке", cls: "badge-danger", color: "#ea580c" },
    completed: { text: "Вывоз подтвержден", cls: "badge", color: "#047857" },
  };

  function init() {
    if (typeof maplibregl === "undefined") {
      document.getElementById("map").innerHTML =
        '<div class="empty-state">Библиотека MapLibre GL JS не загрузилась. Проверьте сеть.</div>';
      return;
    }

    let fallbackUsed = false;
    map = new maplibregl.Map({
      container: "map",
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [76.8897, 43.2389],
      zoom: 12.5,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    map.on("error", () => {
      if (!fallbackUsed) {
        fallbackUsed = true;
        map.setStyle({
          version: 8,
          sources: {
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
            },
          },
          layers: [{ id: "osm", type: "raster", source: "osm" }],
        });
      }
    });

    map.on("click", (e) => {
      if (manualPickCallback) {
        const coords = `${e.lngLat.lat.toFixed(6)}, ${e.lngLat.lng.toFixed(6)}`;
        const cb = manualPickCallback;
        manualPickCallback = null;
        map.getCanvas().style.cursor = "";
        cb(coords);
      }
    });

    const mapEl = document.getElementById("map");
    if (window.ResizeObserver) {
      new ResizeObserver(() => map && map.resize()).observe(mapEl);
    }
    window.addEventListener("load", () => map && map.resize());
    setTimeout(() => map && map.resize(), 200);
  }

  function resize() {
    if (map) setTimeout(() => map.resize(), 120);
  }

  function enableManualPick(callback) {
    manualPickCallback = callback;
    if (map) map.getCanvas().style.cursor = "crosshair";
  }

  function closePopups() {
    markers.forEach((m) => m.getPopup()?.remove());
  }

  function renderMarkers(problems, onOpenDetail) {
    markers.forEach((m) => m.remove());
    markers = [];
    if (!map || typeof maplibregl === "undefined") return;

    problems.forEach((prob) => {
      const parts = (prob.coordinates || "").split(",").map((x) => parseFloat(x.trim()));
      if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return;

      const meta = STATUS_META[prob.status] || STATUS_META.reported;
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", `Точка #${prob.id}: ${meta.text}`);
      el.style.cssText = `
        width: 28px; height: 28px; border-radius: 50%;
        background: ${meta.color}; border: 2.5px solid #ffffff;
        color: #ffffff; font-size: 11px; font-weight: 700;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3); cursor: pointer;
      `;
      el.textContent = String(prob.id);

      const popup = new maplibregl.Popup({ offset: 16 }).setHTML(`
        <div style="min-width:185px;text-align:center;font-family:Inter,sans-serif;">
          <strong>Точка #${prob.id}</strong><br>
          <span style="font-size:13px;color:#374151;">${window.EcoApp.esc(prob.fractions || "ТБО")}</span><br>
          <span style="font-size:12px;font-weight:700;color:${meta.color};">${meta.text}</span><br>
          <button type="button" onclick="window.EcoApp.openProblemDetail(${prob.id})"
            style="margin-top:8px;background:#059669;color:#fff;border:none;padding:8px 12px;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;width:100%;">
            Открыть карточку
          </button>
        </div>
      `);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([parts[1], parts[0]])
        .setPopup(popup)
        .addTo(map);
      markers.push(marker);
    });
  }

  return { init, resize, renderMarkers, closePopups, enableManualPick, STATUS_META };
})();

