"use strict";
function popupBounds(map,limit) {
 const size=map.getSize();
 return {maxWidth:Math.min(limit,Math.max(145,size.x-72)),maxHeight:Math.max(128,Math.min(320,size.y-105)),autoPanPadding:[10,12]};
}
function addMapLayers(map) {
  installMapFullscreen(map);
  const minus = map
    .getContainer()
    .querySelector(".leaflet-control-zoom-out span");
  if (minus) minus.textContent = "-";
  const street = L.tileLayer("map-tile.php?style=light&z={z}&x={x}&y={y}", {
    subdomains: "abcd",
    maxZoom: 20,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  });
  const dark = L.tileLayer("map-tile.php?style=dark&z={z}&x={x}&y={y}", {
    subdomains: "abcd",
    maxZoom: 20,
    attribution: "&copy; OpenStreetMap &copy; CARTO",
  });
  const satellite = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 19,
      attribution:
        "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
    },
  );
  const labels = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, attribution: "Labels &copy; Esri" },
  );
  const googleRoad = L.tileLayer(
    "https://mt1.google.com/vt/lyrs=r&x={x}&y={y}&z={z}",
    { maxZoom: 20, attribution: "&copy; Google Maps" },
  );
  const googleHybrid = L.tileLayer(
    "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
    { maxZoom: 20, attribution: "&copy; Google Maps" },
  );
  const imagery = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 19,
      attribution:
        "Tiles &copy; Esri, Maxar, Earthstar Geographics, GIS User Community",
    },
  );
  const roads = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, attribution: "&copy; Esri" },
  );
  const hybrid = L.layerGroup([imagery, roads, labels]);
  const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
  googleRoad.addTo(map);
  map.tripLayerControl = L.control
    .layers(
      {
        "Google Road": googleRoad,
        "Google Satellite Ibrido": googleHybrid,
        "ArcGIS Ibrido": hybrid,
        "ArcGIS Satellite": satellite,
        ...(!window.cartoEnabled || state.demo ? {} : { "CARTO Chiara": street, "CARTO Scura": dark }),
        "OpenStreetMap Standard": osm,
      },
      {},
      { collapsed: true },
    )
    .addTo(map);
  // Touch browsers can synthesize a mouse exit immediately after tapping Layers.
  // Keep Leaflet's native tap-on-map dismissal and desktop hover behavior.
  if (matchMedia("(hover: none) and (pointer: coarse)").matches) {
    const control = map.tripLayerControl;
    L.DomEvent.off(control.getContainer(), "mouseenter");
    L.DomEvent.off(control.getContainer(), "mouseleave", control.collapse, control);
  }
  const layersButton=map.tripLayerControl.getContainer().querySelector(".leaflet-control-layers-toggle");
  layersButton.title=layersButton.ariaLabel="Livelli della mappa";
  for (const layer of [googleRoad, googleHybrid, street, dark, osm]) {
    let errors = 0;
    layer.on("tileerror", () => {
      if (++errors >= 3 && map.hasLayer(layer)) {
        map.removeLayer(layer);
        satellite.addTo(map);
        toast(
          "Il layer selezionato non risponde: attivata la vista satellitare.",
        );
      }
    });
    layer.on("tileload", () => {
      errors = 0;
    });
  }
  return map;
}
function installMapFullscreen(map) {
  const control = L.control({ position: "topleft" });
  let expanded = false,
    previousFocus = null;
  control.onAdd = () => {
    const wrap = L.DomUtil.create("div", "leaflet-bar fullscreen-control"),
      button = document.createElement("button");
    button.type = "button";
    button.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>';
    button.title = "Mappa a schermo intero";
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", "false");
    wrap.append(button);
    L.DomEvent.disableClickPropagation(wrap);
    L.DomEvent.disableScrollPropagation(wrap);
    const set = (value) => {
      expanded = value;
      const el = map.getContainer();
      el.classList.toggle("map-fullscreen", value);
      document.body.classList.toggle("map-expanded", value);
      button.setAttribute("aria-pressed", String(value));
      button.title = value ? "Riduci mappa (Esc)" : "Mappa a schermo intero";
      button.setAttribute("aria-label", button.title);
      button.innerHTML = value
        ? "×"
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>';
      map.invalidateSize();
      if (!value) previousFocus?.focus();
    };
    button.onclick = () => {
      if (!expanded) previousFocus = document.activeElement;
      set(!expanded);
    };
    const key = (ev) => {
      if (!expanded) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        set(false);
      }
      if (ev.key === "Tab") {
        const items = [
            ...map
              .getContainer()
              .querySelectorAll('button,a[href],[tabindex="0"]'),
          ].filter((x) => x.getClientRects().length),
          first = items[0],
          last = items.at(-1);
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last?.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", key, true);
    const reset = () => {
      if (expanded) set(false);
    };
    window.addEventListener("hashchange", reset);
    map.on("unload", () => {
      reset();
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("hashchange", reset);
    });
    return wrap;
  };
  control.addTo(map);
}
function installLocationPicker(box, kind, e) {
  const section = document.createElement("section");
  section.className = "location-picker";
  section.innerHTML =
    '<h3>Scegli il punto sulla mappa</h3><p>Ingrandisci la mappa e tocca il punto esatto. Puoi spostare il segnaposto trascinandolo: le coordinate si compilano da sole.</p><div class="picker-targets" role="group" aria-label="Punto da selezionare"><button type="button" data-point="">Luogo</button><button type="button" data-point="from_">Partenza</button><button type="button" data-point="to_">Arrivo</button></div><div class="picker-map" aria-label="Seleziona la posizione sulla mappa"></div><div class="picker-bottom"><span class="picker-status" role="status">Nessuna posizione selezionata</span><button type="button" class="text-link picker-clear">Rimuovi posizione</button></div>';
  box.querySelector("summary").after(section);
  let map = null,
    marker = null,
    prefix = "",
    observer = null;
  const field = (k) => box.querySelector(`[name="${prefix + k}"]`);
  const read = () => {
    const a = field("lat")?.value.trim(),
      b = field("lng")?.value.trim();
    return a !== "" &&
      b !== "" &&
      a != null &&
      b != null &&
      Number.isFinite(Number(a)) &&
      Number.isFinite(Number(b)) &&
      Math.abs(Number(a)) <= 90 &&
      Math.abs(Number(b)) <= 180
      ? [Number(a), Number(b)]
      : null;
  };
  const label = () =>
    prefix === "from_" ? "Partenza" : prefix === "to_" ? "Arrivo" : "Luogo";
  const paint = (p, pan = false) => {
    if (marker) {
      map.removeLayer(marker);
      marker = null;
    }
    if (p) {
      marker = L.marker(p, {
        draggable: true,
        icon: L.divIcon({
          className: "map-dot",
          html: "●",
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        }),
      }).addTo(map);
      marker.on("dragend", () => {
        const ll = marker.getLatLng();
        save(ll.lat, ll.lng);
      });
      if (pan) map.setView(p, Math.max(map.getZoom(), 14));
      section.querySelector(".picker-status").textContent =
        `${label()}: ${p[0].toFixed(5)}, ${p[1].toFixed(5)}`;
    } else
      section.querySelector(".picker-status").textContent =
        `${label()}: tocca un punto sulla mappa`;
  };
  const save = (lat, lng) => {
    lng = ((((lng + 180) % 360) + 360) % 360) - 180;
    field("lat").value = lat.toFixed(7);
    field("lng").value = lng.toFixed(7);
    paint([lat, lng]);
  };
  const start = () => {
    if (!box.open || section.hidden) return;
    if (!window.L) {
      section.querySelector(".picker-status").textContent =
        "Mappa non disponibile: puoi inserire le coordinate manualmente.";
      return;
    }
    if (!map) {
      map = addMapLayers(
        L.map(section.querySelector(".picker-map")).setView([41.9, 12.5], 5),
      );
      map.on("click", (ev) => save(ev.latlng.lat, ev.latlng.lng));
      observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(section.querySelector(".picker-map"));
      modal.addEventListener(
        "close",
        () => {
          observer?.disconnect();
          map?.remove();
          map = null;
        },
        { once: true },
      );
      const current = read();
      if (!current && state.trip) {
        const candidates = state.trip.entries
          .map(metadata)
          .map((m) => [Number(m.lat), Number(m.lng)])
          .filter((p) => p.every(Number.isFinite) && p.some(Boolean));
        if (candidates.length) map.setView(candidates[0], 12);
      }
    }
    map.invalidateSize();
    paint(read(), true);
  };
  const update = () => {
    const transport = kind.value === "transport";
    section.hidden = !["place", "stay", "transport"].includes(kind.value);
    if (!transport) prefix = "";
    else if (!prefix) prefix = "from_";
    section.querySelectorAll("[data-point]").forEach((b) => {
      b.hidden = transport ? !b.dataset.point : !!b.dataset.point;
      b.classList.toggle("active", b.dataset.point === prefix);
      b.setAttribute("aria-pressed", String(b.dataset.point === prefix));
    });
    start();
  };
  section.querySelectorAll("[data-point]").forEach(
    (b) =>
      (b.onclick = () => {
        prefix = b.dataset.point;
        update();
      }),
  );
  section.querySelector(".picker-clear").onclick = () => {
    field("lat").value = "";
    field("lng").value = "";
    if (map) paint(null);
  };
  box.querySelectorAll('[name$="lat"],[name$="lng"]').forEach((input) =>
    input.addEventListener("change", () => {
      if (map) paint(read(), true);
    }),
  );
  box.addEventListener("toggle", start);
  kind.addEventListener("change", update);
  update();
}

// Keep exact-place visits together; cluster nearby distinct places at the current zoom.
function installTripClusters(map) {
  const available = typeof L.markerClusterGroup === "function";
  const clustered = available
    ? L.markerClusterGroup({
        maxClusterRadius: 48,
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        spiderfyDistanceMultiplier: 1.5,
        animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        spiderLegPolylineOptions: {
          weight: 2,
          color: "#387d86",
          opacity: 0.65,
        },
        iconCreateFunction: (cluster) => {
          const n = cluster.getChildCount();
          return L.divIcon({
            className: "trip-cluster" + (n >= 10 ? " trip-cluster-large" : ""),
            html: `<span aria-label="${n} luoghi vicini">${n}</span>`,
            iconSize: [46, 46],
            iconAnchor: [23, 23],
          });
        },
      })
    : null;
  const plain = L.layerGroup(),
    markers = [];
  let enabled = available;
  (enabled ? clustered : plain).addTo(map);
  const section = L.DomUtil.create("div", "cluster-option");
  section.innerHTML =
    '<div class="cluster-option-heading"><span>Raggruppamento</span><button type="button" role="switch" aria-label="Raggruppa i marker vicini" aria-checked="true" class="cluster-switch"><span class="cluster-switch-knob"></span><span class="cluster-switch-text">ON</span></button></div><p>Unisci i punti vicini. Ingrandisci o tocca un gruppo per esplorarlo.</p>';
  const toggle = section.querySelector("button");
  const sync = () => {
    toggle.setAttribute("aria-checked", String(enabled));
    toggle.querySelector(".cluster-switch-text").textContent = enabled
      ? "ON"
      : "OFF";
  };
  toggle.disabled = !available;
  if (!available)
    section.querySelector("p").textContent =
      "Raggruppamento non disponibile: tutti i punti restano visibili.";
  sync();
  L.DomEvent.disableClickPropagation(section);
  L.DomEvent.disableScrollPropagation(section);
  map.tripLayerControl
    .getContainer()
    .querySelector(".leaflet-control-layers-list")
    .append(section);
  toggle.onclick = () => {
    map.closePopup();
    if (enabled) {
      map.removeLayer(clustered);
      clustered.clearLayers();
      markers.forEach((marker) => plain.addLayer(marker));
      plain.addTo(map);
    } else {
      map.removeLayer(plain);
      plain.clearLayers();
      clustered.addLayers(markers);
      clustered.addTo(map);
    }
    enabled = !enabled;
    sync();
    map.tripLayerControl.expand();
    toggle.focus();
  };
  return {
    add(marker) {
      markers.push(marker);
      (enabled ? clustered : plain).addLayer(marker);
    },
    open(marker) {
      if (enabled) clustered.zoomToShowLayer(marker, () => marker.openPopup());
      else {
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 15));
        marker.openPopup();
      }
    },
  };
}

