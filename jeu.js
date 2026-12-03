// Version « jeu » : bonhomme pixel, niveaux, succès et secret
(() => {
  if (!document.body.classList.contains("theme-jeu")) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  /* ---------- Sprite pixel (12 × 16) ---------- */
  const PAL = { H: "#1b1214", S: "#c68e6a", G: "#0b0b0b", W: "#e9f1ff", B: "#3a2420", T: "#1f5a5a", P: "#2b2433", K: "#f7eee8", M: "#9aa0a6", R: "#ff5b2e" };
  const TOP = [
    "..HHHHHHH...",
    ".HHHHHHHHH..",
    "HHHHHHHHHHH.",
    "HHSSSSSSSHH.",
    "HGGWGSGWGGH.",
    ".HSGGSGGSH..",
    "..BSSSSSB...",
    "..BBBRBBB...",
    "...TTTTT....",
    ".TTTTTTTT.M.",
    ".STTTTTTTSM.",
    "..TTTTTTT..."
  ];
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
  bar.innerHTML = `<span class="game-flag">${flagSVG}</span><button class="game-sprite" type="button" aria-label="Le petit Shamy">${spriteSVG}<span class="game-bubble" aria-hidden="true"></span></button>`;
  header.appendChild(bar);
  const sprite = bar.querySelector(".game-sprite");
  const bubble = bar.querySelector(".game-bubble");

  let lastY = scrollY, stepT = 0, idleTimer = null;
  const say = (txt, ms = 1800) => {
    bubble.textContent = txt; bubble.classList.add("show");
    clearTimeout(say.t); say.t = setTimeout(() => bubble.classList.remove("show"), ms);
  };
  const place = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = clamp01(scrollY / Math.max(1, max));
    const track = bar.clientWidth - sprite.offsetWidth - 34;
    sprite.style.setProperty("--x", `${(p * track).toFixed(1)}px`);
    bar.style.setProperty("--p", `${(p * 100).toFixed(2)}%`);
    const dy = scrollY - lastY;
    if (Math.abs(dy) > 0) {
      sprite.classList.toggle("flip", dy < 0);
      stepT += Math.abs(dy);
      if (stepT > 28) { stepT = 0; sprite.classList.toggle("step"); }
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => sprite.classList.remove("step"), 160);
    }
    lastY = scrollY;
    if (p > 0.985) unlock("fin");
    if (scrollY > 250) unlock("premier");
  };
  addEventListener("scroll", () => requestAnimationFrame(place), { passive: true });
  addEventListener("resize", place);

  /* ---------- Niveaux : mur de pixels qui se dissout ---------- */
  const COLORS = ["#9b6bff", "#7d52e0", "#ff5b2e", "#e2482a", "#2e1c35", "#3a2742"];
  document.querySelectorAll(".level").forEach((lv) => {
    const wall = lv.querySelector(".level-blocks");
    const cols = innerWidth < 640 ? 8 : 16;
    const rows = innerWidth < 640 ? 14 : 9;
    wall.style.setProperty("--cols", cols);
    const blocks = [];
    for (let i = 0; i < cols * rows; i++) {
      const b = document.createElement("i");
      b.style.setProperty("--c", COLORS[Math.floor(Math.random() * COLORS.length)]);
      blocks.push(b); wall.appendChild(b);
    }
    // ordre de disparition : de bas en haut, avec du hasard
    const order = blocks.map((b, i) => ({ b, k: (rows - Math.floor(i / cols)) / rows + Math.random() * 0.6 })).sort((a, z) => a.k - z.k).map((o) => o.b);
    if (reduce) { blocks.forEach((b) => b.classList.add("off")); return; }
    const update = () => {
      const r = lv.getBoundingClientRect();
      const p = clamp01((innerHeight - r.top) / (innerHeight * 1.2));
      const n = Math.round(clamp01((p - 0.2) / 0.55) * order.length);
      order.forEach((b, i) => b.classList.toggle("off", i < n));
    };
    addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
    update();
  });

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
  btn.className = "trophy-btn"; btn.type = "button";
  btn.setAttribute("aria-expanded", "false");
  const panel = document.createElement("div");
  panel.className = "trophy-panel"; panel.hidden = true;
  document.body.append(btn, panel);
  const render = () => {
    btn.innerHTML = `${trophySVG}<span>${got.length}/${ACH.length}</span>`;
    btn.setAttribute("aria-label", `Succès débloqués : ${got.length} sur ${ACH.length}`);
    panel.innerHTML = `<h3>Succès ${got.length}/${ACH.length}</h3><ul>${ACH.map((a) => {
      const ok = got.includes(a.id);
      const hidden = a.id === "secret" && !ok;
      return `<li class="${ok ? "got" : ""}"><span class="ico">${ok ? "★" : "?"}</span><span><b>${hidden ? "???" : a.t}</b>${hidden ? "Indice : il est chatouilleux." : a.d}</span></li>`;
    }).join("")}</ul>`;
  };
  btn.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    btn.setAttribute("aria-expanded", String(!panel.hidden));
  });
  render();

  const toast = document.createElement("div");
  toast.className = "toast-ach";
  toast.setAttribute("role", "status");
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
        g.gain.setValueAtTime(0.035, now + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.12);
        o.connect(g).connect(actx.destination);
        o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.13);
      });
    } catch (e) {}
  };
  const queue = [];
  let showing = false;
  const showNext = () => {
    if (showing || !queue.length) return;
    showing = true;
    const a = queue.shift();
    toast.innerHTML = `${trophySVG}<span><small>Succès débloqué</small><b>${a.t}</b><span class="d">${a.d}</span></span>`;
    toast.classList.add("show");
    bleep();
    setTimeout(() => { toast.classList.remove("show"); setTimeout(() => { showing = false; showNext(); }, 450); }, 2800);
  };
  function unlock(id) {
    if (got.includes(id)) return;
    const a = ACH.find((x) => x.id === id);
    if (!a) return;
    got.push(id);
    try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) {}
    render();
    queue.push(a);
    if (got.length === ACH.length) queue.push({ t: "100 % complété", d: "T'as fini le site. Viens me voir en vrai." });
    showNext();
  }

  // Oreille musicale : 3 titres différents
  const heard = new Set();
  document.addEventListener("shamy:play", (e) => { heard.add(e.detail.i); if (heard.size >= 3) unlock("oreille"); });
  // Binge-watcher : dernier extrait du carrousel au centre
  const lastCard = document.querySelector("#extraits-track > :last-child");
  if (lastCard) new MutationObserver(() => { if (lastCard.classList.contains("is-active")) unlock("binge"); }).observe(lastCard, { attributes: true, attributeFilter: ["class"] });

  // Secret : chatouiller le bonhomme 5 fois, ou taper « shamy »
  let tickles = 0, tickleT = null;
  const LINES = ["Hé!", "Arrête!", "Ha ha!", "Ok, ok…"];
  const secret = () => {
    document.documentElement.classList.toggle("mode-8bit");
    say(document.documentElement.classList.contains("mode-8bit") ? "MODE 8-BIT!" : "Retour à la normale.", 2200);
    unlock("secret");
  };
  sprite.addEventListener("click", () => {
    sprite.classList.remove("tickle"); void sprite.offsetWidth; sprite.classList.add("tickle");
    tickles++;
    clearTimeout(tickleT); tickleT = setTimeout(() => { tickles = 0; }, 2500);
    if (tickles >= 5) { tickles = 0; secret(); } else say(LINES[(tickles - 1) % LINES.length], 900);
  });
  let typed = "";
  addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea")) return;
    typed = (typed + (e.key || "").toLowerCase()).slice(-5);
    if (typed === "shamy") { typed = ""; secret(); }
  });

  place();
  setTimeout(() => say("Défile pour avancer!", 2600), 1200);
})();
