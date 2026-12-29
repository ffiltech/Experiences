function urlEditor(form, t) {
  const box = document.createElement("div");
  box.className = "field";
  box.innerHTML =
    (t.cover?.startsWith("upload:")
      ? `<label><input type="radio" name="cover" value="${escape(t.cover)}" checked> Mantieni la copertina precedente</label>`
      : "") +
    `<label for="url">Copertina da URL HTTPS (facoltativa)</label><input type="url" pattern="https://.+" id="url" name="cover_url" maxlength="2048" value="${escape(t.cover_url)}"><small>L’immagine esterna ha la precedenza. Usa solo URL pubblici senza chiavi di accesso. Svuota il campo per usare la foto selezionata.</small><img class="preview" alt="Anteprima copertina" width="360" height="160" hidden><span role="status"></span>`;
  $(".form-error", form).before(box);
  const input = $("#url", box),
    img = $("img", box),
    msg = $("span", box);
  function preview() {
    img.hidden = true;
    msg.textContent = "";
    if (!input.value || !input.validity.valid) return;
    img.onload = () => {
      img.hidden = false;
    };
    img.onerror = () => {
      msg.textContent = "Immagine non raggiungibile. Controlla il link.";
    };
    img.src = input.value;
  }
  input.onchange = preview;
  preview();
  form.elements.title.maxLength = 120;
  form.elements.country.maxLength = 80;
  const start = form.elements.start_date,
    end = form.elements.end_date;
  function dates() {
    end.min = start.value;
    start.required = !!end.value;
  }
  form.addEventListener("input", dates);
  dates();
}
function installGoogleAutocomplete(form, kind) {
  for (const name of kind
    ? ["title", "address", "from_name", "to_name"]
    : ["destination"]) {
    const input = form.elements[name],
      box = document.createElement("div");
    box.className = "suggest";
    box.setAttribute("aria-live", "polite");
    input.after(box);
    let timer,
      revision = 0;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      const version = ++revision;
      box.replaceChildren();
      if (
        kind &&
        (kind.value === "note" ||
          (name === "title" && kind.value === "transport"))
      )
        return;
      const prefix =
        name === "from_name" ? "from_" : name === "to_name" ? "to_" : "";
      const set = (k, v) => {
        if (form.elements[k]) form.elements[k].value = v ?? "";
      };
      for (const k of ["lat", "lng", "place_id"]) set(prefix + k, "");
      const term = input.value.trim();
      if (term.length < 3) return;
      timer = setTimeout(async () => {
        try {
          const r = await api("places", { term });
          if (version !== revision || !input.isConnected) return;
          if (r.manual) throw Error();
          for (const item of r.items) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = item.label;
            b.onclick = async () => {
              box.replaceChildren();
              try {
                const { place: p } = await api("places", {
                  term: item.id,
                  detail: true,
                });
                if (version !== revision) return;
                const address = p.formatted_address || p.name;
                input.value = name === "title" ? p.name : address;
                if (kind) {
                  set(prefix + "place_id", item.id);
                  set(prefix + "lat", p.geometry.location.lat);
                  set(prefix + "lng", p.geometry.location.lng);
                  if (!prefix) set("address", address);
                }
                if (!prefix)
                  set(
                    "country",
                    p.address_components?.find((x) =>
                      x.types.includes("country"),
                    )?.long_name,
                  );
                input.focus();
              } catch {
                toast("Inserisci la posizione manualmente.");
              }
            };
            box.append(b);
          }
          if (r.items.length) box.append("Google Maps");
        } catch {
          if (version === revision)
            box.textContent =
              "Suggerimenti non disponibili. Scrivi il luogo manualmente.";
        }
      }, 520);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && box.childNodes.length) {
        e.preventDefault();
        box.replaceChildren();
      }
    });
  }
}
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (
      !(img instanceof HTMLImageElement) ||
      img.closest(".leaflet-container,.field")
    )
      return;
    img.style.visibility = "hidden";
    img.parentElement.classList.add("missing");
  },
  true,
);
document.addEventListener("input", (event) => {
  if (event.target.id !== "find-step") return;
  const query = event.target.value.trim().toLocaleLowerCase(document.documentElement.lang);
  const entries = orderedEntries(state.trip.entries).filter((e) =>
    [e.title, e.detail, e.day, kindNames[e.kind], ...Object.values(metadata(e))]
      .join(" ")
      .toLocaleLowerCase(document.documentElement.lang)
      .includes(query),
  );
  $("#steps").innerHTML = renderTimeline({ ...state.trip, entries });
  $(".entries-search small").textContent = query
    ? entries.length === 1
      ? "Una tappa trovata"
      : entries.length + " tappe trovate"
    : "";
});
