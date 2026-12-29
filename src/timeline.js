function orderedEntries(entries) {
  const ids = new Set(entries.map((e) => String(e.id))),
    children = new Map(),
    roots = [];
  for (const e of entries) {
    const parent = String(metadata(e).after_entry_id || "");
    if (
      e.kind === "note" &&
      parent &&
      ids.has(parent) &&
      parent !== String(e.id)
    ) {
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(e);
    } else roots.push(e);
  }
  const out = [],
    seen = new Set();
  const visit = (e) => {
    if (seen.has(String(e.id))) return;
    seen.add(String(e.id));
    out.push(e);
    for (const n of children.get(String(e.id)) || []) visit(n);
  };
  roots.forEach(visit);
  entries.forEach(visit);
  return out;
}
function installNotePosition(e) {
  const form = modal.querySelector("form");
  const wrap = document.createElement("div");
  wrap.className = "field";
  wrap.innerHTML =
    '<label for="note-position">Posizione nella timeline</label><select id="note-position" name="after_entry_id"><option value="">Ordina per data e ora</option>' +
    state.trip.entries
      .filter((n) => n.id !== e.id && n.kind !== "note")
      .map(
        (n) =>
          `<option value="${n.id}" ${String(metadata(e).after_entry_id) === String(n.id) ? "selected" : ""}>Dopo: ${escape(n.title)}</option>`,
      )
      .join("") +
    "</select>";
  form.querySelector(".extra-fields").before(wrap);
  const kind = form.querySelector("[name=kind]");
  const update = () => {
    wrap.hidden = kind.value !== "note";
    wrap.querySelector("select").disabled = wrap.hidden;
    const label = form.querySelector("[for=f-booking]");
    if (label)
      label.textContent =
        kind.value === "transport"
          ? "Numero volo / treno (facoltativo)"
          : "Riferimento prenotazione (facoltativo)";
  };
  kind.addEventListener("change", update);
  update();
}
function people(t) {
  return typeof t.companions === "string"
    ? JSON.parse(t.companions)
    : t.companions || [];
}
const genderNames={Donna:"Woman",Uomo:"Man","Non binario":"Non-binary",Altro:"Other","Non specificato":"Not specified"};
const genderLabel=g=>document.documentElement.lang==="en"?(genderNames[g]||g):g;
function companionsPanel(t) {
  return `<section class="panel companions"><h3>Con chi hai viaggiato</h3>${
    people(t)
      .map((p) => {
        const group = p.type === "group";
        const gender =
          p.gender === "Uomo" ? "M" : p.gender === "Donna" ? "F" : "";
        return `<div class="member-row ${group ? "group-row" : ""}"><span class="companion-icon">${icon(group ? "users" : "compass")}</span><div><strong>${escape(p.name)}${!group && p.surname ? " " + escape(p.surname) : ""}${!group && gender ? `<span class="gender-print"> (${gender})</span>` : ""}</strong>${group ? "<small>Gruppo</small>" : p.gender ? `<small class="gender-screen">${escape(genderLabel(p.gender))}</small>` : ""}</div></div>`;
      })
      .join("") || "<p>Nessuna persona o gruppo aggiunto.</p>"
  }${t.is_owner ? `<button class="btn companions-manage" data-action="companions">${icon("users")}Gestisci compagni</button>` : ""}<p>Persone e gruppi annotati nel diario, senza account o accesso al viaggio.</p></section>`;
}
function companionsForm() {
  openModal(
    "Persone e gruppi",
    "Aggiungi chi ha condiviso il viaggio, anche senza un account.",
    `<form data-form="companions"><div id="people-rows"></div><div class="companion-add"><button type="button" class="btn outline" id="add-person">+ Persona</button><button type="button" class="btn outline" id="add-group">+ Gruppo</button></div><input type="hidden" name="people"><div class="form-error" role="alert"></div><div class="modal-actions"><button class="btn">Salva compagni</button></div></form>`,
  );
  const form = modal.querySelector("form");
  const sync = () => {
    form.elements.people.value = JSON.stringify(
      [...form.querySelectorAll(".person-fields")].map((r) => ({
        type: r.dataset.type,
        name: r.querySelector("[data-person=name]").value,
        surname: r.querySelector("[data-person=surname]")?.value || "",
        gender: r.querySelector("select")?.value || "",
      })),
    );
  };
  const add = (p = {}) => {
    if (form.querySelectorAll(".person-fields").length >= 50) {
      toast("Puoi aggiungere al massimo 50 persone o gruppi.");
      return;
    }
    const group = p.type === "group";
    const r = document.createElement("div");
    r.className = "person-fields";
    r.dataset.type = group ? "group" : "person";
    r.innerHTML = `<span class="badge ${group ? "group-badge" : ""}">${group ? "Gruppo" : "Persona"}</span><div class="form-row"><label>${group ? "Nome del gruppo" : "Nome"}<input data-person="name" required maxlength="80" placeholder="${group ? "Es. Gruppo universitario" : "Nome"}" value="${escape(p.name)}"></label>${group ? "" : `<label>Cognome<input data-person="surname" maxlength="80" value="${escape(p.surname)}"></label>`}</div>${group ? "" : `<label>Genere (facoltativo)<select>${["", ...Object.keys(genderNames)].map((g) => `<option value="${g}" ${p.gender === g ? "selected" : ""}>${genderLabel(g)}</option>`).join("")}</select></label>`}<button type="button" class="text-link danger">Rimuovi ${group ? "gruppo" : "persona"}</button>`;
    r.querySelector("button").onclick = () => {
      r.remove();
      sync();
    };
    form.querySelector("#people-rows").append(r);
    sync();
  };
  people(state.trip).forEach(add);
  form.querySelector("#add-person").onclick = () => add({ type: "person" });
  form.querySelector("#add-group").onclick = () => add({ type: "group" });
  form.addEventListener("input", sync);
  form.addEventListener("change", sync);
  sync();
}
