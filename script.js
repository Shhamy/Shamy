// Bascule automatique avant / après une date (ex. après RECAP.2026)
(() => {
  const now = Date.now();
  const at = (d) => new Date(`${d}T00:00:00-05:00`).getTime();
  document.querySelectorAll("[data-before]").forEach((el) => { if (now >= at(el.dataset.before)) el.hidden = true; });
  document.querySelectorAll("[data-after]").forEach((el) => { if (now >= at(el.dataset.after)) el.hidden = false; });
})();

// Instagram embeds
window.addEventListener("load", () => {
  if (window.instgrm) window.instgrm.Embeds.process();
});

// Forms (Web3Forms): newsletter and pro requests
document.querySelectorAll(".js-form").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = form.parentElement.querySelector(".form-status");
    const button = form.querySelector("button[type='submit']");
    const label = button.textContent;

    if (status) {
      status.hidden = true;
      status.className = "form-status";
      status.textContent = "";
    }
    button.disabled = true;
    button.textContent = "Envoi en cours...";

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form)))
      });
      const result = await response.json();
      if (!response.ok || result.success === false) throw new Error(result.message);
      window.location.href = new URL("merci.html", window.location.href).href;
    } catch (error) {
      if (status) {
        status.innerHTML =
          'Le formulaire n&rsquo;a pas pu partir. Écris-moi directement à <a href="mailto:Shamynpro@gmail.com">Shamynpro@gmail.com</a>.';
        status.classList.add("is-error");
        status.hidden = false;
      }
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
});

