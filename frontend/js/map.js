window.EcoMap = (() => {
  let map = null;
  let markers = [];
  let markersById = {};
  let manualPickCallback = null;
  let currentProblems = [];
  let lastOnOpenDetail = null;

  const STATUS_META = {
    reported: { text: "Зафиксирована", code: "RPT", cls: "badge-warn", color: "#9b7438" },
    verified: { text: "Проверена", code: "VRF", cls: "badge-info", color: "#2b5f70" },
    rejected: { text: "Отклонена", code: "REJ", cls: "badge-danger", color: "#a43b31" },
    hazardous: { text: "Опасные отходы", code: "HAZ", cls: "badge-danger", color: "#8e2d24" },
    assigned: { text: "Назначен слот", code: "ASN", cls: "badge-ok", color: "#193741" },
    in_progress: { text: "В работе", code: "WRK", cls: "badge-info", color: "#235262" },
    review_pending: { text: "На проверке", code: "REV", cls: "badge-warn", color: "#866029" },
    rework: { text: "На доработке", code: "RWK", cls: "badge-danger", color: "#a43b31" },
    completed: { text: "Вывоз подтверждён", code: "CMP", cls: "badge-ok", color: "#132b33" },
  };

  const DISTRICT_VIEWPORTS = {
    "": { center: [76.905, 43.242], zoom: 12.2 },
    "Алмалинский": { center: [76.895, 43.248], zoom: 13.4 },
    "Бостандыкский": { center: [76.905, 43.218], zoom: 13.2 },
    "Медеуский": { center: [76.962, 43.235], zoom: 13.1 },
    "Центр": { center: [76.935, 43.254], zoom: 13.8 },
  };

  const OSM_STYLE = {
    version: 8,
    sources: {
      osm: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
      },
    },
    layers: [{ id: "osm", type: "raster", source: "osm" }],
  };

  function updateTelemetry(lat, lng) {
    const el = document.getElementById("map-cursor-telemetry");
    if (!el || !map) return;
    const z = map.getZoom().toFixed(1);
    const isEn = window.EcoI18n && window.EcoI18n.getLang() === "en";
    if (isEn) {
      el.textContent = `${lat.toFixed(6)}° N · ${lng.toFixed(6)}° E · Z ${z}`;
    } else {
      el.textContent = `${lat.toFixed(6)}° с. ш. · ${lng.toFixed(6)}° в. д. · М ${z}`;
    }
  }

  function init() {
    if (typeof maplibregl === "undefined") {
      document.getElementById("map").innerHTML =
        '<div class="empty-state">Библиотека MapLibre GL JS не загрузилась. Проверьте подключение или используйте вкладки Реестр / Логистика.</div>';
      return;
    }

    let fallbackUsed = false;
    map = new maplibregl.Map({
      container: "map",
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [76.905, 43.242],
      zoom: 12.2,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");

    map.on("error", () => {
      if (!fallbackUsed) {
        fallbackUsed = true;
        map.setStyle(OSM_STYLE);
      }
    });

    map.on("mousemove", (e) => {
      updateTelemetry(e.lngLat.lat, e.lngLat.lng);
    });

    map.on("zoomend", () => {
      const c = map.getCenter();
      updateTelemetry(c.lat, c.lng);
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
    setTimeout(() => map && map.resize(), 220);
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

  function setMapStyle(styleKey) {
    const mapEl = document.getElementById("map");
    if (!map || !mapEl) return;
    mapEl.classList.remove("theme-blueprint");

    if (styleKey === "osm") {
      map.setStyle(OSM_STYLE);
    } else if (styleKey === "blueprint") {
      map.setStyle("https://tiles.openfreemap.org/styles/liberty");
      mapEl.classList.add("theme-blueprint");
    } else {
      map.setStyle("https://tiles.openfreemap.org/styles/liberty");
    }

    if (currentProblems.length) {
      setTimeout(() => renderMarkers(currentProblems, lastOnOpenDetail), 200);
    }
  }

  function flyToDistrict(district) {
    if (!map) return;
    const preset = DISTRICT_VIEWPORTS[district || ""] || DISTRICT_VIEWPORTS[""];
    map.flyTo({ center: preset.center, zoom: preset.zoom, duration: 650 });
  }

  function focusProblem(probId, coordinates) {
    if (!map) return;
    const parts = (coordinates || "").split(",").map((x) => parseFloat(x.trim()));
    if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      map.flyTo({ center: [parts[1], parts[0]], zoom: 15, duration: 550 });
    }
    closePopups();
    const marker = markersById[probId];
    if (marker && marker.getPopup()) {
      marker.togglePopup();
    }
  }

  function renderMarkers(problems, onOpenDetail) {
    currentProblems = problems || [];
    lastOnOpenDetail = onOpenDetail;

    markers.forEach((m) => m.remove());
    markers = [];
    markersById = {};
    if (!map || typeof maplibregl === "undefined") return;

    currentProblems.forEach((prob) => {
      const parts = (prob.coordinates || "").split(",").map((x) => parseFloat(x.trim()));
      if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return;

      const meta = window.EcoI18n
        ? window.EcoI18n.statusMeta(prob.status)
        : (STATUS_META[prob.status] || STATUS_META.reported);
      const isEn = window.EcoI18n && window.EcoI18n.getLang() === "en";
      const tr = window.EcoI18n ? window.EcoI18n.tr : (s) => s;
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", `${isEn ? "Point" : "Точка"} #${prob.id}: ${meta.text}`);
      el.style.cssText = `
        min-width: 30px; height: 22px; padding: 0 7px; border-radius: 999px;
        background: ${meta.color}; border: 1.5px solid #fbfaf8;
        box-shadow: 0 1px 4px rgba(25, 55, 65, 0.28);
        color: #fbfaf8; font-family: "PP Neue Montreal", "Neue Montreal", "Onest", "Inter", sans-serif; font-size: 10px; font-weight: 600;
        display: flex; align-items: center; justify-content: center; gap: 3px; cursor: pointer;
      `;
      el.textContent = `${meta.code}·${prob.id}`;

      const esc = window.EcoApp ? window.EcoApp.esc : (s) => String(s || "");
      const unitKg = isEn ? "kg" : "кг";
      const slotFallback = isEn ? "not assigned" : "не назначен";
      const estLabel = isEn ? "Est." : "Оценка";
      const slotLabel = isEn ? "Slot" : "Слот";
      const btnLabel = isEn ? "Open dossier" : "Открыть досье";
      const popup = new maplibregl.Popup({ offset: 14 }).setHTML(`
        <div style="min-width:210px;font-family:'PP Neue Montreal','Neue Montreal','Onest','Inter',sans-serif;color:#193741;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(25,55,65,0.14);padding-bottom:4px;margin-bottom:6px;">
            <strong style="font-size:12px;">№${prob.id} · ${meta.code}</strong>
            <span style="font-size:11px;color:#445960;">${esc(tr(prob.district))}</span>
          </div>
          <div style="font-size:12.5px;font-weight:600;margin-bottom:3px;">${esc(tr(prob.fractions || (isEn ? "Mixed waste" : "Смешанные отходы")))}</div>
          <div style="font-size:11.5px;color:${meta.color};font-weight:600;margin-bottom:4px;">${meta.text}</div>
          <div style="font-size:11px;color:#445960;">
            ${estLabel}: ${prob.estimated_weight_kg} ${unitKg} · ${slotLabel}: ${esc(tr(prob.carrier_slot || slotFallback))}
          </div>
          <button type="button" onclick="window.EcoApp.openProblemDetail(${prob.id})"
            style="margin-top:8px;background:#193741;color:#ebe7e1;border:none;padding:7px 12px;border-radius:999px;cursor:pointer;font-size:12px;font-weight:600;width:100%;">
            ${btnLabel}
          </button>
        </div>
      `);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([parts[1], parts[0]])
        .setPopup(popup)
        .addTo(map);
      markers.push(marker);
      markersById[prob.id] = marker;
    });
  }

  return {
    init,
    resize,
    renderMarkers,
    closePopups,
    enableManualPick,
    setMapStyle,
    flyToDistrict,
    focusProblem,
    STATUS_META,
  };
})();
