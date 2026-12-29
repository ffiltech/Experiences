function auth(kind = "login", invite = null, step = 1) {
  const reset=kind==="recover";
  const isInvite = kind === "invite",
    isAccess = kind === "access";
  return `<main id="main" class="auth-page"><div class="auth-visual"><img width="1200" height="700" src="${photo(photos.island)}" alt=""><div class="auth-visual-content"><div class="eyebrow">Santorini · Grecia</div><h2>La prossima<br><em>partenza.</em></h2><p></p></div></div><div class="auth-main"><div class="auth-links">${languageButton()}<a class="text-link" href="#">Torna alla home ${icon("arrow")}</a></div><div class="auth-form">${brand()}<div class="eyebrow">${reset ? "Recupero account" : isInvite ? "Il tuo posto è qui" : "Accesso privato"}</div><h1>${reset ? ["","Password dimenticata?","Controlla la posta.","Password inviata."][step] : isInvite ? "Benvenuto a bordo." : isAccess ? "Hai un invito?" : "Bentornato."}</h1><p>${reset ? ["","Inserisci l’email del tuo account per ricevere un codice di verifica.","Se l’indirizzo è associato a un account attivo, riceverai un codice di sei cifre. Inseriscilo in questo browser entro 10 minuti.","Accedi qui entro 30 minuti con la password ricevuta via email. Dopo il primo accesso sarà valida finché non la cambierai dal Profilo."][step] : isInvite ? "Crea il tuo account e comincia a dare forma al prossimo viaggio." : isAccess ? "Le cose belle arrivano dalle persone giuste. Apri il link che ti ha condiviso un membro, oppure incollalo qui." : "Le tue idee, i tuoi luoghi, i tuoi prossimi ricordi. Sono tutti qui."}</p>
 ${
   reset ? recoveryFields(step) : isAccess
     ? `<form data-form="access"><div class="field"><label for="invite-link">Il tuo link di invito</label><input id="invite-link" name="link" required placeholder="https://…/#invite/…" autocomplete="off"></div><div class="form-error" role="alert"></div><button class="btn full">Apri il mio invito ${icon("arrow")}</button></form><div class="access-note"><strong>Non hai ancora un invito?</strong><p>Chiedilo a una persona già iscritta. Nel frattempo, dai un’occhiata a come sarà il tuo spazio.</p><a href="#demo" class="text-link">Esplora la demo ${icon("arrow")}</a></div>`
     : `<form data-form="${isInvite ? "register" : "login"}">${isInvite ? `<div class="notice">${invite.email ? `Invito riservato a <strong>${escape(invite.email)}</strong>` : "Un invito personale ti aspetta."}</div>${!invite.email ? field("email", "La tua email", "", "email") + `<button type="button" class="btn outline" data-action="send-code">Invia codice via email</button><p role="status" class="code-status">Richiedi il codice e inseriscilo qui entro 10 minuti.</p><div class="field"><label for="verification-code">Codice di verifica</label><input id="verification-code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></div>` : ""}<div class="field"><label for="name">Come ti chiami?</label><input id="name" name="name" autocomplete="name" required maxlength="80" placeholder="Il tuo nome"></div>` : `<div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required placeholder="La tua email"></div>`}<div class="field"><label for="password">${isInvite ? "Scegli una password" : "Password"}</label><input id="password" name="password" type="password" autocomplete="${isInvite ? "new-password" : "current-password"}" required ${isInvite ? 'minlength="12"' : ""} maxlength="200" placeholder="${isInvite ? "Almeno 12 caratteri" : "La tua password"}"></div>${isInvite ? `<div class="field"><label><input type="checkbox" name="privacy" required class="privacy-check"> Ho letto l’informativa sul trattamento dei dati.</label><button type="button" class="text-link" data-action="privacy">Leggi l’informativa</button></div>` : ""}<div class="form-error" role="alert"></div><button class="btn full">${isInvite ? "Comincia il viaggio" : "Entra nel tuo spazio"} ${icon("arrow")}</button></form>${!isInvite ? `<p class="form-hint">Hai un invito? <a href="#access"><strong>Il tuo viaggio comincia qui.</strong></a></p><a class="text-link reset-link" href="#recover">Password dimenticata?</a>` : ""}`
 }</div><div class="auth-bottom">Uno spazio privato. Tutto il mondo dentro.</div></div></main>`;
}
function heading(kicker, title, subtitle, action = "") {
  return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}</div>${action}</div>`;
}
const newTripButton = () =>
  `<button class="btn" data-action="new-trip">${icon("plus")}Nuovo viaggio</button>`;
