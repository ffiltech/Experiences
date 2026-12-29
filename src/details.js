"use strict";
function metadata(e) {
  return typeof e.metadata === "string"
    ? JSON.parse(e.metadata)
    : e.metadata || {};
}
const noteTypes = {
  generic: "Nota",
  food: "Cibo & Drink",
  transport: "Trasporto",
  booking: "Prenotazione",
  tip: "Consiglio",
  warning: "Avvertenza",
};
function displayValue(k, v) {
  if (
    ["departure", "arrival", "actual_departure", "actual_arrival"].includes(k)
  ) {
    const d = new Date(v);
    if (!isNaN(d))
      return new Intl.DateTimeFormat("it-IT", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Rome",
      }).format(d);
  }
  return (
    {
      flight: "Volo",
      train: "Treno",
      bus: "Autobus",
      car: "Auto",
      ferry: "Traghetto",
      other: "Altro",
    }[v] || v
  );
}
function joinedAddress(m) {
  return [
    m.address,
    m.city &&
    !String(m.address || "")
      .toLocaleLowerCase()
      .includes(m.city.toLocaleLowerCase())
      ? m.city
      : "",
  ]
    .filter(Boolean)
    .join(", ");
}
function serviceParts(m) {
  if (m.service) {
    const parts = m.service.split(" · ");
    return { carrier: parts.shift(), id: parts.join(" · ") };
  }
  return { carrier: m.carrier || "", id: m.service_id ?? m.booking ?? "" };
}
function serviceName(m) {
  const p = serviceParts(m);
  return [p.carrier, p.id].filter(Boolean).join(" · ");
}
function effectiveTime(m, key) {
  const actual = m["actual_" + key],
    offset = m[key === "departure" ? "delay_minutes" : "delay_arrival_minutes"];
  if (!actual) return "";
  if (
    (offset == null || offset === "") &&
    m[key] &&
    new Date(actual).getTime() === new Date(m[key]).getTime()
  )
    return "";
  return actual;
}
function shortPlace(name) {
  return String(name || "").split(",")[0];
}
function mapLink(name, lat, lng, compact = false) {
  return `<a title="${escape(name)}" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lat !== "" && lat != null && lng !== "" && lng != null ? lat + "," + lng : name)}">${escape(compact ? shortPlace(name) : name)} ${icon("pin")}</a>`;
}
function structuredDetails(e) {
  const m = { ...metadata(e) };
  if (e.kind === "note") return "";
  if (e.kind === "transport") {
    m.actual_departure = effectiveTime(m, "departure");
    m.actual_arrival = effectiveTime(m, "arrival");
  }
  if (e.kind === "transport") {
    const endpoint = (side, label, planned, actual) =>
      `<div><small>${label}</small><strong>${mapLink(m[side + "_name"] || label, m[side + "_lat"], m[side + "_lng"], true)}</strong>${m[actual] ? `<time>${escape(displayValue(actual, m[actual]))}</time><small>${side === "to" ? "Effettivo" : "Effettiva"}${m[planned] ? " · prevista " + escape(displayValue(planned, m[planned])) : ""}</small>` : m[planned] ? `<time>${escape(displayValue(planned, m[planned]))}</time><small>Programmata</small>` : ""}</div>`;
    return `<div class="transport-service">${icon(m.segment_type === "flight" ? "plane" : "compass")}${escape(displayValue("segment_type", m.segment_type || "Spostamento"))}${serviceName(m) ? " · " + escape(serviceName(m)) : ""}</div><div class="transport-route">${endpoint("from", "Partenza", "departure", "actual_departure")}<span class="route-arrow">${icon("arrow")}</span>${endpoint("to", "Arrivo", "arrival", "actual_arrival")}</div>`;
  }
  const facts = {
    category: "Categoria",
    country: "Paese",
    departure: "Check-in / inizio",
    arrival: "Check-out / fine",
    booking: "Prenotazione",
  };
  return `${joinedAddress(m) ? `<p class="place-address">${mapLink(joinedAddress(m), m.lat, m.lng)}</p>` : m.lat ? `<p>${mapLink("Apri posizione", m.lat, m.lng)}</p>` : ""}<dl class="entry-facts">${Object.entries(
    facts,
  )
    .filter(([k]) => m[k])
    .map(
      ([k, n]) =>
        `<div><dt>${n}</dt><dd>${escape(displayValue(k, m[k]))}</dd></div>`,
    )
    .join("")}</dl>`;
}
function renderTimeline(t) {
  let prev = null;
  return t.entries
    .map((original) => {
      const e =
        phase(t) === "past" ? { ...original, status: "completed" } : original;
      const m = metadata(e),
        note = e.kind === "note";
      let header = "";
      if (!note && prev !== (e.day || "")) {
        prev = e.day || "";
        header = `<h3 class="timeline-day">${e.day ? fmt(e.day, { weekday: "long", day: "numeric", month: "long" }) : "Data da decidere"}</h3>`;
      }
      return `${header}<article class="timeline-item kind-${e.kind} ${note ? "note-" + (Object.hasOwn(noteTypes, m.note_type) ? m.note_type : "generic") : ""}"><div class="timeline-icon">${icon(kindIcons[e.kind])}</div><div class="entry">${!note ? `<div class="entry-top"><small>${e.kind !== "transport" && e.time ? escape(e.time) + " · " : ""}${kindNames[e.kind]}</small><span class="badge ${e.status === "confirmed" || e.status === "completed" ? "green" : "muted"}">${statuses[e.status]}</span></div>` : ""}${note ? `<h3>${escape(noteTypes[m.note_type] || e.title || "Nota")}</h3>` : e.kind !== "transport" || !m.from_name || !m.to_name ? `<h3>${escape(e.title)}</h3>` : ""}${structuredDetails(e)}${e.detail ? `<p class="entry-description">${escape(e.detail)}</p>` : ""}${t.is_owner ? `<div class="entry-actions">${!note ? `<button data-action="note-after" data-id="${e.id}">+ Nota dopo questa tappa</button>` : ""}<button data-action="edit-entry" data-id="${e.id}">Modifica</button><button data-action="delete-entry" data-id="${e.id}">Elimina</button></div>` : ""}</div></article>`;
    })
    .join("");
}
function detail(t) {
  t = { ...t, entries: orderedEntries(t.entries) };
  return originalDetail(t)
    .replace(
      '<aside class="detail-side">',
      () => '<aside class="detail-side">' + companionsPanel(t),
    )
    .replace(
      '<div class="detail-grid">',
      `<div class="jump"><button data-scroll="itinerary">Vai alle tappe ${icon("arrow")}</button></div><section class="map-panel"><div class="eyebrow">Il viaggio, a colpo d’occhio</div><h2>La tua mappa.</h2><p>Luoghi da ricordare, tratte da esplorare. Tocca una linea o il simbolo del mezzo per aprire lo spostamento. I collegamenti sono schematici: non rappresentano percorsi stradali o rotte reali.</p><div id="map-routes" class="map-routes" aria-label="Spostamenti sulla mappa"></div><div id="trip-map" class="trip-map" aria-label="Mappa interattiva del viaggio"></div><details class="map-places"><summary>Luoghi sulla mappa <span id="map-place-count"></span><span class="map-places-hint">Apri elenco</span></summary><div id="map-list" class="map-list"></div></details><p id="map-note"></p></section><div class="detail-grid">`,
    );
}
function validPoint(lat, lng) {
  return lat !== "" &&
    lng !== "" &&
    lat != null &&
    lng != null &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng)) &&
    Math.abs(Number(lat)) <= 90 &&
    Math.abs(Number(lng)) <= 180
    ? [Number(lat), Number(lng)]
    : null;
}
function groupMapPoints(entries) {
  const groups = [],
    legs = [];
  let missing = 0;
  const group = (p, id, name) => {
    let g = groups.find(
      (g) =>
        (id && g.ids.includes(id)) ||
        (Math.abs(g.p[0] - p[0]) < 0.0001 && Math.abs(g.p[1] - p[1]) < 0.0001),
    );
    if (!g) {
      g = { p, ids: [], name, visits: [] };
      groups.push(g);
    }
    if (id && !g.ids.includes(id)) g.ids.push(id);
    return g;
  };
  for (const e of entries) {
    if (e.kind === "note") continue;
    const m = metadata(e),
      transport = e.kind === "transport";
    const points = transport
      ? ["from", "to"].map((side) => ({
          side,
          p: validPoint(m[side + "_lat"], m[side + "_lng"]),
          id: m[side + "_place_id"],
          name: m[side + "_name"] || e.title,
        }))
      : [
          {
            side: "place",
            p: validPoint(m.lat, m.lng),
            id: m.place_id,
            name: e.title,
          },
        ];
    if (points.some((v) => !v.p)) missing++;
    const visits = points
      .filter((v) => v.p)
      .map((v) => {
        const g = group(v.p, v.id, v.name);
        const visit = { e, m, side: v.side, g, label: "" };
        g.visits.push(visit);
        return visit;
      });
    if (transport && visits.length === 2) legs.push(visits);
  }
  const paired = new Set();
  legs.forEach((leg, i) => {
    if (paired.has(i)) return;
    const j = legs.findIndex(
      (other, k) =>
        k > i &&
        !paired.has(k) &&
        other[0].g === leg[1].g &&
        other[1].g === leg[0].g,
    );
    if (j >= 0) {
      leg.forEach((v) => (v.label = "ANDATA"));
      legs[j].forEach((v) => (v.label = "RITORNO"));
      paired.add(i);
      paired.add(j);
    }
  });
  return { groups, legs, missing };
}
function renderMapPopup(g) {
  const sections = new Map();
  for (const v of g.visits) {
    const label = v.label || "VISITE";
    if (!sections.has(label)) sections.set(label, []);
    sections.get(label).push(v);
  }
  return (
    `<strong>${escape(shortPlace(g.name))}</strong>` +
    [...sections]
      .map(
        ([label, visits]) =>
          `<section><b>${label}</b>${visits
            .map((v) => {
              const at =
                v.side === "from"
                  ? "departure"
                  : v.side === "to"
                    ? "arrival"
                    : "departure";
              return `<div class="popup-pass"><small>${v.side === "from" ? "Partenza verso " + escape(shortPlace(v.m.to_name)) : v.side === "to" ? "Arrivo da " + escape(shortPlace(v.m.from_name)) : escape(v.e.title)}</small><time>${escape(displayValue("departure", effectiveTime(v.m, at) || v.m[at] || [v.e.day, v.e.time].filter(Boolean).join("T")))}</time></div>`;
            })
            .join("")}</section>`,
      )
      .join("")
  );
}
function initTripMap(t) {
  const target = document.getElementById("trip-map");
  if (!target) return;
  if (!window.L) {
    target.textContent =
      "Mappa non disponibile. Puoi aprire gli indirizzi dalle tappe.";
    return;
  }
  const map = addMapLayers(L.map(target).setView([41.9, 12.5], 5)),
    { groups, legs, missing } = groupMapPoints(orderedEntries(t.entries));
  window.currentMap = map;
  const clusters = installTripClusters(map);
  renderTransportRoutes(map, legs);
  document.getElementById("map-place-count").textContent = String(
    groups.length,
  );
  groups.forEach((g, i) => {
    const marker = L.marker(g.p, {
      icon: L.divIcon({
        className: "map-dot",
        html: String(i + 1),
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      }),
      title: g.name,
      alt: g.name,
    });
    clusters.add(marker);
    const content = document.createElement("div");
    content.className = "visit-popup";
    content.innerHTML = renderMapPopup(g);
    marker.bindPopup(content, popupBounds(map,340));
    const button = document.createElement("button");
    button.textContent = `${i + 1}. ${g.name}${g.visits.length > 1 ? " · " + g.visits.length + " passaggi" : ""}`;
    button.onclick = () => clusters.open(marker);
    document.getElementById("map-list").append(button);
  });
  if (groups.length)
    map.fitBounds(
      groups.map((g) => g.p),
      { padding: [35, 35], maxZoom: 15 },
    );
  document.getElementById("map-note").textContent = missing === 1
    ? "Una tappa ha una posizione mancante o incompleta. Cercala con Google o scegli un punto sulla mappa."
    : missing
    ? `${missing} tappe con posizione mancante o incompleta: cercale con Google o scegli i punti sulla mappa.`
    : groups.length
      ? "Tutti i punti geolocalizzati sono sulla mappa."
      : "Aggiungi un luogo per vederlo sulla mappa.";
}
function entryForm(e = {}) {
  if (phase(state.trip) === "past") e = { ...e, status: "completed" };
  originalEntryForm(e);
  const m = metadata(e),
    form = modal.querySelector("form"),
    kind = form.elements.kind;
  const datetime = (v) => {
    if (!v) return "";
    const d = new Date(v);
    return isNaN(d)
      ? ""
      : new Intl.DateTimeFormat("sv-SE", {
          timeZone: "Europe/Rome",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
          .format(d)
          .replace(" ", "T");
  };
  const f = (k, label, type = "text", v = m[k]) =>
    field(
      k,
      label,
      type === "datetime-local" ? datetime(v) : (v ?? ""),
      type,
      false,
    );
  const box = document.createElement("details");
  box.className = "extra-fields";
  box.innerHTML = `<summary>Dettagli facoltativi</summary><p>Aggiungi solo ciò che serve al tuo viaggio.</p><div data-extra="place"><h3>Il posto giusto</h3>${f("address", "Indirizzo e città", "text", joinedAddress(m))}${f("country", "Paese / nazione")}${f("category", "Categoria (hotel, museo, ristorante…)")}<input type="hidden" name="city" value=""><input type="hidden" name="place_id" value="${escape(m.place_id)}"></div><div data-extra="transport"><h3>Da un posto all’altro</h3><div class="form-row">${f("from_name", "Partenza · cerca con Google")}${f("to_name", "Arrivo · cerca con Google")}</div><div class="form-row"><div class="field"><label for="segment-type">Mezzo</label><select name="segment_type" id="segment-type"><option value="">Da definire</option>${Object.entries(
    {
      flight: "Aereo",
      train: "Treno",
      bus: "Autobus",
      car: "Auto",
      ferry: "Traghetto",
      other: "Altro",
    },
  )
    .map(
      ([k, n]) =>
        `<option value="${k}" ${m.segment_type === k ? "selected" : ""}>${n}</option>`,
    )
    .join(
      "",
    )}</select></div></div><div class="form-row">${f("carrier", "Compagnia (facoltativa)", "text", serviceParts(m).carrier)}${f("service_id", "Numero identificativo treno / volo (facoltativo)", "text", serviceParts(m).id)}</div><input type="hidden" name="from_place_id" value="${escape(m.from_place_id)}"><input type="hidden" name="to_place_id" value="${escape(m.to_place_id)}"></div><div data-extra="place">${f("booking", "Riferimento prenotazione (facoltativo)")}</div><div class="form-row">${f("departure", "Partenza programmata / check-in", "datetime-local")}${f("arrival", "Arrivo programmato / check-out", "datetime-local")}</div><div data-extra="transport"><div class="form-row">${f("delay_minutes", "Scostamento partenza (min)", "number")}${f("delay_arrival_minutes", "Scostamento arrivo (min)", "number")}</div><p>Positivo = ritardo, negativo = anticipo. Lascia vuoto finché non conosci l’orario effettivo. Inserisci 0 solo per confermare la puntualità. Gli orari effettivi appariranno nella timeline quando indicati.</p><output class="time-preview" aria-live="polite"></output></div><details class="manual-coordinates"><summary>Coordinate · compilate dalla ricerca o dalla mappa</summary><div data-extra="place"><div class="form-row">${f("lat", "Latitudine")}${f("lng", "Longitudine")}</div></div><div data-extra="transport"><div class="form-row">${f("from_lat", "Latitudine partenza")}${f("from_lng", "Longitudine partenza")}</div><div class="form-row">${f("to_lat", "Latitudine arrivo")}${f("to_lng", "Longitudine arrivo")}</div></div></details>`;
  form.querySelector(".form-error").before(box);
  const note = document.createElement("div");
  note.className = "field note-type";
  note.innerHTML = `<label for="note-type">Tipo di nota</label><select id="note-type" name="note_type">${Object.entries(
    noteTypes,
  )
    .map(
      ([k, n]) =>
        `<option value="${k}" ${m.note_type === k ? "selected" : ""}>${n}</option>`,
    )
    .join("")}</select>`;
  form.elements.title.closest(".field").before(note);
  const update = () => {
    const isNote = kind.value === "note";
    box.hidden = isNote;
    note.hidden = !isNote;
    note.querySelector("select").disabled = !isNote;
    box.querySelectorAll("[data-extra]").forEach((el) => {
      el.hidden =
        el.dataset.extra === "transport"
          ? kind.value !== "transport"
          : !["place", "stay"].includes(kind.value);
      el.querySelectorAll("input,select").forEach(
        (f) => (f.disabled = el.hidden || isNote),
      );
    });
    box
      .querySelectorAll(":scope > .form-row input")
      .forEach((f) => (f.disabled = isNote));
    for (const name of ["title", "day", "time", "status"]) {
      const f = form.elements[name];
      f.closest(".field").hidden = isNote;
      if (name === "title") {
        f.required = !isNote;
        if (isNote) f.value = noteTypes[note.querySelector("select").value];
      } else if (name !== "status") f.disabled = isNote;
    }
    form.querySelector("label[for=detail]").textContent = isNote
      ? "Descrizione"
      : "Dettagli e appunti";
    form.elements.detail.placeholder = isNote
      ? "Scrivi la tua nota…"
      : "Informazioni utili, indicazioni, idee…";
  };
  note.querySelector("select").onchange = update;
  kind.addEventListener("change", update);
  update();
  installLocationPicker(box, kind, e);
  installNotePosition(e);
  installGoogleAutocomplete(form, kind);
  form.addEventListener("input", () => {
    const text = ["departure", "arrival"]
      .map((key, i) => {
        const v = form.elements[key].value;
        const offset =
          form.elements[i ? "delay_arrival_minutes" : "delay_minutes"].value;
        if (!v || offset === "") return "";
        const d = new Date(v);
        d.setMinutes(
          d.getMinutes() +
            Number(
              form.elements[i ? "delay_arrival_minutes" : "delay_minutes"]
                .value || 0,
            ),
        );
        if (isNaN(d)) return "";
        return `${i ? "Arrivo effettivo" : "Partenza effettiva"}: ${displayValue(key, d.toISOString())}`;
      })
      .filter(Boolean)
      .join(" · ");
    form.querySelector(".time-preview").textContent = text;
  });
}
