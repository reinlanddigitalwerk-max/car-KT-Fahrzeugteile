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
  const cats = $("#cats");
  if (cats) {
    cats.innerHTML = CATS.map(([icon, title, text]) => `
      <a class="cat reveal" href="#teilefinder" data-part="${title}">
        <span class="cat__icon">${svg(ICON[icon])}</span>
        <h3>${title}</h3>
        <p>${text}</p>
      </a>`).join("");
    cats.addEventListener("click", (e) => {
      const a = e.target.closest(".cat");
      if (!a) return;
      const input = $('#finder [name="teil"]');
      if (input && !input.value) input.value = a.dataset.part;
    });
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
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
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

  /* ---------- Teilefinder → WhatsApp ----------
     Fehler stehen direkt am Feld (aria-invalid + aria-describedby),
     Prüfung beim Verlassen des Feldes und beim Absenden. */
  const form = $("#finder"), hint = $("#finderHint");
  if (form) {
    const required = [...form.querySelectorAll("[required]")];
    const check = (el) => {
      const bad = !el.value.trim();
      el.classList.toggle("is-invalid", bad);
      el.setAttribute("aria-invalid", String(bad));
      const err = document.getElementById(el.getAttribute("aria-describedby"));
      if (err) err.hidden = !bad;
      return !bad;
    };
    required.forEach((el) => {
      el.addEventListener("blur", () => { if (el.dataset.touched) check(el); });
      el.addEventListener("input", () => { el.dataset.touched = "1"; if (el.classList.contains("is-invalid")) check(el); });
      el.addEventListener("change", () => { el.dataset.touched = "1"; check(el); });
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const invalid = required.filter((el) => !check(el));
      if (invalid.length) {
        hint.textContent = invalid.length === 1 ? "Bitte 1 Feld ergänzen." : `Bitte ${invalid.length} Felder ergänzen.`;
        invalid[0].focus();
        return;
      }
      hint.textContent = "";
      const data = Object.fromEntries(new FormData(form));
      const lines = [
        "Hallo KT-Fahrzeugteile, ich suche folgendes Teil:",
        `• Teil: ${data.teil}`,
        `• Marke: ${data.marke}`,
        data.modell && `• Modell/Baujahr: ${data.modell}`,
        data.hsn && `• HSN/TSN: ${data.hsn}`,
      ].filter(Boolean);
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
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
