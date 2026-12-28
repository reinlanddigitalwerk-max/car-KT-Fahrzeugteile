/* KT-Fahrzeugteile GmbH – Interaktionen */
(() => {
  "use strict";

  const WHATSAPP = "491725187388";
  const $ = (s, el = document) => el.querySelector(s);

  /* ---------- Icons (Linien-Stil) ---------- */
  const ICON = {
    brake: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3a9 9 0 0 1 9 9h-4"/><circle cx="8" cy="8" r=".6"/><circle cx="16" cy="16" r=".6"/><circle cx="8" cy="16" r=".6"/>',
    engine: '<path d="M4 10h2V8h4V6h5v2h2l2 3h2v5h-2l-2 2H8l-2-2H4z"/><path d="M9 12h5"/>',
    filter: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 5v14M12 5v14M16 5v14"/>',
    light: '<path d="M14 6c-4 0-7 2.7-7 6s3 6 7 6c1.5 0 2-1 2-6s-.5-6-2-6Z"/><path d="M3 8h3M2.5 12H6M3 16h3M18 9l3-1M18 15l3 1"/>',
    suspension: '<path d="M12 2v4M12 18v4"/><rect x="9" y="6" width="6" height="3" rx="1"/><rect x="9" y="15" width="6" height="3" rx="1"/><path d="M8 10.5l8 1.5-8 1.5 8 1.5"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 7v2M12 15v2M7 12h2M15 12h2"/>',
    clutch: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.9 2.9M15.5 15.5l2.9 2.9M18.4 5.6l-2.9 2.9M8.5 15.5l-2.9 2.9"/>',
    electric: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  };
  const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

  /* ---------- Sprachen (DE · EN · TR · AR) ----------
     Texte stehen in js/i18n.js. Gewählte Sprache wird im Browser gemerkt;
     ?lang=xx in der Adresse geht vor. Arabisch schaltet auf rechts-nach-links. */
  const I18N = window.KT_I18N || { de: {} };
  const CATS_T = window.KT_CATS || {};
  const PARTS_T = window.KT_PARTS || {};
  const LANGS = ["de", "en", "tr", "ar"];
  const LANG_NAMES = { de: "Deutsch", en: "English", tr: "Türkçe", ar: "العربية" };
  const store = {
    get() { try { return localStorage.getItem("kt-lang"); } catch (_) { return null; } },
    set(v) { try { localStorage.setItem("kt-lang", v); } catch (_) {} },
  };
  const pickLang = () => {
    const q = new URLSearchParams(location.search).get("lang");
    if (q && LANGS.includes(q)) return q;
    const saved = store.get();
    if (saved && LANGS.includes(saved)) return saved;
    return "de";
  };
  let lang = pickLang();
  const t = (key, vars) => {
    let s = (I18N[lang] && I18N[lang][key]) ?? I18N.de[key] ?? key;
    if (vars) for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
    return s;
  };
  const langListeners = [];
  const onLang = (fn) => langListeners.push(fn);

  function applyLang(next) {
    lang = LANGS.includes(next) ? next : "de";
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = t("meta.title");
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      el.dataset.i18nAttr.split(",").forEach((pair) => {
        const [attr, key] = pair.split(":").map((x) => x.trim());
        if (attr && key) el.setAttribute(attr, t(key));
      });
    });
    langListeners.forEach((fn) => fn(lang));
  }

  // Sprachmenü im Header
  const langBtn = $("#langBtn"), langMenu = $("#langMenu"), langCode = $("#langCode");
  if (langBtn && langMenu) {
    const items = [...langMenu.querySelectorAll("[data-lang]")];
    const syncMenu = () => {
      langCode.textContent = lang.toUpperCase();
      langBtn.setAttribute("aria-label", `${t("lang.label")}: ${LANG_NAMES[lang]}`);
      items.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.lang === lang)));
    };
    const openMenu = (open) => {
      langMenu.hidden = !open;
      langBtn.setAttribute("aria-expanded", String(open));
      if (open) (items.find((b) => b.dataset.lang === lang) || items[0]).focus();
    };
    langBtn.addEventListener("click", () => openMenu(langMenu.hidden));
    items.forEach((b, i) => {
      b.addEventListener("click", () => { store.set(b.dataset.lang); applyLang(b.dataset.lang); openMenu(false); langBtn.focus(); });
      b.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (d) { e.preventDefault(); items[(i + d + items.length) % items.length].focus(); }
      });
    });
    document.addEventListener("click", (e) => { if (!langMenu.hidden && !e.target.closest("#lang")) openMenu(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !langMenu.hidden) { openMenu(false); langBtn.focus(); } });
    onLang(syncMenu);
  }

  /* ---------- Kategorien (Kacheln) ---------- */
  const CAT_ICONS = { brake: "brake", engine: "engine", filter: "filter", light: "light", suspension: "suspension", wheel: "wheel", clutch: "clutch", electric: "electric" };
  const CAT_IDS = Object.keys(CAT_ICONS);
  const catName = (id) => ((CATS_T[lang] || CATS_T.de || {})[id] || [id])[0];
  const catDesc = (id) => ((CATS_T[lang] || CATS_T.de || {})[id] || ["", ""])[1];
  const partsOf = (id) => ((PARTS_T[lang] || PARTS_T.de || {})[id] || []);
  const cats = $("#cats");
  const CAT_ON = new Set(["light", "brake"]);   // Kategorien mit zweitem Bild (Scheinwerfer an / Scheibe glüht)
  const renderCats = () => {
    if (!cats) return;
    const shown = cats.children.length > 0;
    cats.innerHTML = CAT_IDS.map((id) => `
      <a class="cat cat--img cat--${id} reveal${shown ? " is-in" : ""}" href="#teilefinder" data-cat="${id}">
        <img class="cat__bg" src="assets/img/cat-${id}.jpg" alt="" width="1200" height="900" loading="lazy">${CAT_ON.has(id) ? `
        <img class="cat__bg cat__bg--on" src="assets/img/cat-${id}-on.jpg" alt="" width="1200" height="900" loading="lazy">` : ""}
        <span class="cat__fx" aria-hidden="true"></span>
        <span class="cat__text">
          <h3>${catName(id)}</h3>
          <p>${catDesc(id)}</p>
        </span>
      </a>`).join("");
    // Touch-Geräte haben kein Hover: dort spielt die Bewegung, sobald die Kachel mittig im Bild ist
    if ("IntersectionObserver" in window && window.matchMedia("(hover: none)").matches) {
      const io = new IntersectionObserver((entries) => entries.forEach((en) =>
        en.target.classList.toggle("is-lit", en.isIntersecting)), { rootMargin: "-30% 0px -30% 0px" });
      cats.querySelectorAll(".cat").forEach((c) => io.observe(c));
    }
  };
  onLang(renderCats);

  /* ---------- Hersteller-Laufband (Teile-Marken, läuft gegenläufig zum Automarken-Band) ---------- */
  const SUPPLIERS = [
    ["ate", "ATE", 38], ["bosch", "Bosch", 28], ["sachs", "Sachs", 38], ["febi", "febi bilstein", 40], ["hella", "Hella", 36],
    ["mann-filter", "MANN-FILTER", 36], ["brembo", "Brembo", 28], ["meyle", "Meyle", 30], ["continental", "Continental", 28],
    ["valeo", "Valeo", 32], ["denso", "Denso", 24], ["trw", "TRW", 26], ["skf", "SKF", 24], ["castrol", "Castrol", 30],
    ["osram", "Osram", 26], ["zf", "ZF", 38],
  ];
  // Automarken: Logos aus car-brand-logos (MIT) und car-logos-dataset (MIT); Marken gehören ihren Inhabern
  const CARS = [
    ["volkswagen.svg", "Volkswagen", 46], ["audi.svg", "Audi", 32], ["bmw.svg", "BMW", 48], ["mercedes-benz.svg", "Mercedes-Benz", 48],
    ["opel.svg", "Opel", 44], ["ford.webp", "Ford", 36], ["skoda.svg", "Škoda", 48], ["seat.svg", "Seat", 46],
    ["renault.svg", "Renault", 48], ["peugeot.webp", "Peugeot", 50], ["toyota.svg", "Toyota", 38], ["hyundai.svg", "Hyundai", 34],
    ["kia.svg", "Kia", 34], ["fiat.svg", "Fiat", 48], ["volvo.svg", "Volvo", 48], ["dacia.webp", "Dacia", 34],
  ];
  const logoStrip = (el, dir, list) => {
    if (!el) return;
    const row = (hidden) => list.map(([file, name, h]) =>
      `<img class="sup-logo" src="assets/img/${dir}/${file}" alt="${hidden ? "" : name}" title="${name}" style="--h:${h}px" decoding="async"${hidden ? ' aria-hidden="true"' : ""}>`).join("");
    el.innerHTML = row(false) + row(true);   // doppelt für das nahtlose Laufband
  };
  logoStrip($("#suppliersTrack"), "suppliers", SUPPLIERS.map(([id, name, h]) => [`${id}.svg`, name, h]));
  logoStrip($("#brandsTrack"), "cars", CARS);

  /* ---------- Hero-Video ----------
     Spielt einmal durch, geht kurz aus und startet von selbst neu.
     Sobald man wegscrollt (weniger als die Hälfte sichtbar), pausiert es –
     das spart Akku und hält die Seite flüssig. Pause-Knopf (WCAG 2.2.2),
     bei „Bewegung reduzieren“ nur das Standbild. */
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const heroEl = $(".hero"), frame = $(".hero__frame");
  const video = $("#heroVideo"), vToggle = $("#heroToggle");
  // Kurze, schnelle KT-Wiederholung bei jedem Neustart des Films
  let replayTimers = [];
  function replayIntro() {
    if (!heroEl || reduce) return;
    replayTimers.forEach(clearTimeout);
    heroEl.classList.remove("intro-done", "kts-out", "kts-on", "kts-run");
    heroEl.classList.add("kts-fast");
    void heroEl.offsetWidth;
    heroEl.classList.add("kts-run");
    replayTimers = [
      setTimeout(() => heroEl.classList.add("kts-on"), 450),
      setTimeout(() => heroEl.classList.add("kts-out"), 1000),
      setTimeout(() => heroEl.classList.add("intro-done"), 1400),
    ];
  }

  if (video && vToggle && frame) {
    let userPaused = reduce, inView = true, restartTimer;
    const setState = (paused) => {
      vToggle.setAttribute("aria-pressed", String(paused));
      vToggle.setAttribute("aria-label", paused ? t("video.play") : t("video.pause"));
    };
    // Beim Zurückscrollen genau dort weiter, wo der Film angehalten hat
    let lastTime = 0;
    video.addEventListener("pause", () => { if (!video.ended) lastTime = video.currentTime; });
    const play = () => {
      if (userPaused || !inView || frame.classList.contains("is-off")) return;
      if (lastTime > 0 && video.currentTime < lastTime - 0.25) video.currentTime = lastTime;
      const p = video.play(); if (p && p.catch) p.catch(() => setState(true));
    };
    onLang(() => setState(vToggle.getAttribute("aria-pressed") === "true"));
    if (reduce) { video.removeAttribute("autoplay"); video.pause(); setState(true); }
    else play();                                   // sofort losfahren

    video.addEventListener("ended", () => {
      frame.classList.add("is-off");                 // Bild und KT gehen aus
      clearTimeout(restartTimer);
      restartTimer = setTimeout(() => {
        video.currentTime = 0;
        lastTime = 0;
        frame.classList.remove("is-off");            // und wieder an
        replayIntro();                               // KT kurz und schnell
        play();
      }, 500);                                     // nach einer halben Sekunde fährt das Auto wieder
    });
    vToggle.addEventListener("click", () => {
      userPaused = !video.paused || frame.classList.contains("is-off") ? true : false;
      if (userPaused) { video.pause(); clearTimeout(restartTimer); frame.classList.remove("is-off"); }
      else play();
      setState(userPaused);
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => {
        inView = en.intersectionRatio >= 0.5;
        if (inView) play(); else video.pause();
      }, { threshold: [0, 0.5, 1] }).observe(frame);
    }
  }

  /* ---------- Intro ----------
     Sofort: drei KT an der Stelle des Textes, schnell nacheinander
     gezündet wie Xenon. Nach ~2 s gehen sie aus, der Film läuft weiter,
     danach erscheint der Text. Nur beim ersten Aufruf. */
  if (heroEl) {
    if (reduce) heroEl.classList.add("kts-out", "intro-done");
    else {
      heroEl.classList.add("kts-run");
      setTimeout(() => heroEl.classList.add("kts-on"), 700);
      setTimeout(() => heroEl.classList.add("kts-out"), 1400);
      setTimeout(() => heroEl.classList.add("intro-done"), 1900);
    }
  }

  /* ---------- Mobiles Menü ---------- */
  const burger = $("#burger"), nav = $("#nav");
  if (burger && nav) {
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? t("menu.close") : t("menu.open"));
    });
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); }
    });
  }

  /* ---------- Seiten: jeder Bereich ist eine eigene Seite ----------
     Wechsel über Menü, Links, Weiter/Zurück, Browser-Zurück oder Weiterscrollen
     am Seitenende. Die neue Seite schiebt sich über die alte (bei Arabisch gespiegelt). */
  const VIEWS = [["start", "nav.home"], ["teilefinder", "finder.kicker"], ["kategorien", "nav.cats"], ["service", "nav.service"], ["einblicke", "gal.kicker"], ["kontakt", "nav.contact"]];
  const viewIdx = (id) => VIEWS.findIndex(([v]) => v === id);
  const viewEl = Object.fromEntries(VIEWS.map(([id]) => [id, $(`.view[data-view="${id}"]`)]));
  const viewOf = (hash) => { const id = (hash || "").replace(/^#/, ""); return !id || id === "top" ? "start" : id === "marken" ? "service" : viewEl[id] ? id : null; };
  let view = "start", moving = false, queued = null, restUntil = 0;
  const jump = (y) => window.scrollTo({ top: y, left: 0, behavior: "instant" });
  const hist = (fn, state, id) => { try { history[fn](state, "", id === "start" ? location.pathname + location.search : "#" + id); } catch (_) {} };

  // Restschwung vom Mausrad soll die neue Seite nicht gleich verschieben
  const stopWheel = (e) => { if (e.cancelable && !e.ctrlKey) e.preventDefault(); };
  const holdWheel = (on) => window[on ? "addEventListener" : "removeEventListener"]("wheel", stopWheel, { passive: false });

  // Bilder der Nachbarseiten vorab laden, damit beim Wechsel nichts nachploppt
  const warm = (id) => viewEl[id] && viewEl[id].querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = "eager"; });
  const warmNear = () => setTimeout(() => [1, -1].forEach((d) => { const n = VIEWS[viewIdx(view) + d]; if (n) warm(n[0]); }), 1200);

  const syncView = () => {
    document.querySelectorAll(".nav a, .footer__nav a").forEach((a) => {
      const on = viewOf(a.getAttribute("href")) === view;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = view === "start" ? t("meta.title") : `${t(VIEWS[viewIdx(view)][1])} – KT-Fahrzeugteile GmbH`;
  };

  function showView(id, { push = true, y = 0, focus = true } = {}) {
    if (!viewEl[id]) return;
    if (moving) { queued = [id, { push, y, focus }]; return; }
    if (id === view) { window.scrollTo({ top: y, behavior: reduce ? "instant" : "smooth" }); return; }
    const from = viewEl[view], to = viewEl[id], fwd = viewIdx(id) > viewIdx(view);
    if (push) { hist("replaceState", { y: window.scrollY }, view); hist("pushState", { y: 0 }, id); }
    warm(id);
    const top = from.getBoundingClientRect().top;
    view = id; moving = true; holdWheel(true);
    syncView();
    const done = () => {
      from.classList.remove("is-on", "is-leaving"); from.style.top = ""; from.inert = false;
      to.classList.remove("is-entering");
      moving = false; restUntil = performance.now() + 500;
      setTimeout(() => { if (!moving) holdWheel(false); }, 350);
      if (focus) { const h = to.querySelector("h1, h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
      warmNear();
      if (queued) { const q = queued; queued = null; if (q[0] !== view) showView(...q); }
    };
    to.classList.add("is-on");
    if (reduce || !to.animate) { from.classList.remove("is-on"); jump(y); done(); return; }
    from.classList.add("is-leaving"); from.style.top = `${top}px`; from.inert = true;
    to.classList.add("is-entering");
    jump(y);
    // vorwärts: neue Seite schiebt sich darüber · zurück: alte Seite gibt die vorige wieder frei
    const s = document.documentElement.dir === "rtl" ? -1 : 1, opt = { duration: 720, easing: "cubic-bezier(.6,.05,.15,1)", fill: "both" };
    const under = [{ transform: `translateX(${-30 * s}%)`, filter: "brightness(.35)" }, { transform: "none", filter: "brightness(1)" }];
    const over = [{ transform: `translateX(${100 * s}%)` }, { transform: "none" }];
    from.style.zIndex = fwd ? 1 : 3; to.style.zIndex = fwd ? 3 : 1;
    const a = from.animate(fwd ? [...under].reverse() : [...over].reverse(), opt), b = to.animate(fwd ? over : under, opt);
    Promise.all([a.finished, b.finished]).catch(() => {}).then(() => { done(); a.cancel(); b.cancel(); from.style.zIndex = to.style.zIndex = ""; });
  }

  // Weiter/Zurück am Ende jeder Seite
  VIEWS.forEach(([id], i) => {
    const link = (n, dir) => n ? `<a class="pager__a pager__a--${dir}" href="#${n[0] === "start" ? "top" : n[0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg><span><small data-i18n="pager.${dir}"></small><b data-i18n="${n[1]}"></b></span></a>` : "";
    viewEl[id].insertAdjacentHTML("beforeend", `<nav class="pager container" data-i18n-attr="aria-label:pager.label">${link(VIEWS[i - 1], "prev")}${link(VIEWS[i + 1], "next")}</nav>`);
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.dataset.cat || a.dataset.social || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const id = viewOf(a.getAttribute("href"));
    if (id) showView(id);
  });
  document.addEventListener("pointerover", (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); const id = a && viewOf(a.getAttribute("href")); if (id) warm(id); });
  window.addEventListener("popstate", (e) => showView(viewOf(location.hash) || view, { push: false, y: (e.state && e.state.y) || 0 }));

  // Am Seitenende weiterscrollen = nächste Seite, ganz oben hochscrollen = vorige Seite
  const atEnd = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const step = (d) => { const n = VIEWS[viewIdx(view) + d]; if (n) showView(n[0]); };
  const blocked = (el) => moving || performance.now() < restUntil || $("dialog[open]") || (el.closest && el.closest("select, .lang__menu, .nav.is-open"));
  let acc = 0, armed = 0, lastWheel = 0;
  window.addEventListener("wheel", (e) => {
    const now = performance.now(), fresh = now - lastWheel > 160, d = Math.sign(e.deltaY);
    lastWheel = now;
    if (blocked(e.target) || e.ctrlKey || !d || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { armed = 0; return; }
    const at = d > 0 ? atEnd() : window.scrollY <= 1;
    if (!at) { armed = 0; acc = 0; return; }
    if (armed !== d) { if (!fresh) return; armed = d; acc = 0; }   // Schwung vom Scrollen zählt nicht, erst neu ansetzen
    acc += Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1);
    if (acc >= 220) { armed = 0; acc = 0; setTimeout(() => step(d), 0); }
  }, { passive: true });
  let touch0 = null;
  window.addEventListener("touchstart", (e) => {
    touch0 = e.touches.length === 1 && atEnd() && !blocked(e.target) && !e.target.closest(".mapview, .finder__cats") ? [e.touches[0].clientX, e.touches[0].clientY] : null;
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (!touch0) return;
    const dx = e.changedTouches[0].clientX - touch0[0], dy = touch0[1] - e.changedTouches[0].clientY; touch0 = null;
    if (dy > 90 && dy > Math.abs(dx) * 1.5 && atEnd()) step(1);
  }, { passive: true });

  // Direkter Aufruf, z. B. …/#kontakt
  try { history.scrollRestoration = "manual"; } catch (_) {}
  { const id = viewOf(location.hash) || "start";
    if (id !== "start") { viewEl.start.classList.remove("is-on"); viewEl[id].classList.add("is-on"); view = id; warm(id); jump(0); window.addEventListener("load", () => jump(0), { once: true }); }
    warmNear(); }
  onLang(syncView);

  /* ---------- Teilefinder ----------
     Drei Sucharten (Tabs): Fahrzeug wählen · HSN/TSN · Teilenummer.
     Fehler direkt am Feld (aria-invalid + aria-describedby); beim Absenden
     wird eine fertige WhatsApp-Nachricht geöffnet. */
  const MODELS = {
    "Audi": ["A1", "A3", "A4", "A5", "A6", "A8", "Q2", "Q3", "Q5", "Q7", "Q8", "TT", "e-tron"],
    "BMW": ["1er", "2er", "3er", "4er", "5er", "7er", "X1", "X2", "X3", "X4", "X5", "X6", "i3", "i4", "iX"],
    "Citroën": ["C1", "C3", "C3 Aircross", "C4", "C5 Aircross", "Berlingo", "Jumpy", "Jumper"],
    "Dacia": ["Sandero", "Logan", "Duster", "Jogger", "Spring", "Dokker", "Lodgy"],
    "Fiat": ["500", "500X", "Panda", "Punto", "Tipo", "Doblò", "Ducato"],
    "Ford": ["Fiesta", "Focus", "Mondeo", "Puma", "Kuga", "EcoSport", "S-Max", "Galaxy", "Transit", "Transit Custom", "Ranger"],
    "Hyundai": ["i10", "i20", "i30", "ix35", "Tucson", "Kona", "Santa Fe", "Ioniq"],
    "Kia": ["Picanto", "Rio", "Ceed", "Stonic", "Sportage", "Niro", "Sorento", "EV6"],
    "Mazda": ["Mazda2", "Mazda3", "Mazda6", "CX-3", "CX-30", "CX-5", "MX-5"],
    "Mercedes-Benz": ["A-Klasse", "B-Klasse", "C-Klasse", "E-Klasse", "S-Klasse", "CLA", "GLA", "GLC", "GLE", "Vito", "Sprinter"],
    "Nissan": ["Micra", "Juke", "Qashqai", "X-Trail", "Leaf", "Navara"],
    "Opel": ["Corsa", "Astra", "Insignia", "Mokka", "Crossland", "Grandland", "Meriva", "Zafira", "Vivaro", "Movano"],
    "Peugeot": ["108", "208", "308", "508", "2008", "3008", "5008", "Partner", "Expert", "Boxer"],
    "Renault": ["Twingo", "Clio", "Mégane", "Captur", "Kadjar", "Scénic", "Zoe", "Kangoo", "Trafic", "Master"],
    "Seat": ["Ibiza", "Leon", "Arona", "Ateca", "Tarraco", "Alhambra"],
    "Škoda": ["Fabia", "Scala", "Octavia", "Superb", "Kamiq", "Karoq", "Kodiaq", "Enyaq"],
    "Toyota": ["Aygo", "Yaris", "Corolla", "Auris", "C-HR", "RAV4", "Prius", "Hilux", "Proace"],
    "Volkswagen": ["up!", "Polo", "Golf", "Passat", "Arteon", "T-Cross", "T-Roc", "Tiguan", "Touran", "Sharan", "Touareg", "ID.3", "ID.4", "Caddy", "Transporter", "Crafter"],
    "Volvo": ["V40", "V60", "V90", "S60", "S90", "XC40", "XC60", "XC90"],
  };
  const OTHER_MODEL = "__other";
  const OTHER_PART = "__other";

  const finder = $("#finder"), hint = $("#finderHint");
  if (finder) {
    // Tabs (Pfeiltasten wechseln, wie bei einer echten Tab-Leiste)
    const tabs = [...finder.querySelectorAll('[role="tab"]')];
    const selectTab = (tab, focus) => {
      tabs.forEach((tb) => {
        const on = tb === tab;
        tb.setAttribute("aria-selected", String(on));
        tb.tabIndex = on ? 0 : -1;
        document.getElementById(tb.getAttribute("aria-controls")).hidden = !on;
      });
      hint.textContent = "";
      if (focus) tab.focus();
    };
    tabs.forEach((tb, i) => {
      tb.addEventListener("click", () => selectTab(tb));
      tb.addEventListener("keydown", (e) => {
        const fwd = document.documentElement.dir === "rtl" ? "ArrowLeft" : "ArrowRight";
        const back = fwd === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
        const d = e.key === fwd ? 1 : e.key === back ? -1 : 0;
        if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });

    // Marke → Modell, Baujahre
    const marke = $("#f-marke"), modell = $("#f-modell"), jahr = $("#f-jahr");
    const thisYear = new Date().getFullYear();
    for (let y = thisYear; y >= 1990; y--) jahr.add(new Option(String(y), String(y)));
    const fillModels = () => {
      const keep = modell.value;
      const list = MODELS[marke.value] || [];
      modell.innerHTML = "";
      modell.add(new Option(marke.value ? t("f.model.ph") : t("f.model.first"), ""));
      list.forEach((m) => modell.add(new Option(m, m)));
      if (marke.value) modell.add(new Option(t("f.model.other"), OTHER_MODEL));
      modell.disabled = !marke.value;
      if (keep && [...modell.options].some((o) => o.value === keep)) modell.value = keep;
    };
    marke.addEventListener("change", fillModels);

    // ---- Kategorie → Teileauswahl ----
    const catBar = $("#finderCats");
    const renderChips = () => {
      catBar.innerHTML = CAT_IDS.map((id) =>
        `<button type="button" class="finder__chip" data-cat="${id}" aria-pressed="${id === currentCat}">${catName(id)}</button>`).join("");
    };
    // Jedes Teil-Feld bekommt eine Auswahlliste, die bei gewählter Kategorie das Freitextfeld ersetzt
    const teilFields = [...finder.querySelectorAll('input[name="teil"]')].map((input) => {
      const sel = document.createElement("select");
      sel.className = "teil-select"; sel.hidden = true; sel.disabled = true;
      sel.setAttribute("aria-describedby", input.getAttribute("aria-describedby"));
      input.before(sel);
      sel.addEventListener("change", () => {
        const other = sel.value === OTHER_PART;
        input.hidden = !other; input.required = other; input.disabled = !other;
        if (other) { input.value = ""; input.placeholder = t("part.type"); input.focus(); }
      });
      return { input, sel };
    });
    let currentCat = "";
    const fillPartSelect = (sel) => {
      const keep = sel.value;
      sel.innerHTML = "";
      sel.add(new Option(t("part.choose", { cat: catName(currentCat) }), ""));
      partsOf(currentCat).forEach((p, i) => sel.add(new Option(p, String(i))));
      sel.add(new Option(t("part.other"), OTHER_PART));
      if (keep && [...sel.options].some((o) => o.value === keep)) sel.value = keep;
    };
    const setCategory = (cat) => {
      currentCat = cat;
      catBar.querySelectorAll(".finder__chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
      teilFields.forEach(({ input, sel }) => {
        if (cat) {
          sel.value = "";
          fillPartSelect(sel);
          sel.hidden = false; sel.disabled = false; sel.required = true; sel.name = "teil";
          input.hidden = true; input.required = false; input.disabled = true; input.name = "teil_frei";
        } else {
          sel.hidden = true; sel.disabled = true; sel.required = false; sel.name = "";
          input.hidden = false; input.required = true; input.disabled = false; input.name = "teil";
        }
        sel.classList.remove("is-invalid"); input.classList.remove("is-invalid");
        const err = document.getElementById(input.getAttribute("aria-describedby")); if (err) err.hidden = true;
      });
    };
    catBar.addEventListener("click", (e) => {
      const b = e.target.closest(".finder__chip"); if (!b) return;
      setCategory(currentCat === b.dataset.cat ? "" : b.dataset.cat);
    });
    // Klick auf eine Kategorie-Kachel: Kategorie setzen, zum Teilefinder springen, Teil wählen
    document.addEventListener("click", (e) => {
      const tile = e.target.closest(".cat[data-cat]"); if (!tile) return;
      e.preventDefault();
      setCategory(tile.dataset.cat);
      const active = tabs.find((tb) => tb.getAttribute("aria-selected") === "true");
      if (active && active.id === "tab-nr") selectTab(tabs[0]);
      showView("teilefinder", { focus: false });
      const panel = finder.querySelector(".finder__panel:not([hidden])");
      const sel = panel && panel.querySelector(".teil-select");
      if (sel) setTimeout(() => { sel.focus({ preventScroll: true }); try { sel.showPicker && sel.showPicker(); } catch (_) {} }, reduce ? 0 : 760);
    });

    // Anfrage aus dem Service-Fenster: passenden Tab öffnen und hinspringen
    document.addEventListener("kt:finder", (e) => {
      const want = e.detail && e.detail.tab === "kba" ? "tab-kba" : "tab-auto";
      selectTab(tabs.find((tb) => tb.id === want) || tabs[0]);
      showView("teilefinder", { focus: false });
      const first = want === "tab-kba" ? $("#f-hsn") : $("#f-marke");
      setTimeout(() => first && first.focus({ preventScroll: true }), reduce ? 0 : 760);
    });

    // Sprache gewechselt: dynamische Listen neu beschriften
    onLang(() => {
      renderChips();
      fillModels();
      if (currentCat) teilFields.forEach(({ sel }) => fillPartSelect(sel));
      teilFields.forEach(({ input }) => { if (input.hidden === false && input.name === "teil_frei") input.placeholder = t("part.type"); });
      hint.textContent = "";
    });

    // Prüfung
    const check = (el) => {
      const v = el.value.trim();
      const pat = el.dataset.pattern ? new RegExp(el.dataset.pattern) : null;
      const bad = el.required && !el.disabled && !el.hidden && (!v || (pat && !pat.test(v)));
      el.classList.toggle("is-invalid", bad);
      el.setAttribute("aria-invalid", String(bad));
      const err = document.getElementById(el.getAttribute("aria-describedby"));
      if (err) err.hidden = !bad;
      return !bad;
    };
    finder.addEventListener("focusout", (e) => { const el = e.target; if (el.required && el.dataset.touched) check(el); });
    finder.addEventListener("input", (e) => { const el = e.target; el.dataset.touched = "1"; if (el.classList.contains("is-invalid")) check(el); });
    finder.addEventListener("change", (e) => { const el = e.target; if (el.required) { el.dataset.touched = "1"; check(el); } });

    const label = (sel) => (sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : "");
    finder.querySelectorAll("form.finder__panel").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const invalid = [...form.querySelectorAll("[required]")].filter((el) => !check(el));
        if (invalid.length) {
          hint.textContent = invalid.length === 1 ? t("hint.one") : t("hint.many", { n: invalid.length });
          invalid[0].focus();
          return;
        }
        hint.textContent = "";
        const d = Object.fromEntries(new FormData(form));
        // Teil als lesbarer Text in der gewählten Sprache
        const partSel = form.querySelector(".teil-select");
        let teil = d.teil;
        if (currentCat && partSel && !partSel.hidden) teil = partSel.value === OTHER_PART ? (d.teil_frei || "") : label(partSel);
        if (currentCat && teil) teil = `${teil} (${catName(currentCat)})`;
        const B = "• ";
        let lines;
        if (form.dataset.mode === "auto") {
          const brand = d.marke === "Andere" ? t("f.brand.other") : d.marke;
          const model = d.modell === OTHER_MODEL ? t("f.model.other") : d.modell;
          const fuelSel = form.querySelector('select[name="kraftstoff"]');
          lines = [
            t("msg.hello"),
            `${B}${t("msg.part")}: ${teil}`,
            `${B}${t("msg.vehicle")}: ${brand} ${model}`,
            d.jahr && `${B}${t("msg.year")}: ${d.jahr}`,
            d.kraftstoff && `${B}${t("msg.fuel")}: ${label(fuelSel)}`,
          ];
        } else if (form.dataset.mode === "kba") {
          lines = [
            t("msg.hello"),
            `${B}${t("msg.part")}: ${teil}`,
            `${B}HSN/TSN: ${d.hsn} / ${String(d.tsn).toUpperCase()}`,
          ];
        } else {
          lines = [
            t("msg.helloNr"),
            `${B}${t("msg.nr")}: ${d.nummer}`,
            d.hersteller && `${B}${t("msg.maker")}: ${d.hersteller}`,
            `${B}${t("msg.qty")}: ${d.menge || 1}`,
          ];
        }
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`, "_blank", "noopener");
      });
    });
  }

  /* ---------- Service: Kurzerklärung je Punkt (Dialog) ---------- */
  const dlg = $("#uspDialog");
  if (dlg && typeof dlg.showModal === "function") {
    let current = 0, opener = null;
    const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const fill = () => {
      if (!current) return;
      const card = document.querySelector(`.usp__open[data-usp="${current}"]`).closest(".usp");
      $("#uspDialogIcon").innerHTML = card.querySelector(".usp__icon").innerHTML;
      $("#uspDialogTitle").textContent = t(`usp${current}.h`);
      $("#uspDialogBody").innerHTML = t(`usp${current}.body`);
      const acts = $("#uspDialogActions");
      if (current === 4) {
        acts.innerHTML =
          `<a class="btn btn--neon" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t("msg.question"))}" target="_blank" rel="noopener">${t("usp4.cta")} ${ARROW}</a>` +
          `<a class="btn btn--ghost" href="tel:+491725187388">${t("usp.call")}</a>`;
      } else {
        acts.innerHTML = `<button type="button" class="btn btn--neon" data-go="${current === 1 ? "kba" : "auto"}">${t(`usp${current}.cta`)} ${ARROW}</button>`;
      }
    };
    const open = (n, from) => { current = n; opener = from; fill(); dlg.showModal(); $("#uspDialogClose").focus(); };
    const close = () => { dlg.close(); };
    dlg.addEventListener("close", () => { if (opener) opener.focus({ preventScroll: true }); });
    document.querySelectorAll(".usp__open").forEach((b) => b.addEventListener("click", () => open(+b.dataset.usp, b)));
    $("#uspDialogClose").addEventListener("click", close);
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) return close();                     // Klick neben das Fenster
      const go = e.target.closest("[data-go]");
      if (go) { opener = null; close(); document.dispatchEvent(new CustomEvent("kt:finder", { detail: { tab: go.dataset.go } })); }
    });
    onLang(() => { if (dlg.open) fill(); });
  }

  /* ---------- Einblicke: Fotos groß ansehen (Pfeile, Tastatur, Wischen) ---------- */
  const box = $("#lightbox"), shots = [...document.querySelectorAll(".shot__btn")];
  if (box && typeof box.showModal === "function" && shots.length) {
    let at = 0, startX = null, startY = 0, swiped = false;
    const big = $("#lightboxImg");
    const show = (i) => {
      at = (i + shots.length) % shots.length;
      const im = shots[at].querySelector("img");
      big.width = im.getAttribute("width"); big.height = im.getAttribute("height");
      big.src = im.getAttribute("src").replace("-s.webp", ".webp"); big.alt = im.alt;
      $("#lightboxCap").textContent = shots[at].querySelector(".shot__cap").textContent;
      $("#lightboxNum").textContent = `${at + 1} / ${shots.length}`;
    };
    const right = () => (document.documentElement.dir === "rtl" ? -1 : 1);   // Richtung von „weiter“
    shots.forEach((b, i) => b.addEventListener("click", () => { show(i); box.showModal(); $("#lightboxClose").focus(); }));
    $("#lightboxClose").addEventListener("click", () => box.close());
    $("#lightboxPrev").addEventListener("click", () => show(at - 1));
    $("#lightboxNext").addEventListener("click", () => show(at + 1));
    box.addEventListener("close", () => shots[at].focus({ preventScroll: true }));
    box.addEventListener("click", (e) => { if (!swiped && !e.target.closest("button, img")) box.close(); swiped = false; });
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") show(at + right()); else if (e.key === "ArrowLeft") show(at - right());
    });
    box.addEventListener("touchstart", (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; startY = e.touches[0].clientY; swiped = false; }, { passive: true });
    box.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY; startX = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = true; show(at + (dx < 0 ? 1 : -1) * right()); }
    });
    onLang(() => { if (box.open) show(at); });
  }

  /* ---------- 3D-Karte: das echte Viertel rund um die Corneliusstraße 129 ----------
     Modell aus Blender (assets/3d/viertel.glb): unser Haus nach Foto, 600 Nachbarhäuser aus dem amtlichen
     LoD2-Modell, Boden aus dem Luftbild (Geobasis NRW, dl-de/zero-2-0). Licht und Schatten sind in Blender
     vorberechnet (light-*.webp). MapLibre liefert Kamera, Bedienung und die Karte außen herum.
     Alles wird erst geladen, wenn der Kontaktbereich in die Nähe kommt. */
  const BLD = [6.7823596, 51.2096584];             // Nullpunkt des Modells
  const mapEl = $("#shopMap");
  const loadJS = (src) => new Promise((ok, fail) => {
    const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = fail; document.head.appendChild(sc);
  });
  const loadCSS = (href) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); };
  const hasWebGL = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (_) { return false; } };

  // Modell + Texturen laden; Ergebnis: eine fertige three.js-Szene
  const loadQuarter = async () => {
    const D3 = "assets/3d/";
    const tex = (name, repeat) => new Promise((ok, fail) => new THREE.TextureLoader().load(D3 + name + ".webp", (x) => {
      x.flipY = false; x.encoding = THREE.sRGBEncoding; x.anisotropy = 8;
      if (repeat) x.wrapS = x.wrapT = THREE.RepeatWrapping;
      ok(x);
    }, undefined, fail));
    const TEX = {
      N_brick: ["brick", 1], N_glass: ["windows"], N_fasciaA: ["fascia-a"], N_fasciaB: ["fascia-b"], N_shop: ["shopfront"], N_gal: ["gallery"],
      W_stucco: ["fac-stucco", 1], W_plain: ["fac-plain", 1], W_brick: ["fac-brick", 1], W_mod: ["fac-mod", 1], W_shop: ["fac-shop", 1], W_blank: ["fac-blank", 1],
      G_far: ["ground-far"], G_mid: ["ground-near"], G_ground: ["ground-near"],
      V_leaf: ["leaves"], V_sign: ["sign"], V_mark: ["mark"], V_street: ["street-sign"],
    };
    const cache = {};
    const get = (n, r) => (cache[n] = cache[n] || tex(n, r));
    const glb = (name) => new Promise((ok, fail) => {
      const gl = new THREE.GLTFLoader(); if (window.MeshoptDecoder) gl.setMeshoptDecoder(MeshoptDecoder);
      gl.load(D3 + name, ok, undefined, fail);
    });
    const [gltf, ln, lw, movers, shade] = await Promise.all([
      glb("viertel.glb"), get("light-near"), get("light-wide"), glb("movers.glb"), get("shade"),
      ...Object.values(TEX).map(([n, r]) => get(n, r)),
    ]);
    // Menschen, Autos, Straßenbahn, Fahrtwind
    const cars = {};
    await Promise.all(["hatch", "sedan", "van", "tram"].map((k) => get("car-" + k).then((x) => { cars["car-" + k] = x; })));
    const life = KTStreetLife({ gltf: movers, tex: cars, shade, touch: window.matchMedia("(hover: none)").matches });
    const jobs = [];
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name, lit = n[0] === "N" ? ln : n[0] === "W" ? lw : null;
      const m = new THREE.MeshBasicMaterial({ vertexColors: !!o.geometry.attributes.color, side: THREE.DoubleSide });
      if (lit && n !== "N_lamp") { m.lightMap = lit; m.lightMapIntensity = 2 * Math.PI; }
      if (n === "N_lamp") m.color.set(0xfff4dc);
      if (n === "V_leaf") { m.alphaTest = 0.42; m.color.setScalar(1.75); }
      // zum Rand hin ins Dunkel der Karte ausblenden
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vKt;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKt = (modelMatrix * vec4(position, 1.0)).xz;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vKt;")
          .replace("#include <encodings_fragment>", "gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.0037), smoothstep(95.0, 232.0, length(vKt)));\n#include <encodings_fragment>");
        if (n === "V_leaf") life.sway(sh);
      };
      o.material = m; o.frustumCulled = false;
      if (TEX[n]) jobs.push(get(...TEX[n]).then((x) => { m.map = x; }));
    });
    await Promise.all(jobs);
    const scene = new THREE.Scene(); scene.add(gltf.scene);
    scene.add(life.group);
    return { scene, life };
  };

  const start3DMap = async () => {
    const V = "assets/vendor/";
    loadCSS(V + "maplibre/maplibre-gl.css");
    const libs = [];
    if (!window.maplibregl) libs.push(loadJS(V + "maplibre/maplibre-gl.js"));
    if (!window.MeshoptDecoder) libs.push(loadJS(V + "three/meshopt_decoder.js").catch(() => {}));
    if (!window.THREE) await loadJS(V + "three/three.min.js");
    if (!THREE.GLTFLoader) libs.push(loadJS(V + "three/GLTFLoader.js"));
    if (!window.KTStreetLife) libs.push(loadJS("js/street-life.js"));
    await Promise.all(libs);
    // Kartenstil; ist der Kartendienst nicht erreichbar, bleibt das Viertel trotzdem sichtbar
    const styleP = fetch("https://tiles.openfreemap.org/styles/dark").then((r) => (r.ok ? r.json() : Promise.reject()))
      .catch(() => ({ version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#0c0c0c" } }] }));
    const [style, { scene, life }] = await Promise.all([styleP, loadQuarter()]);

    const touch = window.matchMedia("(hover: none)").matches;
    const at = (east, north) => [BLD[0] + east / 69750, BLD[1] + north / 111250];   // Meter -> Grad
    const narrow = mapEl.clientWidth < 620;
    const view = { center: at(7, -6), zoom: narrow ? 19.2 : 20.0, pitch: 75, bearing: -50 };
    const map = new maplibregl.Map({
      container: mapEl, style, center: at(9, -6), zoom: 17.2, pitch: 35, bearing: -20, maxPitch: 80, maxZoom: 21.5, antialias: true,
      scrollZoom: false, dragPan: !touch, attributionControl: { compact: true, customAttribution: "Gebäude & Luftbild: Geobasis NRW" },
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-left");
    window.ktMap = map;

    const origin = maplibregl.MercatorCoordinate.fromLngLat(BLD, 0);
    const s = origin.meterInMercatorCoordinateUnits();
    const place = new THREE.Matrix4().makeTranslation(origin.x, origin.y, origin.z)
      .scale(new THREE.Vector3(s, -s, s))
      .multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, 0), Math.PI / 2));
    // Uhr der Szene: läuft nur, solange die Karte zu sehen ist (und keine reduzierte Bewegung gewünscht ist)
    const clock = { t: 37, on: false, last: 0 };
    const tick = (now) => {
      if (!clock.on) return;
      const dt = now - clock.last;
      if (!touch || dt > 30) { clock.t += Math.min(dt, 100) / 1000; clock.last = now; map.triggerRepaint(); }
      requestAnimationFrame(tick);
    };
    const run = (on) => { if (reduce || on === clock.on) return; clock.on = on; if (on) { clock.last = performance.now(); requestAnimationFrame(tick); } };
    if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => run(en.isIntersecting)).observe(mapEl); else run(true);
    window.ktClock = clock;

    const layer = {
      id: "kt-viertel", type: "custom", renderingMode: "3d",
      onAdd(m, gl) {
        this.camera = new THREE.Camera();
        this.renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.autoClear = false;
      },
      render(gl, matrix) {
        const pm = new THREE.Matrix4().fromArray(matrix).multiply(place);
        this.camera.projectionMatrix = pm;
        const eye = new THREE.Vector4(0, 0, 1, 0).applyMatrix4(pm.clone().invert());       // Kameraposition in Metern
        life.update(clock.t, new THREE.Vector3(eye.x / eye.w, eye.y / eye.w, eye.z / eye.w));
        this.renderer.resetState();
        this.renderer.clearStencil();
        this.renderer.render(scene, this.camera);
      },
    };

    map.once("style.load", () => {
      map.addLayer(layer);
      mapEl.classList.add("is-live");
      // Quellenangabe eingeklappt starten (ⓘ öffnet sie)
      mapEl.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show");
      // Kamerafahrt: von oben auf die Straße hinunter
      setTimeout(() => map.easeTo({ ...view, duration: reduce ? 0 : 3600, essential: true }), 350);
    });
    mapEl.addEventListener("dblclick", () => map.easeTo({ ...view, duration: 1200 }));
  };

  if (mapEl && hasWebGL()) {
    const go = () => start3DMap().catch(() => mapEl.classList.remove("is-live"));
    if ("IntersectionObserver" in window) {
      const mo = new IntersectionObserver(([en]) => { if (en.isIntersecting) { mo.disconnect(); go(); } }, { rootMargin: "500px 0px" });
      mo.observe(mapEl);
    } else go();
  }

  // Instagram/Facebook: Adressen hier eintragen; solange leer, führt das Symbol nirgendwohin
  const SOCIAL = { instagram: "", facebook: "" };
  document.querySelectorAll("a[data-social]").forEach((a) => {
    const url = SOCIAL[a.dataset.social];
    if (url) a.href = url;
    else a.addEventListener("click", (e) => e.preventDefault());
  });

  // WhatsApp-Links ohne Formular: vorbereitete Nachricht in der Sprache der Seite
  onLang(() => {
    document.querySelectorAll("a[data-wa-text]").forEach((a) => {
      a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t(a.dataset.waText))}`;
    });
  });

  // Sprache anwenden (füllt auch Kategorien, Chips und Listen)
  applyLang(lang);

  /* ---------- Einblenden beim Scrollen ---------- */
  const rev = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((en, i) => {
        if (en.isIntersecting) {
          en.target.style.transitionDelay = `${(i % 4) * 70}ms`;
          en.target.classList.add("is-in");
          ro.unobserve(en.target);
        }
      });
    }, { threshold: .15 });
    rev.forEach((el) => ro.observe(el));
  } else {
    rev.forEach((el) => el.classList.add("is-in"));
  }

  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();
})();
