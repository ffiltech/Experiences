function installAccessibility() {
  const options = {
    spacing: "Più spazio tra righe e lettere",
    bold: "Testo più marcato",
    font: "Carattere semplice",
    align: "Allinea il testo a sinistra",
    contrast: "Contrasto elevato",
    motion: "Riduci animazioni",
    links: "Sottolinea i link",
    focus: "Focus tastiera più evidente",
    targets: "Pulsanti e controlli più grandi",
  };
  const checks = (keys) =>
    keys
      .map(
        (key) =>
          `<label class="a11y-option"><input type="checkbox" id="a11y-${key}"><span>${options[key]}</span></label>`,
      )
      .join("");
  const wrap = document.createElement("aside");
  wrap.className = "accessibility-widget";
  wrap.setAttribute("aria-label", "Preferenze di accessibilità");
  wrap.innerHTML = `<button type="button" class="accessibility-toggle" aria-label="Apri Accessibilità" aria-controls="accessibility-menu" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="M4 8h16M12 7v7m0 0-5 7m5-7 5 7"/></svg></button><section id="accessibility-menu" hidden aria-labelledby="a11y-title"><div class="a11y-heading"><div><small>IL TUO COMFORT</small><h2 id="a11y-title">Accessibilità</h2></div><button type="button" aria-label="Chiudi Accessibilità">×</button></div><p class="a11y-intro">Adatta il viaggio al tuo modo di leggere e navigare.</p><fieldset><legend>Testo e lettura</legend><label class="a11y-select" for="a11y-size">Dimensione dell’interfaccia<select id="a11y-size"><option value="100">Standard · 100%</option><option value="115">Grande · 115%</option><option value="130">Molto grande · 130%</option><option value="150">Extra grande · 150%</option></select></label>${checks(["spacing", "bold", "font", "align"])}</fieldset><fieldset><legend>Colori e movimento</legend><label class="a11y-select" for="a11y-tone">Tonalità delle fotografie<select id="a11y-tone"><option value="normal">Originali</option><option value="soft">Colori attenuati</option><option value="gray">Scala di grigi</option></select></label>${checks(["contrast", "motion"])}<p>La riduzione del movimento impostata sul dispositivo viene sempre rispettata. I colori delle mappe restano invariati.</p></fieldset><fieldset><legend>Navigazione e controlli</legend>${checks(["links", "focus", "targets"])}<p>Usa Tab e Maiusc + Tab per spostarti, Invio per attivare un comando ed Esc per chiudere questo pannello.</p></fieldset><div class="a11y-footer"><button type="button" class="btn outline a11y-reset">Ripristina preferenze</button><p class="a11y-status" role="status" aria-live="polite"></p><p>Le preferenze si applicano su questo browser, anche alla demo. Il PDF mantiene il suo impaginato.</p></div></section>`;
  document.body.append(wrap);
  const toggle = wrap.querySelector(".accessibility-toggle"),
    panel = wrap.querySelector("section"),
    controls = [...panel.querySelectorAll("input,select")],
    root = document.documentElement;
  const close = (focus = true) => {
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Apri Accessibilità");
    if (focus) toggle.focus();
  };
  toggle.onclick = () => {
    if (!panel.hidden) {
      close();
      return;
    }
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Chiudi Accessibilità");
    panel.querySelector("button").focus();
  };
  panel.querySelector("button").onclick = () => close();
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    },
    true,
  );
  document.addEventListener("pointerdown", (e) => {
    if (!panel.hidden && !wrap.contains(e.target)) close(false);
  });
  const apply = (announce = false) => {
    root.dataset.textSize = panel.querySelector("#a11y-size").value;
    root.dataset.photoTone = panel.querySelector("#a11y-tone").value;
    for (const key of Object.keys(options))
      root.classList.toggle(
        "a11y-" + key,
        panel.querySelector("#a11y-" + key).checked,
      );
    const prefs = Object.fromEntries(
      controls.map((el) => [
        el.id,
        el.type === "checkbox" ? el.checked : el.value,
      ]),
    );
    let saved = true;
    try {
      localStorage.setItem("newexp-accessibility", JSON.stringify(prefs));
    } catch {
      saved = false;
    }
    if (announce)
      panel.querySelector(".a11y-status").textContent = saved
        ? "Preferenze salvate su questo browser."
        : "Preferenze applicate per questa visita. Il browser non consente di salvarle.";
  };
  try {
    const prefs = JSON.parse(
      localStorage.getItem("newexp-accessibility") || "{}",
    );
    if (prefs && typeof prefs === "object")
      for (const el of controls) {
        const value = prefs[el.id];
        if (el.type === "checkbox") el.checked = value === true;
        else if ([...el.options].some((o) => o.value === value))
          el.value = value;
      }
  } catch {}
  panel.addEventListener("change", () => apply(true));
  panel.querySelector(".a11y-reset").onclick = () => {
    for (const el of controls) {
      if (el.type === "checkbox") el.checked = false;
      else el.selectedIndex = 0;
    }
    apply(true);
    panel.querySelector(".a11y-status").textContent +=
      " Impostazioni standard ripristinate.";
  };
  apply();
}
installAccessibility();
