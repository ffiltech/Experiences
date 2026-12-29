"use strict";
const $ = (s, root = document) => root.querySelector(s);
const app = $("#app"),
  modal = $("#modal");
const escape = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const paths = {
  heart:
    "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  chevron: "m9 5 7 7-7 7",
  plane: "m22 2-7 20-4-9-9-4 20-7ZM11 13l5-5",
  compass: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm4 5-3 5-5 3 3-5 5-3Z",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  calendar: "M4 5h16v16H4V5Zm3-3v6m10-6v6M4 11h16",
  lock: "M5 10h14v11H5V10Zm3 0V6a4 4 0 0 1 8 0v4m-4 4v3",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm8 1a4 4 0 0 1 0 8m5 9v-2a4 4 0 0 0-3-4",
  check: "m5 12 4 4L19 6",
  plus: "M12 5v14M5 12h14",
  close: "m6 6 12 12M6 18 18 6",
  home: "m3 10 9-7 9 7v11h-7v-7h-4v7H3V10Z",
  globe:
    "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z",
  mail: "M3 5h18v14H3V5Zm0 0 9 8 9-8",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
  logout: "M9 3H3v18h6m6-14 5 5-5 5M8 12h12",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6",
  book: "M3 3h7l2 2 2-2h7v17h-7l-2 2-2-2H3V3Zm9 2v17",
  shield: "m12 2 9 4v7c-1 5-9 9-9 9s-8-4-9-9V6l9-4Zm-4 10 3 3 5-6",
  edit: "m16 3 5 5-12 12-6 1 1-6L16 3Zm-2 2 5 5",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
  bed: "M3 18V6m18 12V9H3m0 5h18M3 18v3m18-3v3M6 6h5v3",
  note: "M5 3h14v18H5V3Zm4 5h6m-6 4h6m-6 4h4",
  download: "M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4",
  copy: "M8 8h13v13H8V8Zm8-4V1H1v15h3",
  spark: "m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2",
};
const icon = (name, cls = "") =>
  `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name] || paths.compass}"/></svg>`;
const state = {
  user: null,
  csrf: "",
  demo: false,
  trips: [],
  trip: null,
  filter: "all",
  search: "",
  ready: false,
};
let demoInviteTipDismissed = false;
try {
  demoInviteTipDismissed =
    localStorage.getItem("newexp-demo-invite-tip-dismissed") === "1";
} catch {}
const covers = {
  coast: "Mediterraneo",
  rome: "Roma",
  barcelona: "Barcellona",
  mountain: "Montagna",
};
const kindNames = {
  place: "Luogo",
  transport: "Spostamento",
  note: "Nota",
  stay: "Soggiorno",
};
const kindIcons = {
  place: "pin",
  transport: "plane",
  note: "note",
  stay: "bed",
};
const statuses = {
  planned: "Da organizzare",
  confirmed: "Confermato",
  completed: "Completato",
  cancelled: "Annullato",
};
const fmt = (date, opts = { day: "numeric", month: "short" }) =>
  date
    ? new Intl.DateTimeFormat("it-IT", opts).format(
        new Date(date.slice(0, 10) + "T12:00:00"),
      )
    : "Date da decidere";
const tripDays = (t) => {
  if (!t.start_date || !t.end_date) return null;
  const days =
    Math.round(
      (Date.parse(t.end_date + "T00:00:00Z") -
        Date.parse(t.start_date + "T00:00:00Z")) /
        86400000,
    ) + 1;
  return days > 0 ? days : null;
};
const dateRange = (t) => {
  if (!t.start_date) return "Date da decidere";
  const cross =
    t.end_date && t.start_date.slice(0, 4) !== t.end_date.slice(0, 4);
  const range = `${fmt(t.start_date)}${cross ? " " + t.start_date.slice(0, 4) : ""}${t.end_date ? " — " + fmt(t.end_date) : ""} ${(t.end_date || t.start_date).slice(0, 4)}`;
  const days = tripDays(t);
  return range + (days ? ` (${days} ${days === 1 ? "giorno" : "giorni"})` : "");
};
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const phase = (t) =>
  !t.start_date || !t.end_date
    ? "idea"
    : t.end_date < today()
      ? "past"
      : t.start_date > today()
        ? "future"
        : "current";
const phaseName = (t) =>
  ({
    idea: "Da Organizzare",
    past: "Completato",
    future: "In Programma",
    current: "In Programma",
  })[phase(t)];
const tripBadge = (t) =>
  `<span class="badge trip-status status-${phase(t)}">${icon(phase(t) === "past" ? "check" : phase(t) === "idea" ? "spark" : "calendar")}${phaseName(t)}</span>`;
const href = (page) =>
  `#${state.demo ? "demo" : "app"}${page ? "/" + page : ""}`;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("visible"), 4000);
}
async function api(action, data, params = {}) {
  const res = await fetch(
    "api.php?" + new URLSearchParams({ action, ...params, lang:document.documentElement.lang }),
    {
      method: data ? "POST" : "GET",
      credentials: "same-origin",
      headers: data
        ? { "Content-Type": "application/json", "X-CSRF-Token": state.csrf }
        : {},
      body: data ? JSON.stringify(data) : undefined,
    },
  );
  let result;
  try {
    result = await res.json();
  } catch {
    throw Error("Servizio non raggiungibile. Riprova tra poco.");
  }
  if (res.status === 401 && state.user) {
    state.ready = false;
    state.user = null;
    location.hash = "login";
  }
  if (!res.ok) throw Object.assign(Error(localError(result.error) || "Operazione non riuscita."),{status:res.status});
  if (result.csrf) state.csrf = result.csrf;
  return result;
}