function routeGeometry(from, to, curved) {
  const end = [...to];
  while (end[1] - from[1] > 180) end[1] -= 360;
  while (end[1] - from[1] < -180) end[1] += 360;
  const a = L.CRS.EPSG3857.latLngToPoint(L.latLng(from), 6),
    b = L.CRS.EPSG3857.latLngToPoint(L.latLng(end), 6);
  const dx = b.x - a.x,
    dy = b.y - a.y,
    bend = curved ? 0.18 : 0.055;
  const c = { x: (a.x + b.x) / 2 - dy * bend, y: (a.y + b.y) / 2 + dx * bend };
  const points = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32,
      u = 1 - t;
    return L.CRS.EPSG3857.pointToLatLng(
      L.point(
        u * u * a.x + 2 * u * t * c.x + t * t * b.x,
        u * u * a.y + 2 * u * t * c.y + t * t * b.y,
      ),
      6,
    );
  });
  return { points, center: points[16] };
}
function renderTransportRoutes(map, legs) {
  const list = document.getElementById("map-routes");
  if (!list) return;
  const palette = ["#6f51ab", "#247c88", "#c86d3c", "#396eb0"];
  legs.forEach((leg, i) => {
    const { e, m, label } = leg[0],
      flight = m.segment_type === "flight",
      color = palette[i % palette.length],
      geometry = routeGeometry(leg[0].g.p, leg[1].g.p, flight);
    const routeName = [
      displayValue("segment_type", m.segment_type || "Spostamento"),
      serviceName(m),
      label,
    ]
      .filter(Boolean)
      .join(" · ");
    const popup = document.createElement("div");
    popup.className = "route-popup";
    popup.innerHTML = `<div class="eyebrow">${escape(label || "Il tuo spostamento")}</div><strong>${escape(e.title || routeName)}</strong>${structuredDetails(e)}<p class="route-disclaimer">Collegamento schematico, non una rotta reale.</p>`;
    const route = L.polyline(geometry.points, {
      color,
      weight: 4,
      opacity: 0.85,
      dashArray: flight ? null : "8 7",
    }).addTo(map);
    const hit = L.polyline(geometry.points, {
      color,
      weight: 20,
      opacity: 0,
    }).addTo(map);
    hit.bindPopup(popup, popupBounds(map,390));
    hit.on("mouseover", () => route.setStyle({ weight: 6, opacity: 1 }));
    hit.on("mouseout", () => route.setStyle({ weight: 4, opacity: 0.85 }));
    const marker = L.marker(geometry.center, {
      title: routeName,
      alt: routeName,
      zIndexOffset: 600,
      icon: L.divIcon({
        className: "route-symbol route-color-" + (i % 4),
        html: icon(
          flight ? "plane" : m.segment_type === "stay" ? "bed" : "arrow",
        ),
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      }),
    }).addTo(map);
    const open = () => {
      map.fitBounds(L.latLngBounds(geometry.points), {
        padding: [55, 55],
        maxZoom: 14,
      });
      hit.openPopup(geometry.center);
    };
    marker.on("click", () => hit.openPopup(geometry.center));
    const button = document.createElement("button");
    button.type = "button";
    button.className = "route-chip route-color-" + (i % 4);
    button.innerHTML = `${icon(flight ? "plane" : "arrow")}<span><strong>${escape(shortPlace(m.from_name) || "Partenza")} → ${escape(shortPlace(m.to_name) || "Arrivo")}</strong><small>${escape(routeName)}</small></span>`;
    button.onclick = open;
    list.append(button);
  });
}