function isPinned(t) {
  return state.demo ? demoPins.includes(String(t.id)) : !!t.pinned_at;
}
let demoPins = [];
try {
  demoPins = JSON.parse(sessionStorage.getItem("newexp-demo-pins") || "[]");
  if (!Array.isArray(demoPins)) demoPins = [];
} catch {}
function pinButton(t, compact = false) {
  const pinned = isPinned(t);
  return `<button type="button" class="${compact ? "trip-pin" : "btn outline small favorite-button"} ${pinned ? "is-pinned" : ""}" data-action="pin-trip" data-id="${escape(t.id)}" aria-pressed="${pinned}" aria-label="${pinned ? "Rimuovi dai viaggi del cuore" : "Fissa in Panoramica"}: ${escape(t.title)}" title="${pinned ? "Rimuovi dalla Panoramica" : "Fissa in Panoramica"}">${icon("heart")}${compact ? "" : pinned ? "Fissato" : "Fissa in Panoramica"}</button>`;
}
function tripCard(t) {
  return `<article class="trip-card">${pinButton(t, true)}<a class="trip-card-link" href="${href("trip/" + t.id)}"><div class="trip-image"><img width="1200" height="700" src="${coverUrl(t.cover, t.cover_url)}" alt="${escape(t.destination)}" loading="lazy">${tripBadge(t)}</div><div class="trip-info"><small>${escape(t.destination)} · ${escape(t.country)}</small><h3>${escape(t.title)}</h3><div class="trip-meta">${icon("calendar")}${dateRange(t)}</div><div class="trip-card-foot"><span>${Number(t.entry_count)} ${Number(t.entry_count) === 1 ? "tappa" : "tappe"} nel tuo itinerario</span>${icon("arrow")}</div></div></a></article>`;
}
function tripList() {
  const trips = state.trips.filter(
    (t) =>
      (state.filter === "all" ||
        (state.filter === "future"
          ? ["future", "current"].includes(phase(t))
          : phase(t) === state.filter)) &&
      `${t.title} ${t.destination} ${t.country}`
        .toLowerCase()
        .includes(state.search.toLowerCase()),
  );
  if (state.sort === "title")
    trips.sort((a, b) =>
      a.title.localeCompare(b.title, document.documentElement.lang, { sensitivity: "base" }),
    );
  if (state.sort === "pinned")
    trips.sort((a, b) => Number(isPinned(b)) - Number(isPinned(a)));
  if (state.sort === "date")
    trips.sort((a, b) =>
      (a.start_date || "9999").localeCompare(b.start_date || "9999"),
    );
  return trips.length
    ? trips
        .slice(0, state.limit || 12)
        .map(tripCard)
        .join("") +
        (trips.length > (state.limit || 12)
          ? '<button id="more" class="btn">Mostra altri viaggi</button>'
          : "")
    : `<div class="empty">${icon("compass")}<h3>${state.trips.length ? "Nessun viaggio trovato." : "Il primo passo è un’idea."}</h3><p>${state.trips.length ? "Prova un’altra ricerca o cambia il filtro." : "Scegli una destinazione e inizia il tuo primo itinerario. Il resto verrà strada facendo."}</p>${state.trips.length ? "" : newTripButton()}</div>`;
}
function tabs() {
  return `<div class="tabs" role="group" aria-label="Filtra viaggi">${[
    ["all", "Tutti"],
    ["future", "In programma"],
    ["idea", "Idee"],
    ["past", "Passati"],
  ]
    .map(
      ([v, n]) =>
        `<button data-action="filter" data-value="${v}" class="${state.filter === v ? "active" : ""}" aria-pressed="${state.filter === v}">${n}</button>`,
    )
    .join("")}</div>`;
}
function overviewTrips(trips) {
  const upcoming = trips
    .filter((t) => ["current", "future"].includes(phase(t)))
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const completed = trips
    .filter((t) => phase(t) === "past")
    .sort((a, b) => b.end_date.localeCompare(a.end_date));
  const latest = [...trips]
    .sort((a, b) =>
      (b.start_date || b.created_at || "").localeCompare(
        a.start_date || a.created_at || "",
      ),
    )
    .slice(0, 3);
  return { featured: upcoming[0] || completed[0], latest };
}
const displayOptions = [
  ["cards", "Griglia", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  ["rows", "Elenco", "M4 5h16M4 12h16M4 19h16"],
];
state.view = "cards";
state.sort = "default";
try {
  if (localStorage.getItem("newexp-view") === "rows") state.view = "rows";
} catch {}
function tripsPage() {
  return shell(
    `${heading("Archivio", "I miei viaggi", "", newTripButton())}
 <section aria-label="Organizza i viaggi">
 <div class="catalog">
 <div class="search">${icon("search")}<input id="search" type="search" placeholder="Titolo, destinazione o paese" aria-label="Cerca un viaggio" value="${escape(state.search)}"></div>
 <select id="sort" aria-label="Ordina i viaggi">${[
   ["default", "Ordine originale"],
   ["date", "Data di partenza"],
   ["title", "Titolo A–Z"],
   ["pinned", "Prima i preferiti"],
 ]
   .map(
     ([key, title]) =>
       `<option value="${key}" ${key === state.sort ? "selected" : ""}>${title}</option>`,
   )
   .join("")}</select>
 <div role="group" aria-label="Visualizzazione" class="view-choice">${displayOptions.map(([key, title, path]) => `<button data-view="${key}" aria-label="${title}" title="${title}" aria-pressed="${key === state.view}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg></button>`).join("")}</div></div>
 ${tabs()}<div class="trip-grid" data-mode="${state.view}" id="trip-grid">${tripList()}</div></section>`,
    "trips",
  );
}
document.addEventListener("change", (e) => {
  if (e.target.id !== "sort") return;
  state.sort = e.target.value;
  $("#trip-grid").innerHTML = tripList();
});
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-view]");
  if (!button) return;
  state.view = button.dataset.view;
  $("#trip-grid").dataset.mode = state.view;
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  try {
    localStorage.setItem("newexp-view", state.view);
  } catch {}
});
function originalDetail(t) {
  const entries = renderTimeline(t);
  return shell(
    `<div class="page-heading"><a href="${href("trips")}" class="text-link">← Tutti i viaggi</a><div class="heading-actions">${tripBadge(t)}${pinButton(t)}<button class="btn outline small" data-action="print">${icon("download")}Esporta / stampa</button> ${t.is_owner ? `<button class="btn outline small" data-action="edit-trip">${icon("edit")}Modifica</button>` : ""}</div></div><div class="trip-cover"><img width="1200" height="700" src="${coverUrl(t.cover, t.cover_url)}" alt="${escape(t.destination)}"><div class="trip-cover-content"><div class="eyebrow">${escape(t.country)} / ${state.demo ? "Diario dimostrativo" : t.is_owner ? "Il tuo viaggio" : "Condiviso con te"}</div><h1>${escape(t.title)}</h1><p>${escape(t.destination)} &nbsp; · &nbsp; ${dateRange(t)}<span class="print-entry-count"> · ${t.entries.length} tappe e appunti</span></p></div></div><div class="detail-grid"><section><div class="timeline-heading" id="itinerary"><h2>Itinerario</h2>${t.is_owner ? `<button class="btn small" data-action="new-entry">${icon("plus")}Aggiungi tappa</button>` : ""}</div>${t.entries.length > 2 ? '<div class="search entries-search"><input type="search" id="find-step" aria-label="Cerca tra le tappe" placeholder="Cerca tra le tappe"><small role="status"></small></div>' : ""}<div id="steps">${entries || `<div class="empty">${icon("pin")}<h3>Tutto può ancora succedere.</h3><p>Aggiungi un luogo, uno spostamento, un soggiorno o una nota al tuo itinerario.</p></div>`}</div></section><aside class="detail-side"><div class="panel"><h3>L’idea del viaggio</h3><p>${escape(t.description) || "Ogni viaggio inizia con una curiosità."}</p><dl class="trip-summary-facts"><dt>Destinazione</dt><dd>${escape(t.destination)}</dd><dt>Quando</dt><dd>${dateRange(t)}</dd><dt>Nel tuo itinerario</dt><dd>${t.entries.length} tappe e appunti</dd></dl></div><div class="panel sharing-panel"><h3>In buona compagnia</h3><p>${state.demo ? "Nella piattaforma puoi condividere il tuo itinerario con altri membri." : "Il proprietario può modificare il viaggio. I compagni possono consultarlo."}</p>${t.members.map((m) => `<div class="member-row"><span class="avatar">${escape(m.name.slice(0, 2).toUpperCase())}</span><div>${escape(m.name)}<small>${escape(m.email)}</small></div>${t.is_owner ? `<button class="icon-btn" data-action="unshare" data-id="${m.id}" aria-label="Rimuovi ${escape(m.name)}">${icon("close")}</button>` : ""}</div>`).join("")}${t.is_owner ? `<button class="text-link" data-action="share">${icon("users")}Condividi il viaggio ${icon("arrow")}</button>` : ""}</div>${t.is_owner ? `<button class="text-link danger" data-action="delete-trip">${icon("trash")}Elimina questo viaggio</button>` : ""}</aside></div>`,
    "trip",
  );
}
function inviteStatus(i) {
  return i.accepted_at
    ? ["Accettato", "green"]
    : i.revoked_at
      ? ["Revocato", "red"]
      : new Date(i.expires_at) < new Date()
        ? ["Scaduto", "muted"]
        : ["In attesa", "muted"];
}
function invitationsTable(items, admin = false) {
  return items.length
    ? `<div class="table-wrap"><table><thead><tr><th>Invitato</th><th>Scadenza</th><th>Stato</th><th>Azioni</th></tr></thead><tbody>${items
        .map((i) => {
          const [label, color] = inviteStatus(i);
          return `<tr><td>${escape(i.email) || "Link senza email riservata"}</td><td>${fmt(i.expires_at)}</td><td><span class="badge ${color}">${label}</span></td><td>${label === "In attesa" ? `<button class="btn outline small" data-action="${admin ? "admin-revoke" : "revoke"}" data-id="${i.id}">Revoca</button>` : "—"}</td></tr>`;
        })
        .join("")}</tbody></table></div>`
    : `<div class="empty">${icon("mail")}<h3>Il prossimo invito potrebbe essere il tuo.</h3><p>Qui ritroverai gli inviti che hai creato, con la loro scadenza e lo stato.</p></div>`;
}
function invitationsPage(items) {
  return shell(
    `${heading("Condivisione", "Inviti", "Invita chi ha la tua stessa voglia di partire.")}<div class="invite-intro"><div><h2>Un posto per i tuoi compagni.</h2><p>${state.user?.role === "admin" ? "Come amministratore puoi invitare nuovi membri e gestire la community." : "Hai a disposizione 5 inviti ogni 30 giorni."} Ogni link è monouso e valido per 7 giorni. Puoi riservarlo a un’email oppure lasciare che la persona la inserisca alla registrazione. Se indichi un’email, invieremo automaticamente il link. Senza email, potrai copiarlo e condividerlo.</p></div><button class="btn light" data-action="invite">${icon("plus")}Crea un invito</button></div><div class="toolbar"><h2>I tuoi inviti</h2>${state.demo ? '<span class="badge">Modalità dimostrativa</span>' : ""}</div>${invitationsTable(items)}`,
    "invitations",
  );
}
function settings() {
  const u = state.demo
    ? { name: "Esploratore", email: "Account dimostrativo", role: "member" }
    : state.user;
  return shell(
    `${heading("Il tuo spazio personale", "Profilo e sicurezza", "Gestisci il nome e la password del tuo account.")}<div class="two-column"><section class="panel"><h3>Il tuo profilo</h3><form data-form="profile"><div class="field"><label for="profile-name">Il tuo nome</label><input id="profile-name" name="name" required maxlength="80" value="${escape(u.name)}"></div><div class="field"><label for="profile-address">Email dell’account</label><input id="profile-address" value="${escape(u.email)}" readonly aria-label="Email dell’account"></div><p class="bottom-space">Ruolo: <strong>${u.role === "admin" ? "Amministratore" : "Membro"}</strong>. L’email identifica il tuo invito e non è modificabile da questa pagina.</p><div class="form-error" role="alert"></div><button class="btn small">Salva il profilo ${icon("check")}</button></form></section><section class="panel"><h3>La tua chiave di accesso</h3><form data-form="password"><div class="field"><label for="old-password">Password attuale</label><input id="old-password" name="old_password" type="password" required autocomplete="current-password"></div><div class="field"><label for="new-password">Nuova password</label><input id="new-password" name="password" type="password" required minlength="12" maxlength="200" autocomplete="new-password"><small>Almeno 12 caratteri.</small></div><div class="field"><label for="confirm-password">Conferma nuova password</label><input id="confirm-password" name="confirm_password" type="password" required minlength="12" maxlength="200" autocomplete="new-password"></div><div class="form-error" role="alert"></div><button class="btn outline small">Aggiorna password ${icon("lock")}</button></form></section></div><div class="workspace-note"><div><h3>A presto, da qualche parte.</h3><p>Puoi uscire in sicurezza dal tuo account.</p></div><button class="text-link" data-action="logout">${state.demo ? "Esci dalla demo" : "Esci dall’account"} ${icon("logout")}</button></div>`,
    "settings",
  );
}
function adminPage(data) {
  return shell(
    `${heading("Gestione della community", "Amministrazione", "Utenti, inviti e attività della piattaforma. I diari rimangono privati.")}<div class="admin-grid"><div class="panel"><strong>${data.users.length}</strong><p>Membri registrati</p></div><div class="panel"><strong>${data.users.filter((u) => u.active).length}</strong><p>Account attivi</p></div><div class="panel"><strong>${data.invitations.filter((i) => inviteStatus(i)[0] === "In attesa").length}</strong><p>Inviti in attesa</p></div></div><div class="toolbar"><h2>I membri</h2><button class="btn small" data-action="invite">${icon("plus")}Invita un membro</button></div><div class="table-wrap bottom-space"><table><thead><tr><th>Persona</th><th>Ruolo</th><th>Stato</th><th>Gestione</th></tr></thead><tbody>${data.users.map((u) => `<tr><td><strong>${escape(u.name)}</strong><small>${escape(u.email)}</small></td><td>${u.role === "admin" ? "Amministratore" : "Membro"}</td><td><span class="badge ${u.active ? "green" : "red"}">${u.active ? "Attivo" : "Sospeso"}</span></td><td>${u.role === "admin" ? "—" : `<button class="btn outline small" data-action="admin-user" data-id="${u.id}" data-active="${u.active ? "0" : "1"}">${u.active ? "Sospendi" : "Riattiva"}</button>`}</td></tr>`).join("")}</tbody></table></div><div class="toolbar"><h2>Gli ultimi inviti</h2></div>${invitationsTable(data.invitations, true)}<section class="panel" style=""><h3>Attività della community</h3>${data.logs.map((l) => `<div class="log-item"><span>${escape(l.event)}<br><small>${escape(l.name)}</small></span><small>${fmt(l.created_at)}</small></div>`).join("") || "<p>Nessuna attività registrata.</p>"}</section>`,
    "admin",
  );
}
function openModal(title, subtitle, body) {
  modal.innerHTML = `<div class="modal-heading"><div><h2 id="modal-title">${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ""}</div><button class="icon-btn" data-action="close" aria-label="Chiudi finestra">${icon("close")}</button></div>${body}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function field(name, label, value = "", type = "text", required = true) {
  return `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${escape(value)}" ${required ? "required" : ""} ${type === "text" ? 'maxlength="150"' : ""}></div>`;
}
function tripForm(t = {}) {
  openModal(
    t.id ? "Modifica viaggio" : "Nuovo viaggio",
    "Comincia dai dettagli essenziali. Le tappe vengono dopo.",
    `<form data-form="save-trip">${t.id ? `<input type="hidden" name="id" value="${t.id}">` : ""}${field("title", "Dai un nome al viaggio", t.title)}<div class="form-row">${field("destination", "Destinazione", t.destination)}${field("country", "Paese", t.country, "text", false)}</div><div class="form-row">${field("start_date", "Partenza", t.start_date, "date", false)}${field("end_date", "Rientro", t.end_date, "date", false)}</div><div class="field"><label for="f-description">L’idea del viaggio</label><textarea id="f-description" name="description" maxlength="4000" placeholder="Cosa ti piacerebbe scoprire?">${escape(t.description)}</textarea></div><div class="field"><label>Scegli un’atmosfera</label><div class="cover-choices">${Object.entries(
      covers,
    )
      .map(
        ([v, n]) =>
          `<div class="cover-choice"><label><input type="radio" name="cover" value="${v}" ${(t.cover || "coast") === v ? "checked" : ""}><img width="1200" height="700" loading="lazy" src="${coverUrl(v)}" alt=""><span>${n}</span></label></div>`,
      )
      .join(
        "",
      )}</div></div><div class="form-error" role="alert"></div><div class="modal-actions"><button type="button" class="btn outline" data-action="close">Annulla</button><button class="btn">${t.id ? "Salva il viaggio" : "Crea il viaggio"} ${icon("arrow")}</button></div></form>`,
  );
  installGoogleAutocomplete(modal.querySelector("form"));
  urlEditor(modal.querySelector("form"), t);
}
function originalEntryForm(e = {}) {
  openModal(
    e.id ? "Un dettaglio in più." : "Una nuova tappa.",
    "Un luogo, uno spostamento o un pensiero da tenere con te.",
    `<form data-form="save-entry"><input type="hidden" name="trip_id" value="${state.trip.id}">${e.id ? `<input type="hidden" name="id" value="${e.id}">` : ""}<div class="form-row"><div class="field"><label for="kind">Che cosa aggiungiamo?</label><select name="kind" id="kind">${Object.entries(
      kindNames,
    )
      .map(
        ([v, n]) =>
          `<option value="${v}" ${e.kind === v ? "selected" : ""}>${n}</option>`,
      )
      .join(
        "",
      )}</select></div><div class="field"><label for="status">Stato</label><select name="status" id="status">${Object.entries(
      statuses,
    )
      .map(
        ([v, n]) =>
          `<option value="${v}" ${e.status === v ? "selected" : ""}>${n}</option>`,
      )
      .join(
        "",
      )}</select></div></div>${field("title", "Titolo", e.title)}<div class="form-row">${field("day", "Giorno", e.day || state.trip.start_date, "date", false)}${field("time", "Orario", e.time, "time", false)}</div><div class="field"><label for="detail">Dettagli e appunti</label><textarea name="detail" id="detail" maxlength="4000" placeholder="Indirizzo, riferimento prenotazione, orari, idee…">${escape(e.detail)}</textarea></div><div class="form-error" role="alert"></div><div class="modal-actions"><button type="button" class="btn outline" data-action="close">Annulla</button><button class="btn">Salva la tappa ${icon("check")}</button></div></form>`,
  );
}
function emailForm(type) {
  openModal(
    type === "invite"
      ? "Il prossimo compagno di viaggio."
      : "Le persone giuste, qui. ",
    type === "invite"
      ? "Inserisci un’email per inviare automaticamente il link, oppure lasciala vuota per condividerlo personalmente."
      : "La persona deve avere già un account. Potrà consultare il viaggio.",
    `<form data-form="${type}">${field("email", type === "invite" ? "Email (facoltativa)" : "La sua email", "", "email", type !== "invite")}${type === "invite" ? "<p>Se lasci vuoto, chi riceve il link inserirà la propria email durante la registrazione.</p>" : ""}<div class="form-error" role="alert"></div><div class="modal-actions"><button type="button" class="btn outline" data-action="close">Annulla</button><button class="btn">${type === "invite" ? "Crea invito" : "Condividi"} ${icon("arrow")}</button></div></form>`,
  );
}
function demoGate() {
  openModal(
    "Le tue avventure meritano uno spazio.",
    "Questa è una demo di sola lettura.",
    `<p>Per salvare viaggi, aggiungere tappe e invitare i tuoi amici, entra con il tuo account o con un invito personale.</p><div class="modal-actions"><a href="#login" class="btn outline" data-action="close">Accedi</a><a href="#access" class="btn" data-action="close">Ho un invito ${icon("arrow")}</a></div>`,
  );
}
function confirmAction(title, body, action, data) {
  openModal(
    title,
    "",
    `<p>${body}</p><div class="form-error" role="alert"></div><div class="modal-actions"><button class="btn outline" data-action="close">Annulla</button><button class="btn" id="confirm-action">Conferma</button></div>`,
  );
  $("#confirm-action").onclick = async () => {
    try {
      $("#confirm-action").disabled = true;
      await api(action, data);
      modal.close();
      toast("Operazione completata.");
      if (action === "delete-trip") location.hash = href("trips");
      else await route();
    } catch (e) {
      $(".form-error", modal).textContent = e.message;
      $("#confirm-action").disabled = false;
    }
  };
}

function recoveryFields(step){
 const back='<a class="text-link reset-link" href="#login">Torna all’accesso</a>';
 if(step===3)return '<a class="btn full" href="#login">Accedi</a>';
 const first=step===1;
 return `<form data-form="${first?'recover':'verify-reset'}">
 <div class="field">${first?'<label for="account-email">Email</label><input type="email" id="account-email" name="email" autocomplete="email" maxlength="255" required>':'<label for="reset-code">Codice di verifica</label><input id="reset-code" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required>'}</div>
 <div class="form-error" role="alert"></div>
 <button class="btn full" type="submit">${first?'Invia codice via email':'Verifica e invia password'} ${icon('arrow')}</button>
 </form>${first?'':'<button type="button" class="text-link reset-link" data-action="restart-reset">Richiedi un altro codice</button>'} ${back}`;
}