// Newsletter (MailerLite)
document.querySelectorAll(".js-ml").forEach((form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = form.parentElement.querySelector(".form-status");
    const button = form.querySelector("button[type='submit']");
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Inscription...";
    if (status) { status.hidden = true; status.className = "form-status"; }

    try {
      const response = await fetch(form.action, { method: "POST", body: new FormData(form) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) throw new Error();
      form.reset();
      if (status) {
        status.textContent = "C'est fait ! Vérifie tes courriels pour confirmer ton inscription.";
        status.hidden = false;
      }
    } catch (error) {
      if (status) {
        status.innerHTML = 'Oups, l&rsquo;inscription n&rsquo;a pas fonctionné. Réessaie ou écris à <a href="mailto:Shamynpro@gmail.com">Shamynpro@gmail.com</a>.';
        status.classList.add("is-error");
        status.hidden = false;
      }
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
});

// Reveal on scroll
const revealed = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealed.forEach((el) => observer.observe(el));
} else {
  revealed.forEach((el) => el.classList.add("is-visible"));
}

// Active section in the nav (home page)
const navLinks = Array.from(document.querySelectorAll(".main-nav a[href^='#']"));
const sections = navLinks.map((link) => document.querySelector(link.hash)).filter(Boolean);
if (sections.length && "IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => link.classList.toggle("is-active", link.hash === `#${entry.target.id}`));
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  sections.forEach((section) => navObserver.observe(section));
}

// Extracts carousel (coverflow)
document.querySelectorAll(".carousel").forEach((carousel) => {
  const track = carousel.querySelector(".track");
  const cards = Array.from(track.children);
  const prev = carousel.querySelector(".car-prev");
  const next = carousel.querySelector(".car-next");
  let active = 0;

  const meta = document.createElement("div");
  meta.className = "car-meta";
  const dots = document.createElement("div");
  dots.className = "car-dots";
  const count = document.createElement("span");
  count.className = "car-count";
  count.setAttribute("aria-live", "polite");
  cards.forEach((card, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Aller à l'extrait ${i + 1}`);
    dot.addEventListener("click", () => goTo(i));
    dots.appendChild(dot);
  });
  meta.append(count, dots);
  carousel.appendChild(meta);

  const pad = (n) => String(n).padStart(2, "0");
  function goTo(i) {
    const card = cards[Math.max(0, Math.min(i, cards.length - 1))];
    track.scrollTo({ left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
  }
  function update() {
    const center = track.scrollLeft + track.clientWidth / 2;
    let best = 0, dist = Infinity;
    cards.forEach((card, i) => {
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (d < dist) { dist = d; best = i; }
    });
    active = best;
    cards.forEach((card, i) => {
      card.classList.toggle("is-active", i === active);
      card.classList.toggle("is-left", i < active);
      card.classList.toggle("is-right", i > active);
    });
    Array.from(dots.children).forEach((d, i) => d.classList.toggle("on", i === active));
    count.innerHTML = `<b>${pad(active + 1)}</b> / ${pad(cards.length)}`;
    prev.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  prev.addEventListener("click", () => goTo(active - 1));
  next.addEventListener("click", () => goTo(active + 1));
  cards.forEach((card, i) => card.addEventListener("click", () => { if (i !== active) goTo(i); }));
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); goTo(active + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goTo(active - 1); }
  });
  let ticking = false;
  track.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("load", update);
  update();
});

/* ===== Motion v2 ===== */
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const lerp = (a, b, t) => a + (b - a) * t;

// 1. Spotlight cursor
(() => {
  const spot = document.querySelector(".cursor-spot");
  const ring = document.querySelector(".cursor-ring");
  if (!spot || !ring || reduceMotion || !finePointer) return;
  let mx = innerWidth / 2, my = innerHeight / 2, sx = mx, sy = my, rx = mx, ry = my;
  addEventListener("pointermove", (e) => {
    mx = e.clientX; my = e.clientY;
    document.documentElement.classList.add("has-cursor");
  }, { passive: true });
  document.addEventListener("pointerleave", () => document.documentElement.classList.remove("has-cursor"));
  addEventListener("pointerdown", () => ring.classList.add("is-down"));
  addEventListener("pointerup", () => ring.classList.remove("is-down"));
  document.addEventListener("pointerover", (e) => {
    ring.classList.toggle("is-hover", !!e.target.closest("a, button, .embed-card, input, textarea"));
  });
  (function loop() {
    sx = lerp(sx, mx, 0.08); sy = lerp(sy, my, 0.08);
    rx = lerp(rx, mx, 0.35); ry = lerp(ry, my, 0.35);
    spot.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(loop);
  })();
})();

// 3. Story bio: active step, photo swap, progress line
(() => {
  const steps = Array.from(document.querySelectorAll(".story-step"));
  if (!steps.length) return;
  const list = document.querySelector(".story-steps");
  const imgs = Array.from(document.querySelectorAll(".story-media img"));
  const year = document.querySelector(".story-year");
  let current = 0;
  const activate = (i) => {
    if (i === current) return;
    current = i;
    steps.forEach((s, j) => s.classList.toggle("is-on", j === i));
    imgs.forEach((img, j) => img.classList.toggle("is-on", j === i));
    if (year) {
      year.textContent = steps[i].dataset.year;
      year.classList.remove("flip"); void year.offsetWidth; year.classList.add("flip");
    }
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) activate(steps.indexOf(e.target)); });
    }, { rootMargin: "-58% 0px -30% 0px" });
    steps.forEach((s) => io.observe(s));
  }
  const progress = () => {
    const r = list.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
    list.style.setProperty("--progress", p.toFixed(3));
  };
  addEventListener("scroll", () => requestAnimationFrame(progress), { passive: true });
  progress();
})();

