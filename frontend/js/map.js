window.EcoMap = (() => {
  let map = null;
  let markers = [];
  let manualPickCallback = null;

  const STATUS_META = {
    reported: { text: "Зафиксирована", cls: "badge-warn", color: "#92580a" },
    verified: { text: "Проверена", cls: "badge-info", color: "#1e4b7a" },
    rejected: { text: "Отклонена", cls: "badge-danger", color: "#9b2c2c" },
    hazardous: { text: "⚠️ Опасные отходы", cls: "badge-danger", color: "#7c2222" },
    assigned: { text: "Назначен слот", cls: "badge-ok", color: "#1b5e3f" },
    in_progress: { text: "В работе", cls: "badge-info", color: "#16385c" },
    review_pending: { text: "На проверке", cls: "badge-warn", color: "#704207" },
    rework: { text: "На доработке", cls: "badge-danger", color: "#9b2c2c" },
    completed: { text: "Вывоз подтвержден", cls: "badge-ok", color: "#14472f" },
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
        min-width: 26px; height: 24px; padding: 0 5px; border-radius: 4px;
        background: ${meta.color}; border: 1.5px solid #f7f6f2;
        color: #f7f6f2; font-family: "IBM Plex Mono", monospace; font-size: 11px; font-weight: 600;
        display: flex; align-items: center; justify-content: center; cursor: pointer;
      `;
      el.textContent = String(prob.id);

      const popup = new maplibregl.Popup({ offset: 14 }).setHTML(`
        <div style="min-width:185px;font-family:'IBM Plex Sans',sans-serif;">
          <strong style="font-family:'IBM Plex Mono',monospace;">#${prob.id}</strong> · ${window.EcoApp.esc(prob.district)}<br>
          <span style="font-size:13px;color:#4a4843;">${window.EcoApp.esc(prob.fractions || "ТБО")}</span><br>
          <span style="font-size:12px;font-weight:600;color:${meta.color};">${meta.text}</span><br>
          <button type="button" onclick="window.EcoApp.openProblemDetail(${prob.id})"
            style="margin-top:8px;background:#1b5e3f;color:#f7f6f2;border:none;padding:7px 10px;border-radius:4px;cursor:pointer;font-size:13px;font-weight:500;width:100%;">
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

