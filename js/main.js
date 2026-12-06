/* KT-Fahrzeugteile – Interaktionen */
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

  /* ---------- Kategorien ---------- */
  const CATS = [
    ["brake", "Bremsen", "Scheiben, Beläge, Sättel & Bremsflüssigkeit"],
    ["engine", "Motor", "Zahnriemen, Dichtungen, Zündkerzen, Kolben"],
    ["filter", "Filter & Öl", "Öl-, Luft-, Kraftstoff- & Innenraumfilter"],
    ["light", "Beleuchtung", "Xenon-Brenner, LED, Scheinwerfer & Leuchten"],
    ["suspension", "Fahrwerk", "Stoßdämpfer, Federn, Querlenker, Koppelstangen"],
    ["wheel", "Räder & Reifen", "Felgen, Radlager, Radschrauben"],
    ["clutch", "Kupplung & Antrieb", "Kupplungssätze, Antriebswellen, Lager"],
    ["electric", "Elektrik", "Batterien, Lichtmaschinen, Anlasser, Sensoren"],
  ];
  // Teile je Kategorie – Auswahl im Teilefinder nach Klick auf eine Kategorie
  const PARTS = {
    "Bremsen": ["Bremsscheiben vorne", "Bremsscheiben hinten", "Bremsbeläge vorne", "Bremsbeläge hinten", "Bremssattel", "Bremstrommel", "Bremsbacken", "Bremsschlauch", "Bremsflüssigkeit", "Handbremsseil"],
    "Motor": ["Zahnriemensatz", "Wasserpumpe", "Steuerkettensatz", "Zündkerzen", "Zündspule", "Zylinderkopfdichtung", "Ventildeckeldichtung", "Kolben / Kolbenringe", "Motorlager", "Thermostat", "Keilrippenriemen"],
    "Filter & Öl": ["Ölfilter", "Luftfilter", "Kraftstofffilter", "Innenraumfilter", "Motoröl", "Getriebeöl", "Inspektionspaket"],
    "Beleuchtung": ["Xenon-Brenner", "LED-Leuchtmittel", "Halogenlampe", "Scheinwerfer", "Rückleuchte", "Nebelscheinwerfer", "Blinker", "Kennzeichenleuchte"],
    "Fahrwerk": ["Stoßdämpfer vorne", "Stoßdämpfer hinten", "Fahrwerksfeder", "Querlenker", "Koppelstange", "Spurstangenkopf", "Traggelenk", "Domlager"],
    "Räder & Reifen": ["Alufelgen", "Stahlfelgen", "Radlager", "Radnabe", "Radschrauben", "Radmuttern", "RDKS-Sensor", "Reifen"],
    "Kupplung & Antrieb": ["Kupplungssatz", "Zweimassenschwungrad", "Kupplungsnehmerzylinder", "Antriebswelle", "Gelenkwelle", "Achsmanschette", "Getriebelager"],
    "Elektrik": ["Autobatterie", "Lichtmaschine", "Anlasser", "Lambdasonde", "ABS-Sensor", "Glühkerzen", "Kurbelwellensensor", "Sicherungen & Relais"],
  };
  const cats = $("#cats");
  if (cats) {
    cats.innerHTML = CATS.map(([icon, title, text]) => `
      <a class="cat reveal" href="#teilefinder" data-cat="${title}">
        <span class="cat__icon">${svg(ICON[icon])}</span>
        <h3>${title}</h3>
        <p>${text}</p>
      </a>`).join("");
  }

  /* ---------- Marken-Laufband ---------- */
  const BRANDS = ["Volkswagen", "Audi", "BMW", "Mercedes-Benz", "Opel", "Ford", "Škoda", "Seat", "Renault", "Peugeot", "Toyota", "Hyundai", "Kia", "Fiat", "Volvo", "Dacia"];
  const track = $("#brandsTrack");
  if (track) {
    const row = BRANDS.map((b) => `<span>${b}</span>`).join("");
    track.innerHTML = row + row.replace(/<span>/g, '<span aria-hidden="true">');
  }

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
      vToggle.setAttribute("aria-label", paused ? "Video abspielen" : "Video pausieren");
    };
    // Beim Zurückscrollen genau dort weiter, wo der Film angehalten hat
    let lastTime = 0;
    video.addEventListener("pause", () => { if (!video.ended) lastTime = video.currentTime; });
    const play = () => {
      if (userPaused || !inView || frame.classList.contains("is-off")) return;
      if (lastTime > 0 && video.currentTime < lastTime - 0.25) video.currentTime = lastTime;
      const p = video.play(); if (p && p.catch) p.catch(() => setState(true));
    };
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

  /* ---------- Logo / „Start“: ganz nach oben ----------
     Der Header ist „sticky“, ein Sprung auf #top würde deshalb nichts tun. */
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });   // sofort ganz nach oben (überschreibt scroll-behavior: smooth)
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    });
  });

  /* ---------- Mobiles Menü ---------- */
  const burger = $("#burger"), nav = $("#nav");
  if (burger && nav) {
    burger.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
    });
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); }
    });
  }

  /* ---------- Aktiver Menüpunkt ---------- */
  const links = [...document.querySelectorAll(".nav a")];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = "#" + en.target.id;
        links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => io.observe(s));
  }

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
  const OTHER = "Anderes Modell";

  const finder = $("#finder"), hint = $("#finderHint");
  if (finder) {
    // Tabs (Pfeiltasten wechseln, wie bei einer echten Tab-Leiste)
    const tabs = [...finder.querySelectorAll('[role="tab"]')];
    const selectTab = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      hint.textContent = "";
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => selectTab(t));
      t.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });

    // Marke → Modell, Baujahre
    const marke = $("#f-marke"), modell = $("#f-modell"), jahr = $("#f-jahr");
    const thisYear = new Date().getFullYear();
    for (let y = thisYear; y >= 1990; y--) jahr.add(new Option(String(y), String(y)));
    marke.addEventListener("change", () => {
      const list = MODELS[marke.value] || [];
      modell.innerHTML = "";
      modell.add(new Option(marke.value ? "Modell wählen" : "Erst Marke wählen", ""));
      list.forEach((m) => modell.add(new Option(m, m)));
      if (marke.value) modell.add(new Option(OTHER, OTHER));
      modell.disabled = !marke.value;
    });

    // ---- Kategorie → Teileauswahl ----
    const OTHER_PART = "Anderes Teil (selbst eingeben)";
    const catBar = $("#finderCats");
    catBar.innerHTML = Object.keys(PARTS).map((c) =>
      `<button type="button" class="finder__chip" data-cat="${c}" aria-pressed="false">${c}</button>`).join("");
    // Jedes Teil-Feld bekommt eine Auswahlliste, die bei gewählter Kategorie das Freitextfeld ersetzt
    const teilFields = [...finder.querySelectorAll('input[name="teil"]')].map((input) => {
      const sel = document.createElement("select");
      sel.className = "teil-select"; sel.hidden = true; sel.disabled = true;
      sel.setAttribute("aria-describedby", input.getAttribute("aria-describedby"));
      input.before(sel);
      sel.addEventListener("change", () => {
        const other = sel.value === OTHER_PART;
        input.hidden = !other; input.required = other; input.disabled = !other;
        if (other) { input.value = ""; input.placeholder = "Teil eingeben"; input.focus(); }
      });
      return { input, sel };
    });
    let currentCat = "";
    const setCategory = (cat) => {
      currentCat = cat;
      catBar.querySelectorAll(".finder__chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
      teilFields.forEach(({ input, sel }) => {
        if (cat) {
          sel.innerHTML = "";
          sel.add(new Option(`${cat}: Teil wählen`, ""));
          PARTS[cat].forEach((p) => sel.add(new Option(p, p)));
          sel.add(new Option(OTHER_PART, OTHER_PART));
          sel.hidden = false; sel.disabled = false; sel.required = true; sel.name = "teil";
          input.hidden = true; input.required = false; input.disabled = true; input.name = "teil_frei";
        } else {
          sel.hidden = true; sel.disabled = true; sel.required = false; sel.name = "";
          input.hidden = false; input.required = true; input.disabled = false; input.name = "teil";
          input.placeholder = "z. B. Bremsscheiben vorne";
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
      const active = tabs.find((t) => t.getAttribute("aria-selected") === "true");
      if (active && active.id === "tab-nr") selectTab(tabs[0]);
      finder.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      const panel = finder.querySelector(".finder__panel:not([hidden])");
      const sel = panel && panel.querySelector(".teil-select");
      if (sel) setTimeout(() => { sel.focus({ preventScroll: true }); try { sel.showPicker && sel.showPicker(); } catch (_) {} }, reduce ? 0 : 650);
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

    finder.querySelectorAll("form.finder__panel").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const invalid = [...form.querySelectorAll("[required]")].filter((el) => !check(el));
        if (invalid.length) {
          hint.textContent = invalid.length === 1 ? "Bitte 1 Feld ergänzen." : `Bitte ${invalid.length} Felder ergänzen.`;
          invalid[0].focus();
          return;
        }
        hint.textContent = "";
        const d = Object.fromEntries(new FormData(form));
        if (d.teil === OTHER_PART) d.teil = d.teil_frei || "";
        if (currentCat && d.teil) d.teil = `${d.teil} (${currentCat})`;
        let lines;
        if (form.dataset.mode === "auto") {
          lines = [
            "Hallo Kaufteile, ich suche folgendes Teil:",
            `• Teil: ${d.teil}`,
            `• Fahrzeug: ${d.marke} ${d.modell}`,
            d.jahr && `• Baujahr: ${d.jahr}`,
            d.kraftstoff && `• Kraftstoff: ${d.kraftstoff}`,
          ];
        } else if (form.dataset.mode === "kba") {
          lines = [
            "Hallo Kaufteile, ich suche folgendes Teil:",
            `• Teil: ${d.teil}`,
            `• HSN/TSN: ${d.hsn} / ${String(d.tsn).toUpperCase()}`,
          ];
        } else {
          lines = [
            "Hallo Kaufteile, ich suche ein Teil nach Nummer:",
            `• Teilenummer: ${d.nummer}`,
            d.hersteller && `• Hersteller: ${d.hersteller}`,
            `• Menge: ${d.menge || 1}`,
          ];
        }
        window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`, "_blank", "noopener");
      });
    });
  }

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
