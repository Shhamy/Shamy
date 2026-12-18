// Version « jeu » v2 : bonhomme pixel, points de contrôle, niveaux, succès et secret
(() => {
  if (!document.body.classList.contains("theme-jeu")) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const raf = (() => { const fns = []; let q = false; const run = () => { q = false; fns.forEach((f) => f()); };
    addEventListener("scroll", () => { if (!q) { q = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener("resize", run); return (f) => { fns.push(f); f(); }; })();

  /* ---------- Sprite pixel (12 × 16) ---------- */
  const PAL = { H: "#1b1214", S: "#c68e6a", G: "#0b0b0b", W: "#e9f1ff", B: "#3a2420", T: "#1f5a5a", P: "#2b2433", K: "#f7eee8", M: "#9aa0a6", R: "#ff5b2e" };
  const TOP = ["..HHHHHHH...", ".HHHHHHHHH..", "HHHHHHHHHHH.", "HHSSSSSSSHH.", "HGGWGSGWGGH.", ".HSGGSGGSH..",
    "..BSSSSSB...", "..BBBRBBB...", "...TTTTT....", ".TTTTTTTT.M.", ".STTTTTTTSM.", "..TTTTTTT..."];
  const LEGS_A = ["..PPP.PPP...", "..PP...PP...", ".PP.....PP..", ".KK.....KK.."];
  const LEGS_B = ["...PPPPP....", "...PP.PP....", "...PP.PP....", "...KK.KK...."];
  const rects = (rows, y0) => rows.map((row, y) => [...row].map((c, x) =>
    c === "." ? "" : `<rect x="${x}" y="${y + y0}" width="1" height="1" fill="${PAL[c]}"/>`).join("")).join("");
  const spriteSVG = `<svg viewBox="0 0 12 16" aria-hidden="true">${rects(TOP, 0)}<g class="fA">${rects(LEGS_A, 12)}</g><g class="fB">${rects(LEGS_B, 12)}</g></svg>`;
  const flagSVG = `<svg viewBox="0 0 7 11" aria-hidden="true"><rect x="0" y="0" width="1" height="11" fill="#f7eee8"/><rect x="1" y="0" width="6" height="4" fill="#ff5b2e"/><rect x="2" y="1" width="2" height="1" fill="#9b6bff"/></svg>`;
  const trophySVG = `<svg viewBox="0 0 9 9" aria-hidden="true"><rect x="1" y="0" width="7" height="1" fill="#ffd23f"/><rect x="0" y="1" width="9" height="1" fill="#ffd23f"/><rect x="0" y="2" width="1" height="2" fill="#ffd23f"/><rect x="8" y="2" width="1" height="2" fill="#ffd23f"/><rect x="1" y="1" width="7" height="4" fill="#ffd23f"/><rect x="2" y="1" width="1" height="3" fill="#fff3b0"/><rect x="3" y="5" width="3" height="1" fill="#ffd23f"/><rect x="4" y="6" width="1" height="1" fill="#ffd23f"/><rect x="2" y="7" width="5" height="2" fill="#ff5b2e"/></svg>`;

  const header = document.querySelector(".site-header");
  const bar = document.createElement("div");
  bar.className = "game-bar";
  bar.innerHTML = `<div class="game-track"></div><span class="game-flag">${flagSVG}</span>
    <button class="game-sprite" type="button" aria-label="Le petit Shamy"><span class="body">${spriteSVG}</span></button>
    <div class="game-bubble" role="status" aria-live="polite"><span class="typed"></span></div>`;
  header.appendChild(bar);
  const sprite = bar.querySelector(".game-sprite");
  const bubble = bar.querySelector(".game-bubble");
  const typed = bubble.querySelector(".typed");

  /* Bulle : tapée lettre par lettre, placée sous le menu, flèche vers le bonhomme */
  const placeBubble = () => {
    const sx = sprite.getBoundingClientRect().left - bar.getBoundingClientRect().left + sprite.offsetWidth / 2;
    const w = bubble.offsetWidth;
    const bx = Math.min(Math.max(8, sx - 22), bar.clientWidth - w - 8);
    bubble.style.setProperty("--bx", `${bx}px`);
    bubble.style.setProperty("--ox", `${Math.min(Math.max(12, sx - bx), w - 12)}px`);
  };
  let typeT = null, hideT = null;
  const say = (txt, ms = 2200) => {
    clearInterval(typeT); clearTimeout(hideT);
    typed.textContent = reduce ? txt : "";
    bubble.classList.add("show");
    placeBubble();
    if (!reduce) {
      let i = 0;
      typeT = setInterval(() => { typed.textContent = txt.slice(0, ++i); placeBubble(); if (i >= txt.length) clearInterval(typeT); }, 28);
    }
    hideT = setTimeout(() => bubble.classList.remove("show"), ms + txt.length * 28);
  };

  /* Points de contrôle (un par niveau) */
  const levels = Array.from(document.querySelectorAll(".level"));
  const cps = levels.map(() => { const d = document.createElement("span"); d.className = "game-cp"; bar.appendChild(d); return d; });
  const reached = new Set();

  /* Déplacement + pas + poussière */
  let lastY = scrollY, acc = 0, idleT = null, dustT = 0;
  const dust = (dir) => {
    if (reduce || performance.now() - dustT < 90) return;
    dustT = performance.now();
    const d = document.createElement("i");
    d.className = "game-dust";
    const x = sprite.getBoundingClientRect().left - bar.getBoundingClientRect().left + (dir > 0 ? 4 : sprite.offsetWidth - 8);
    d.style.left = `${x}px`;
    d.style.setProperty("--dx", `${dir > 0 ? -12 : 12}px`);
    bar.appendChild(d);
    setTimeout(() => d.remove(), 520);
  };
  const jump = () => { sprite.classList.remove("jump"); void sprite.offsetWidth; sprite.classList.add("jump"); };

  raf(() => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = clamp01(scrollY / Math.max(1, max));
    const track = bar.clientWidth - sprite.offsetWidth - 34;
    sprite.style.setProperty("--x", `${(p * track).toFixed(1)}px`);
    bar.style.setProperty("--p", `${(p * 100).toFixed(2)}%`);
    levels.forEach((lv, i) => {
      const lp = clamp01(lv.offsetTop / Math.max(1, max));
      cps[i].style.left = `${(lp * track + sprite.offsetWidth / 2).toFixed(1)}px`;
      const on = p >= lp - 0.002;
      cps[i].classList.toggle("on", on);
      if (on && !reached.has(i)) {
        reached.add(i); jump();
        say(`${lv.querySelector(".level-n").dataset.text.replace(/^./, (c) => c)}!`, 1200);
      }
    });
    const dy = scrollY - lastY;
    if (dy !== 0) {
      sprite.classList.add("walking");
      sprite.classList.toggle("flip", dy < 0);
      acc += Math.abs(dy);
      if (acc > 26) { acc = 0; sprite.classList.toggle("step"); dust(dy > 0 ? 1 : -1); }
      clearTimeout(idleT);
      idleT = setTimeout(() => sprite.classList.remove("step", "walking"), 160);
    }
    lastY = scrollY;
    if (bubble.classList.contains("show")) placeBubble();
    if (scrollY > 250) unlock("premier");
    if (p > 0.985) unlock("fin");
  });

  /* ---------- Écrans de niveau ---------- */
  const COLORS = ["#9b6bff", "#8a5cf0", "#7d52e0", "#ff5b2e", "#f04f27", "#2e1c35", "#3a2742", "#24162b"];
  levels.forEach((lv) => {
    const stage = lv.querySelector(".level-stage");
    const wall = lv.querySelector(".level-blocks");
    const ghost = lv.querySelector(".level-ghost");
    const label = lv.querySelector(".level-n");
    const load = lv.querySelector(".level-load-bar i");
    const full = label.dataset.text;
    const mobile = innerWidth < 640;
    const cols = mobile ? 8 : 18, rows = mobile ? 14 : 10;
    wall.style.setProperty("--cols", cols);
    const blocks = [];
    for (let i = 0; i < cols * rows; i++) {
      const b = document.createElement("i");
      b.style.setProperty("--c", COLORS[Math.floor(Math.random() * COLORS.length)]);
      const cx = (i % cols) / (cols - 1) - 0.5, cy = Math.floor(i / cols) / (rows - 1) - 0.5;
      blocks.push({ b, k: Math.hypot(cx, cy * 0.8) + Math.random() * 0.22 });
      wall.appendChild(b);
    }
    const order = blocks.sort((a, z) => a.k - z.k).map((o) => o.b);  // du centre vers les bords
    label.textContent = reduce ? full : "";
    if (reduce) { order.forEach((b) => b.classList.add("off")); lv.classList.add("show", "loaded"); return; }
    let shown = false;
    raf(() => {
      const r = lv.getBoundingClientRect();
      const span = Math.max(1, r.height - innerHeight);
      const t = clamp01((innerHeight - r.top) / (innerHeight + span));   // de l'arrivée jusqu'à la fin de l'épinglage
      const n = Math.round(clamp01((t - 0.12) / 0.42) * order.length);
      order.forEach((b, i) => b.classList.toggle("off", i < n));
      stage.style.setProperty("--gy", `${(-t * 64).toFixed(1)}px`);
      ghost.style.setProperty("--gp", `${((0.5 - t) * 80).toFixed(1)}px`);
      ghost.style.setProperty("--gs", (1.15 - t * 0.15).toFixed(3));
      const vis = n > order.length * 0.55;
      lv.classList.toggle("show", vis);
      if (vis && !shown) {
        shown = true;
        let i = 0;
        const tm = setInterval(() => { label.textContent = full.slice(0, ++i); if (i >= full.length) clearInterval(tm); }, 55);
      }
      if (!vis && n === 0) { shown = false; label.textContent = ""; }
      const l = clamp01((t - 0.5) / 0.4);
      load.style.setProperty("--load", `${Math.round(l * 10) * 10}%`);
      lv.classList.toggle("loaded", l >= 1);
    });
  });

  /* ---------- Boutons « Niveau suivant » ---------- */
  document.querySelectorAll("[data-next]").forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.hash);
      if (!target) return;
      e.preventDefault();
      jump();
      say("C'est parti!", 900);
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", a.hash);
    });
  });

  /* ---------- Titres : balayage pixel ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const titles = document.querySelectorAll("main section h2:not(.level-title)");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.4 });
    titles.forEach((t) => { t.classList.add("px-wipe"); io.observe(t); });
  }

  /* ---------- Succès ---------- */
  const ACH = [
    { id: "premier", t: "Premier pas", d: "T'as commencé à explorer." },
    { id: "oreille", t: "Oreille musicale", d: "3 temps forts écoutés." },
    { id: "binge", t: "Binge-watcher", d: "Jusqu'au dernier extrait." },
    { id: "fin", t: "Boss final", d: "T'as tout vu. Ou presque." },
    { id: "secret", t: "Code secret", d: "Le petit bonhomme est chatouilleux." }
  ];
  const KEY = "shamy-succes";
  let got = [];
  try { got = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) {}

  const btn = document.createElement("button");
  btn.className = "trophy-btn"; btn.type = "button"; btn.setAttribute("aria-expanded", "false");
  const panel = document.createElement("div");
  panel.className = "trophy-panel"; panel.hidden = true;
  document.body.append(btn, panel);
  const render = () => {
    btn.innerHTML = `${trophySVG}<span class="trophy-segs" aria-hidden="true">${ACH.map((a) => `<i class="${got.includes(a.id) ? "on" : ""}"></i>`).join("")}</span><span>${got.length}/${ACH.length}</span>`;
    btn.setAttribute("aria-label", `Succès débloqués : ${got.length} sur ${ACH.length}`);
    panel.innerHTML = `<h3>Succès ${got.length}/${ACH.length}</h3><ul>${ACH.map((a) => {
      const ok = got.includes(a.id), hid = a.id === "secret" && !ok;
      return `<li class="${ok ? "got" : ""}"><span class="ico">${ok ? "★" : "?"}</span><span><b>${hid ? "???" : a.t}</b>${hid ? "Indice : il est chatouilleux." : a.d}</span></li>`;
    }).join("")}</ul>`;
  };
  btn.addEventListener("click", () => { panel.hidden = !panel.hidden; btn.setAttribute("aria-expanded", String(!panel.hidden)); });
  document.addEventListener("click", (e) => { if (!panel.hidden && !e.target.closest(".trophy-panel, .trophy-btn")) { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
  render();

  const toast = document.createElement("div");
  toast.className = "toast-ach"; toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  let actx = null;
  const bleep = () => {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const now = actx.currentTime;
      [523, 659, 784, 1047].forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = "square"; o.frequency.value = f;
        g.gain.setValueAtTime(0.03, now + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.12);
        o.connect(g).connect(actx.destination); o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.13);
      });
    } catch (e) {}
  };
  const sparks = (el) => {
    if (reduce) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("i");
      s.className = "spark";
      const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 70;
      s.style.left = `${r.left + 34}px`; s.style.top = `${r.top + r.height / 2}px`;
      s.style.setProperty("--dx", `${Math.cos(a) * d}px`); s.style.setProperty("--dy", `${Math.sin(a) * d}px`);
      s.style.setProperty("--c", ["#ff5b2e", "#9b6bff", "#ffd23f"][i % 3]);
      document.body.appendChild(s); setTimeout(() => s.remove(), 850);
    }
  };
  const queue = []; let showing = false;
  const showNext = () => {
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift();
    toast.innerHTML = `${trophySVG}<span><small>Succès débloqué</small><b>${a.t}</b><span class="d">${a.d}</span></span>`;
    void toast.offsetWidth;
    toast.classList.add("show"); bleep();
    setTimeout(() => sparks(toast), 120);
    btn.classList.remove("bump"); void btn.offsetWidth; btn.classList.add("bump");
    setTimeout(() => { toast.classList.remove("show"); setTimeout(() => { showing = false; showNext(); }, 500); }, 3000);
  };
  function unlock(id) {
    if (got.includes(id)) return;
    const a = ACH.find((x) => x.id === id);
    if (!a) return;
    got.push(id);
    try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) {}
    render(); queue.push(a);
    if (got.length === ACH.length) queue.push({ t: "100 % complété", d: "T'as fini le site. Viens me voir en vrai." });
    showNext();
  }

  const heard = new Set();
  document.addEventListener("shamy:play", (e) => { heard.add(e.detail.i); if (heard.size >= 3) unlock("oreille"); });
  const lastCard = document.querySelector("#extraits-track > :last-child");
  if (lastCard) new MutationObserver(() => { if (lastCard.classList.contains("is-active")) unlock("binge"); }).observe(lastCard, { attributes: true, attributeFilter: ["class"] });

  /* ---------- Secret ---------- */
  let tickles = 0, tickleT = null;
  const LINES = ["Hé!", "Arrête!", "Ha ha!", "Ok, ok…"];
  const secret = () => {
    const f = document.createElement("div"); f.className = "flash"; document.body.appendChild(f); setTimeout(() => f.remove(), 500);
    document.documentElement.classList.toggle("mode-8bit");
    say(document.documentElement.classList.contains("mode-8bit") ? "MODE 8-BIT ACTIVÉ!" : "Retour à la normale.", 2000);
    unlock("secret");
  };
  sprite.addEventListener("click", () => {
    jump();
    tickles++;
    clearTimeout(tickleT); tickleT = setTimeout(() => { tickles = 0; }, 2500);
    if (tickles >= 5) { tickles = 0; secret(); } else say(LINES[(tickles - 1) % LINES.length], 700);
  });
  let keys = "";
  addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea")) return;
    keys = (keys + (e.key || "").toLowerCase()).slice(-5);
    if (keys === "shamy") { keys = ""; secret(); }
  });

  setTimeout(() => say("Salut! Défile pour avancer.", 2600), 1200);
})();
