const photo = (id, w = 1440) =>
  "https://images.unsplash.com/photo-" +
  id +
  "?auto=format&fit=crop&w=" +
  w +
  "&q=80";
const photos = {
  mountain: "1470770841072-f978cf4d019e",
  rome: "1552832230-c0197dd311b5",
  barcelona: "1583422409516-2895a77efded",
  coast: "1516483638261-f4dbaf036963",
  island: "1533105079780-92b9be482077",
};
const coverUrl = (key, url) =>
  url && /^https:\/\//.test(url)
    ? escape(url)
    : /^upload:[a-f0-9]{32}$/.test(key)
      ? "api.php?action=cover&key=" + encodeURIComponent(key)
      : photo(photos[key] || photos.coast);
const languageButton=()=>$(".locale",home).outerHTML;
const home = $(".landing");
const wordmark = $(".brand", home).outerHTML;
const brand = () => wordmark;
const frames = [...home.querySelectorAll(".frame")];
let scene = 0,
  slideRequest = 0;
function showHome(section) {
  if (!home.isConnected) app.replaceChildren(home);
  document.title = "New Experiences · Diario di viaggio";
  requestAnimationFrame(() => {
    if (home.isConnected)
      (document.getElementById(section) || home).scrollIntoView();
  });
}
function changeSlide(index) {
  scene = (index + frames.length) % frames.length;
  const frame = frames[scene],
    item = frame.dataset;
  const request = ++slideRequest;
  frames.forEach((f) => f.setAttribute("aria-pressed", String(f === frame)));
  const next = new Image(1920, 1280);
  next.alt = "";
  const holder = $(".scene", home);
  holder.setAttribute("aria-busy", "true");
  next.srcset = [800, 1440, 1920]
    .map((w) => item.url.replace("w=1440", "w=" + w) + " " + w + "w")
    .join(", ");
  next.sizes = "100vw";
  next.src = item.url;
  next
    .decode()
    .then(() => {
      if (request !== slideRequest) return;
      const previous = holder.lastElementChild;
      holder.classList.remove("missing");
      holder.append(next);
      if (previous) {
        previous.style.animation = "none";
        setTimeout(() => previous.remove(), 500);
      }
      $(".spot strong", home).textContent = item.place;
      $(".spot span", home).textContent = item.area;
      $(".spot small", home).textContent = item.coords;
    })
    .catch(() => {
      if (request !== slideRequest) return;
      {
        holder.classList.remove("missing");
        next.srcset = "";
        next.src = $("img", frame).src;
        holder.replaceChildren(next);
      }
      $(".spot strong", home).textContent = item.place;
      $(".spot span", home).textContent = item.area;
      $(".spot small", home).textContent = item.coords;
    })
    .finally(() => {
      if (request === slideRequest) holder.removeAttribute("aria-busy");
    });
}
const menu = $("#menu", home);
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  $(".mast", home).classList.toggle("expanded", open);
  if(open) $("#links a",home).focus();
}
document.addEventListener("keydown", (event) => {
  if (!home.isConnected || modal.open) return;
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
  if (
    event.target.closest(".reel") &&
    ["ArrowRight", "ArrowLeft"].includes(event.key)
  ) {
    event.preventDefault();
    changeSlide(scene + (event.key === "ArrowRight" ? 1 : -1));
    frames[scene].focus();
  }
});
let start;
const panorama = $(".vista", home);
panorama.addEventListener(
  "touchstart",
  (ev) => {
    start = ev.touches.length === 1 ? ev.touches[0] : null;
  },
  { passive: true },
);
panorama.addEventListener(
  "touchend",
  (ev) => {
    if (!start || ev.target.closest("button,a")) return;
    const dx = ev.changedTouches[0].clientX - start.clientX,
      dy = ev.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6)
      changeSlide(scene + (dx > 0 ? -1 : 1));
    start = null;
  },
  { passive: true },
);
document.addEventListener("click", (e) => {
  if (e.target.closest("#menu")) {
    toggleMenu(menu.getAttribute("aria-expanded") !== "true");
    return;
  }
  toggleMenu(false);
  const b = e.target.closest("[data-scene],.frame");
  if (b)
    changeSlide(
      b.dataset.scene
        ? scene + Number(b.dataset.scene)
        : Number(b.dataset.index),
    );
  if (e.target.closest("#more")) {
    state.limit += 12;
    $("#trip-grid").innerHTML = tripList();
    $("#trip-grid article:nth-child(" + (state.limit - 11) + ") a")?.focus();
  }
});
function shell(content, page = "") {
  const u = state.demo ? { name: "Esploratore" } : state.user;
  const links = [
    ["", "home", "Panoramica"],
    ["trips", "compass", "Viaggi"],
    ["invitations", "mail", "Inviti"],
    ["settings", "settings", "Profilo"],
  ];
  if (u.role === "admin") links.push(["admin", "shield", "Admin"]);
  return `<div class="workspace"><header class="bar">${brand()}<nav class="side-nav">${links.map(([p, i, n]) => `<a ${(page === "trip" ? "trips" : page) === p ? 'aria-current="page" class="active"' : ""} href="${href(p)}">${icon(i)}${n}</a>`).join("")}</nav><div class="actions">${languageButton()}<a class="avatar" href="${href("settings")}" aria-label="Profilo di ${escape(u.name)}">${escape(u.name[0].toUpperCase())}</a><button class="icon-btn" data-action="logout" aria-label="Esci">${icon("logout")}</button></div></header>
 ${state.demo ? '<div class="demo-banner">Demo in sola lettura &nbsp;·&nbsp; <a href="#access">Entra con un invito</a></div>' : ""}<main id="main" class="container work-content">${content}</main></div>`;
}
function dashboard() {
  const list = state.trips,
    pins = list.filter(isPinned),
    t = overviewTrips(list).featured || list[0];
  const name = state.demo ? "esploratore" : state.user.name.split(" ")[0];
  const days =
    t && phase(t) === "future"
      ? Math.round((Date.parse(t.start_date) - Date.parse(today())) / 86400000)
      : null;
  const label = days
    ? days === 1
      ? "Partenza domani"
      : "Partenza tra " + days + " giorni"
    : t && phase(t) === "current"
      ? "In viaggio"
      : t
        ? phaseName(t)
        : "";
  return shell(`${heading("Il tuo diario", "Ciao, <em>" + escape(name) + ".</em>", "", newTripButton())}
 <div class="overview">${t ? `<a class="trip-cover" href="${href("trip/" + t.id)}"><img width="1200" height="600" src="${coverUrl(t.cover, t.cover_url)}" alt=""><span class="departure">${icon("plane")}${label}</span><div class="trip-cover-content"><div class="eyebrow">${icon("pin")} ${escape([t.destination, t.country].filter(Boolean).join(" · "))}</div><h2>${escape(t.title)}</h2><div class="dates">${icon("calendar")}${dateRange(t)}</div></div><span class="open-trip">${icon("arrow")}</span></a>` : `<div class="empty"><h2>Da dove partiamo?</h2><p>Crea il tuo primo viaggio. Potrai scegliere le date anche più avanti.</p></div>`}
 <aside class="panel stats"><h2>Il tuo passaporto ${icon("globe")}</h2>${[
   [list.length, "Viaggi"],
   [
     new Set(list.map((t) => t.country?.trim().toLowerCase()).filter(Boolean))
       .size,
     "Paesi",
   ],
   [list.reduce((s, t) => s + Number(t.entry_count), 0), "Tappe e note"],
 ]
   .map(
     ([n, l], i) =>
       `<div><span>${icon(["compass", "globe", "pin"][i])}</span> ${l}<strong>${n}</strong></div>`,
   )
   .join("")}</aside></div>
 <div class="section-head"><h2>${pins.length ? "Preferiti" : "I tuoi viaggi"}</h2><a class="text-link" href="${href("trips")}">Vedi tutti ${icon("arrow")}</a></div>
 <div class="trip-grid">${(pins.length ? pins : list.slice(0, 3)).map(tripCard).join("")}</div><p>Usa il cuore per fissare fino a tre viaggi in questa sezione.</p>
 ${(state.demo ? demoInviteTipDismissed : state.user.invite_tip_dismissed) ? "" : `<div class="invite-box"><a href="${href("invitations")}">${icon("users")} Invita i tuoi compagni di viaggio ${icon("arrow")}</a><button class="icon-btn" data-action="dismiss-invite-tip" aria-label="Nascondi suggerimento">${icon("close")}</button></div>`}`);
}
