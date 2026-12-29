function resetStage(active){
  try{
    if(active===undefined)return sessionStorage.getItem("newexp-recovery")==="code";
    if(active)sessionStorage.setItem("newexp-recovery","code");
    else sessionStorage.removeItem("newexp-recovery");
  }catch{return false}
}
let routeVersion = 0;
async function route() {
  window.currentMap?.remove();
  window.currentMap = null;
  const version = ++routeVersion;
  modal.close();
  const hash = location.hash.slice(1);
  const [root, page, id] = hash.split("/");
  state.demo = root === "demo";
  if (!root || ["story", "discover", "club"].includes(root)) {
    showHome(root);
    return;
  }
  window.scrollTo(0, 0);
  if(root==="recover"){
    document.title="Recupero account · New Experiences";
    app.innerHTML=auth(root,null,resetStage()?2:1);
    return;
  }
  if (root === "login" || root === "access") {
    document.title =
      (root === "login" ? "Accedi" : "Invito") + " · New Experiences";
    app.innerHTML = auth(root);
    return;
  }
  app.innerHTML =
    '<main id="main" class="loading" role="status">Stiamo preparando il tuo spazio…</main>';
  try {
    if (!state.ready && !state.demo) {
      const s = await api("session");
      Object.assign(state, s);
      state.ready = true;
    }
    if (version !== routeVersion) return;
    if (root === "invite") {
      const i = await api("invite-info", { token: page });
      if (version === routeVersion) app.innerHTML = auth("invite", i);
      return;
    }
    if (root !== "app" && root !== "demo") {
      location.hash = "";
      return;
    }
    if (!state.demo && !state.user) {
      location.hash = "login";
      return;
    }
    document.title =
      (state.demo ? "Demo" : "Il tuo spazio") + " — New Experiences";
    let content;
    if (!page || page === "trips") {
      state.trips = state.demo
        ? structuredClone(demoTrips)
        : await api("trips");
      content = page === "trips" ? tripsPage() : dashboard();
    } else if (page === "trip") {
      state.trip = state.demo
        ? structuredClone(demoTrips.find((t) => t.id === id))
        : await api("trip", null, { id });
      if (!state.trip) throw Error("Viaggio non trovato.");
      content = detail(state.trip);
    } else if (page === "invitations")
      content = invitationsPage(state.demo ? [] : await api("invitations"));
    else if (page === "settings") content = settings();
    else if (page === "admin" && !state.demo && state.user.role === "admin")
      content = adminPage(await api("admin"));
    else {
      location.hash = href("");
      return;
    }
    if (version === routeVersion) {
      app.innerHTML = content;
      if (page === "trip") {
        await loadMap();
        if (version === routeVersion) initTripMap(state.trip);
      }
    }
  } catch (e) {
    if (version === routeVersion)
      app.innerHTML = `<main id="main" class="container section"><div class="empty">${icon("compass")}<h2>Facciamo una piccola sosta.</h2><p>${escape(e.message)}</p><a class="btn" href="#">Torna alla home ${icon("arrow")}</a></div></main>`;
  }
}
document.addEventListener("click", async (event) => {
  if (event.target.closest(".skip")) {
    event.preventDefault();
    const main = $("#main");
    main?.setAttribute("tabindex", "-1");
    main?.focus();
    main?.scrollIntoView();
    return;
  }
  const scroll = event.target.closest("[data-scroll]");
  if (scroll) {
    event.preventDefault();
    document
      .getElementById(scroll.dataset.scroll)
      ?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const b = event.target.closest("[data-action]");
  if (!b) return;
  const action = b.dataset.action;
  try {
    if (action === "dismiss-invite-tip") {
      b.disabled = true;
      try {
        if (state.demo) {
          demoInviteTipDismissed = true;
          try {
            localStorage.setItem("newexp-demo-invite-tip-dismissed", "1");
          } catch {}
        } else {
          await api("dismiss-invite-tip", {});
          state.user.invite_tip_dismissed = true;
        }
        const box = b.closest(".invite-box");
        document.querySelector(".side-nav a.active")?.focus();
        box?.classList.add("is-dismissed");
        box?.setAttribute("inert", "");
        box?.setAttribute("aria-hidden", "true");
        toast("Consiglio nascosto. Non verrà più mostrato.");
      } finally {
        b.disabled = false;
      }
      return;
    }
    if(action==="restart-reset"){
      resetStage(false);
      await route();return;
    }
    if (action === "send-code") {
      const form = b.closest("form"),
        email = form.elements.email,
        status = form.querySelector(".code-status");
      if (!email.reportValidity()) return;
      b.disabled = true;
      try {
        await api("verification-code", {
          email: email.value,
          token: location.hash.split("/")[1],
        });
        status.textContent =
          "Codice inviato a " +
          email.value +
          ". Controlla anche la posta indesiderata.";
        b.textContent = "Invia un nuovo codice";
        form.elements.code.focus();
      } catch (error) {
        status.textContent = error.message;
      } finally {
        b.disabled = false;
      }
      return;
    }
    if (action === "close") {
      modal.close();
      return;
    }
    if (action === "privacy") {
      openModal(
        "Il tuo spazio resta tuo.",
        "Informativa per la fase di anteprima",
        `<div class="privacy-text"><h3>Chi gestisce la piattaforma</h3><p>Per domande e richieste sui dati: <a href="mailto:PUBLIC_CONTACT">PUBLIC_CONTACT</a>.</p><h3>Quali dati utilizziamo</h3><p>Nome, email, password protetta da hash, inviti, viaggi, tappe e note servono a fornire lo spazio personale richiesto. Conserviamo inoltre eventi di gestione e contatori temporanei per proteggere gli accessi. Non sono presenti pubblicità o strumenti di tracciamento analitico.</p><h3>Dove e con chi</h3><p>I dati sono conservati nel database PostgreSQL del gestore. Immagini e mappe sono richieste a servizi esterni che ricevono l’indirizzo IP. I termini dei suggerimenti geografici vengono trasmessi a Google Maps. I tuoi viaggi sono visibili solo a te e agli account con cui li condividi. L’amministratore può gestire membri e inviti.</p><h3>Cookie e conservazione</h3><p>Usiamo un cookie tecnico di sessione per autenticazione e sicurezza. I dati dell’account e dei viaggi restano disponibili finché necessari al servizio o fino alla tua richiesta di cancellazione; i link di invito scadono dopo 7 giorni. I contatori di sicurezza hanno una finestra di 30 minuti.</p><p>Per il recupero della password conserviamo la firma protetta del codice, gli orari, i tentativi e l’esito. I record più vecchi di sette giorni vengono eliminati alla richiesta successiva.</p><h3>Le tue richieste</h3><p>Puoi modificare il profilo, eliminare i tuoi viaggi e stamparli o salvarli in PDF. Per accesso, rettifica, cancellazione dell’account o esportazione completa, scrivi al contatto indicato. La base del trattamento è l’erogazione del servizio richiesto e la sicurezza della piattaforma. Puoi rivolgerti all’autorità di controllo competente.</p></div>`,
      );
      return;
    }
    if (action === "pin-trip") {
      event.preventDefault();
      const t = { id: b.dataset.id };
      const pinned = b.getAttribute("aria-pressed") !== "true";
      b.disabled = true;
      try {
        if (state.demo) {
          if (pinned && demoPins.length >= 3)
            throw Error(
              "Hai già fissato 3 viaggi. Rimuovine uno per fare spazio a un nuovo ricordo.",
            );
          demoPins = pinned
            ? [...demoPins, String(t.id)]
            : demoPins.filter((id) => id !== String(t.id));
          try {
            sessionStorage.setItem(
              "newexp-demo-pins",
              JSON.stringify(demoPins),
            );
          } catch {}
        } else await api("favorite", { id: t.id, pinned });
        await route();
        toast(
          pinned
            ? "Un posto nel cuore: viaggio fissato in Panoramica."
            : "Viaggio rimosso dalla Panoramica.",
        );
        document
          .querySelector(
            `[data-action="pin-trip"][data-id="${CSS.escape(String(t.id))}"]`,
          )
          ?.focus();
      } finally {
        b.disabled = false;
      }
      return;
    }
    if (action === "print") {
      const search = $("#find-step");
      if (search) {
        search.value = "";
        search.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const photo = document.querySelector(".trip-cover>img");
      b.disabled = true;
      try {
        if (photo) await photo.decode().catch(() => {});
        window.print();
      } catch {
        toast("La copertina sta ancora caricando. Riprova tra un momento.");
      } finally {
        b.disabled = false;
      }
      return;
    }
    if (action === "filter") {
      state.limit = 12;
      state.filter = b.dataset.value;
      document.querySelectorAll('[data-action="filter"]').forEach((el) => {
        el.classList.toggle("active", el.dataset.value === state.filter);
        el.setAttribute(
          "aria-pressed",
          String(el.dataset.value === state.filter),
        );
      });
      $("#trip-grid").innerHTML = tripList();
      return;
    }
    if (action === "logout") {
      if (!state.demo) {
        await ensureSession();
        const r = await api("logout", {});
        state.csrf = r.csrf;
        state.user = null;
        state.trips = [];
        state.trip = null;
        state.search = "";
        state.filter = "all";
        modal.replaceChildren();
      }
      location.hash = "";
      return;
    }
    if (state.demo) {
      demoGate();
      return;
    }
    if (action === "new-trip") tripForm();
    if (action === "edit-trip") tripForm(state.trip);
    if (action === "new-entry") entryForm();
    if (action === "note-after") {
      const anchor = state.trip.entries.find(
        (e) => String(e.id) === b.dataset.id,
      );
      entryForm({
        kind: "note",
        day: anchor.day,
        time: anchor.time,
        metadata: { after_entry_id: String(anchor.id) },
      });
    }
    if (action === "companions") companionsForm();
    if (action === "edit-entry")
      entryForm(state.trip.entries.find((e) => String(e.id) === b.dataset.id));
    if (action === "invite" || action === "share") emailForm(action);
    if (action === "delete-trip")
      confirmAction(
        "Salutiamo questo viaggio?",
        "Il viaggio e tutte le sue tappe saranno eliminati definitivamente.",
        "delete-trip",
        { id: state.trip.id },
      );
    if (action === "delete-entry")
      confirmAction(
        "Eliminare questa tappa?",
        "La tappa sarà rimossa dal tuo itinerario.",
        "delete-entry",
        { id: b.dataset.id, trip_id: state.trip.id },
      );
    if (action === "unshare")
      confirmAction(
        "Rimuovere questo compagno?",
        "Questa persona non potrà più consultare il viaggio.",
        "unshare",
        { user_id: b.dataset.id, trip_id: state.trip.id },
      );
    if (action === "revoke" || action === "admin-revoke")
      confirmAction(
        "Revocare questo invito?",
        "Il link personale non potrà più essere utilizzato.",
        action,
        { id: b.dataset.id },
      );
    if (action === "admin-user")
      confirmAction(
        b.dataset.active === "1"
          ? "Riattivare questo membro?"
          : "Sospendere questo membro?",
        b.dataset.active === "1"
          ? "Il membro potrà nuovamente accedere."
          : "Il membro perderà l’accesso anche nelle sessioni già aperte.",
        "admin-user",
        { id: b.dataset.id, active: b.dataset.active === "1" },
      );
    if (action === "copy") {
      const input = $("#invite-url");
      try {
        await navigator.clipboard.writeText(input.value);
        toast("Link copiato. Pronto per essere condiviso.");
      } catch {
        input.select();
        toast("Seleziona e copia il link con Ctrl+C.");
      }
    }
  } catch (e) {
    toast(e.message);
  }
});
async function ensureSession() {
  if (!state.ready) {
    Object.assign(state, await api("session"));
    state.ready = true;
  }
}
document.addEventListener("submit", async (event) => {
  const form = event.target.closest("[data-form]");
  if (!form) return;
  event.preventDefault();
  const type = form.dataset.form,
    data = Object.fromEntries(new FormData(form));
  const error = $(".form-error", form),
    button = $('button[type="submit"], button:not([type])', form);
  if (error) error.textContent = "";
  if(type==="password" && data.password!==data.confirm_password){
    error.textContent="Le password non coincidono.";form.elements.confirm_password.focus();return;
  }
  if (type === "access") {
    const token = data.link.match(/(?:#invite\/)?([a-f0-9]{64})\s*$/i)?.[1];
    if (token) location.hash = "invite/" + token;
    else error.textContent = "Incolla il link completo ricevuto da un membro.";
    return;
  }
  if (state.demo) {
    demoGate();
    return;
  }
  if (form.dataset.busy) return;
  form.dataset.busy = "1";
  if (button) button.disabled = true;
  try {
    await ensureSession();
    if (type === "register") data.token = location.hash.split("/")[1];
    if (type === "share" || type === "companions") data.trip_id = state.trip.id;
    const result = await api(type, data);
    if(type==="recover"||type==="verify-reset"){
      const next=type==="recover"?2:3;
      if(next===2)resetStage(true);
      else resetStage(false);
      if(form.isConnected){
        app.innerHTML=auth("recover",null,next);
        const title=$("h1",app);title.tabIndex=-1;title.focus();
      }
      return;
    }
    if (type === "login" || type === "register") {
      resetStage(false);
      if(result.activated)toast("Password attivata. Puoi cambiarla dal Profilo.");
      Object.assign(state, result);
      location.hash = "app";
      return;
    }
    if (type === "save-trip") {
      modal.close();
      toast("Il viaggio è pronto. Aggiungiamo le tappe?");
      if (location.hash === href("trip/" + result.id)) await route();
      else location.hash = href("trip/" + result.id);
      return;
    }
    if (type === "invite") {
      openModal(
        "Un invito. Tante possibilità.",
        "Il link sarà utilizzabile una sola volta, per 7 giorni.",
        `<div class="notice">${data.email ? `Riservato a <strong>${escape(data.email)}</strong>.` : "Chi apre il link sceglierà la propria email alla registrazione."} ${result.email_delivery === "sent" ? "Email di invito inviata. Puoi anche copiare il link qui sotto." : result.email_delivery === "failed" ? "Invito creato, ma non siamo riusciti a inviare l’email. Copia e condividi il link qui sotto: non serve creare un altro invito." : "Copia e condividi personalmente questo link."}</div><label for="invite-url">Il link personale</label><div class="copy-box"><input id="invite-url" readonly value="${escape(result.url)}"><button class="btn small" data-action="copy">${icon("copy")}Copia</button></div><p class="form-hint">Per sicurezza, il link completo viene mostrato solo adesso.</p><div class="modal-actions"><button class="btn outline" data-action="close">Fatto</button></div>`,
      );
      return;
    }
    if (type === "profile") {
      state.user = result.user;
      toast("Profilo aggiornato.");
      await route();
      return;
    }
    if (type === "password") {
      form.reset();
      toast("Password aggiornata.");
      return;
    }
    modal.close();
    toast(
      type === "share"
        ? "Viaggio condiviso."
        : type === "companions"
          ? "Compagni aggiornati."
          : "Tappa salvata.",
    );
    await route();
  } catch (e) {
    if (error) error.textContent = e.message;
    else toast(e.message);
  } finally {
    delete form.dataset.busy;
    if (button) button.disabled = false;
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search") {
    state.limit = 12;
    state.search = e.target.value;
    $("#trip-grid").innerHTML = tripList();
  }
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
});
modal.addEventListener("close", () => {
  if (
    $("#invite-url", modal) &&
    /^#app\/(invitations|admin)$/.test(location.hash)
  ) {
    modal.innerHTML = "";
    route();
  }
});
window.addEventListener("hashchange", route);
let mapReady;
function loadMap() {
  if (!mapReady) {
    const script = (src) =>
      new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "assets/" + src + ".js";
        s.onload = resolve;
        s.onerror = reject;
        document.head.append(s);
      });
    mapReady = script("leaflet")
      .then(() => script("leaflet.markercluster"))
      .catch(() => {
        mapReady = null;
        toast("Mappa non disponibile. Puoi consultare le tappe.");
      });
  }
  return mapReady;
}
state.limit = 12;
route();

// Both versions edit the same records. Refresh only if the visible data changed.
let checkingTrips=false,lastCheck=0;
async function syncOnReturn(){
 const [root,page,id]=location.hash.slice(1).split("/");
 const current=routeVersion;
 const detailView=page==="trip";
 const skip=()=>document.hidden||modal.open||root!=="app"||!state.user||current!==routeVersion||!$(".workspace")||document.activeElement?.matches("input,textarea,select")||$(".leaflet-popup,.map-fullscreen");
 if(checkingTrips||skip()||(!detailView&&page&&page!=="trips")||Date.now()-lastCheck<700)return;
 checkingTrips=true;lastCheck=Date.now();
 try{
  const fresh=detailView?await api("trip",null,{id}):await api("trips");
  if(skip()||JSON.stringify(fresh)===JSON.stringify(detailView?state.trip:state.trips))return;
  const y=scrollY;
  if(detailView){
   window.currentMap?.remove();window.currentMap=null;
   state.trip=fresh;app.innerHTML=detail(fresh);
   await loadMap();if(current!==routeVersion)return;
   initTripMap(fresh);
  }else{
   state.trips=fresh;app.innerHTML=page?tripsPage():dashboard();
  }
  window.scrollTo(0,y);
  toast("Viaggi aggiornati.");
 }catch(e){
  if(skip())return;
  if(e.status===404&&detailView){location.hash="app/trips";return}
  toast(e.message)
 }finally{checkingTrips=false}
}
window.addEventListener("focus",syncOnReturn);
window.addEventListener("pageshow",e=>{if(e.persisted)syncOnReturn()});
document.addEventListener("visibilitychange",syncOnReturn);