// 5. Magnetic buttons + 3D tilt
(() => {
  if (reduceMotion || !finePointer) return;
  document.querySelectorAll(".button, .car-btn, .social-card").forEach((el) => {
    el.classList.add("magnetic");
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.3;
      const y = (e.clientY - r.top - r.height / 2) * 0.4;
      el.style.translate = el.classList.contains("car-btn")
        ? `${x.toFixed(1)}px calc(-50% + ${y.toFixed(1)}px)`
        : `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    el.addEventListener("pointerleave", () => { el.style.translate = ""; });
  });
  document.querySelectorAll(".card, .album, .show-poster, .split-photo, .press-photo .frame").forEach((el) => {
    el.classList.add("tilt");
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transition = "transform .1s";
      el.style.transform = `perspective(900px) rotateY(${(px * 10).toFixed(2)}deg) rotateX(${(-py * 10).toFixed(2)}deg) scale(1.02)`;
    });
    el.addEventListener("pointerleave", () => {
      el.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)";
      el.style.transform = "";
    });
  });
})();

// 6. Marquee speed follows scroll velocity
(() => {
  const band = document.querySelector(".band:not([hidden])");
  const track = band && band.querySelector(".marquee");
  if (!track || reduceMotion) return;
  document.documentElement.classList.add("js-marquee");
  let x = 0, speed = 1.2, target = 1.2, lastY = scrollY, hover = false, dir = 1;
  band.addEventListener("pointerenter", () => { hover = true; });
  band.addEventListener("pointerleave", () => { hover = false; });
  addEventListener("scroll", () => {
    const dy = scrollY - lastY; lastY = scrollY;
    if (dy !== 0) dir = dy > 0 ? 1 : -1;
    target = Math.min(14, 1.2 + Math.abs(dy) * 0.25);
  }, { passive: true });
  (function loop() {
    target = lerp(target, 1.2, 0.04);
    speed = lerp(speed, hover ? 0 : target, 0.1);
    const half = track.scrollWidth / 2;
    x -= speed * dir;
    if (x <= -half) x += half;
    if (x > 0) x -= half;
    track.style.transform = `translate3d(${x}px, 0, 0)`;
    requestAnimationFrame(loop);
  })();
})();

/* ===== Motion v3 ===== */
// 1. Défilement fluide (Lenis)
let lenis = null;
if (window.Lenis && !reduceMotion) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
  (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = a.hash && a.hash.length > 1 && document.querySelector(a.hash);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -80, duration: 1.3 });
      history.replaceState(null, "", a.hash);
    });
  });
}

// Petits outils de défilement
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const onScrollFrame = (() => {
  const fns = [];
  let queued = false;
  const run = () => { queued = false; fns.forEach((f) => f()); };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener("resize", run);
  return (f) => { fns.push(f); f(); };
})();

// 2. Moments : les mots s'allument, la ligne se trace
document.querySelectorAll(".moment").forEach((m) => {
  const words = Array.from(m.querySelectorAll(".w"));
  const path = m.querySelector(".moment-arc path");
  const dot = m.querySelector(".moment-dot");
  const svg = m.querySelector(".moment-arc");
  const stage = m.querySelector(".moment-stage");
  const len = path ? path.getTotalLength() : 0;
  if (path) { path.style.strokeDasharray = len; path.style.strokeDashoffset = len; }
  if (reduceMotion) { words.forEach((w) => w.classList.add("on")); return; }
  onScrollFrame(() => {
    const r = m.getBoundingClientRect();
    const p = clamp01(-r.top / Math.max(1, r.height - innerHeight));
    const lit = Math.round(clamp01(p * 1.35) * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < lit));
    if (path) {
      const q = clamp01(p * 1.15);
      path.style.strokeDashoffset = len * (1 - q);
      const pt = path.getPointAtLength(len * q);
      const ctm = svg.getScreenCTM();
      const sr = stage.getBoundingClientRect();
      if (ctm) {
        const x = ctm.a * pt.x + ctm.c * pt.y + ctm.e - sr.left;
        const y = ctm.b * pt.x + ctm.d * pt.y + ctm.f - sr.top;
        dot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
      dot.style.opacity = q > 0.01 && q < 0.999 ? 1 : 0;
    }
  });
});

// 3. Accueil épinglé
(() => {
  const main = document.querySelector("main.pin-hero");
  const hero = main && main.querySelector(".hero");
  if (!hero || reduceMotion) return;
  const shade = document.createElement("div");
  shade.className = "hero-shade";
  hero.appendChild(shade);
  const check = () => main.classList.toggle("is-pinned", innerWidth >= 900 && hero.offsetHeight <= innerHeight);
  check();
  addEventListener("resize", check);
  onScrollFrame(() => {
    if (!main.classList.contains("is-pinned")) { shade.style.opacity = 0; return; }
    shade.style.opacity = (clamp01(scrollY / innerHeight) * 0.85).toFixed(3);
  });
})();

// 4. Vinyle : sort de la pochette au défilement
(() => {
  const wrap = document.querySelector(".vinyl-sleeve");
  if (!wrap || reduceMotion) return;
  const vinyl = wrap.querySelector(".vinyl");
  onScrollFrame(() => {
    if (document.documentElement.classList.contains("music-playing")) { vinyl.style.removeProperty("--slide"); return; }
    const r = wrap.getBoundingClientRect();
    const p = clamp01((innerHeight - r.top) / (innerHeight * 0.75));
    vinyl.style.setProperty("--slide", `${(p * 40).toFixed(1)}%`);
  });
})();
