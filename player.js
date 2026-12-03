// Mini-lecteur : Where It All Begins (Shamy N)
(() => {
  const TRACKS = [
    { title: "Fire", src: "assets/musique/extrait-01-fire.mp3" },
    { title: "Through The Mist", src: "assets/musique/extrait-02-through-the-mist.mp3" },
    { title: "Anxiety & Prosperity", src: "assets/musique/extrait-03-anxiety-and-prosperity.mp3" },
    { title: "Goodbyes", src: "assets/musique/extrait-04-goodbyes.mp3" },
    { title: "Valse", src: "assets/musique/extrait-05-valse.mp3" },
    { title: "Hope", src: "assets/musique/extrait-06-hope.mp3" }
  ];
  const COVER = "assets/musique/pochette-640.jpg";
  const SPOTIFY = "https://open.spotify.com/album/5H4z5VZfyiTPZnjE9WhQjB";
  const KEY = "shamy-player-extraits";

  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    play: icon('<path d="M8 5.5v13l11-6.5z" class="fill"/>'),
    pause: icon('<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" class="fill"/>'),
    prev: icon('<path d="M6 5v14M18 6l-9 6 9 6z" /><path d="M18 6l-9 6 9 6z" class="fill"/>'),
    next: icon('<path d="M18 5v14M6 6l9 6-9 6z"/><path d="M6 6l9 6-9 6z" class="fill"/>'),
    vol: icon('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" class="fill"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    mute: icon('<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" class="fill"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
    minus: icon('<path d="M6 12h12"/>'),
    plus: icon('<path d="M6 12h12M12 6v12"/>'),
    close: icon('<path d="M6 15l6-6 6 6"/>'),
    headphones: icon('<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5" class="fill"/><rect x="17" y="14" width="4" height="6" rx="1.5" class="fill"/>')
  };

  let state = { i: 0, t: 0, playing: false, vol: 0.6, muted: false, open: false };
  try { Object.assign(state, JSON.parse(sessionStorage.getItem(KEY) || "{}")); } catch (e) {}

  const root = document.createElement("aside");
  root.className = "player";
  root.setAttribute("aria-label", "Lecteur : les temps forts de Where It All Begins");
  root.innerHTML = `
    <button class="pl-launch" type="button" aria-label="Découvre ma musique : ouvrir le lecteur">
      <span class="pl-launch-cover"><img src="${COVER}" alt=""></span>
      <span class="pl-launch-text"><b>Découvre ma musique</b><small>Les meilleurs bouts de l'EP</small></span>
      <span class="pl-launch-icon">${I.headphones}</span>
    </button>
    <div class="pl-panel">
      <div class="pl-top">
        <div class="pl-cover"><img src="${COVER}" alt="Pochette de Where It All Begins"></div>
        <div class="pl-info">
          <div class="pl-title-wrap"><span class="pl-title" aria-live="polite"></span></div>
          <span class="pl-artist">Temps fort · Shamy N</span>
          <span class="pl-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        </div>
        <button class="pl-icon pl-close" type="button" aria-label="Réduire le lecteur">${I.close}</button>
      </div>
      <div class="pl-progress">
        <span class="pl-time pl-cur">0:00</span>
        <input class="pl-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="Position dans la chanson">
        <span class="pl-time pl-dur">0:00</span>
      </div>
      <div class="pl-controls">
        <button class="pl-icon pl-prev" type="button" aria-label="Chanson précédente">${I.prev}</button>
        <button class="pl-play" type="button" aria-label="Lecture">${I.play}</button>
        <button class="pl-icon pl-next" type="button" aria-label="Chanson suivante">${I.next}</button>
        <span class="pl-sep" aria-hidden="true"></span>
        <button class="pl-icon pl-mute" type="button" aria-label="Couper le son">${I.vol}</button>
        <span class="pl-volume">
          <button class="pl-icon pl-small pl-down" type="button" aria-label="Baisser le volume">${I.minus}</button>
          <input class="pl-vol" type="range" min="0" max="100" step="5" aria-label="Volume">
          <button class="pl-icon pl-small pl-up" type="button" aria-label="Monter le volume">${I.plus}</button>
        </span>
      </div>
      <div class="pl-foot">
        <span class="pl-count"></span>
        <a class="pl-spotify" href="${SPOTIFY}" target="_blank" rel="noopener">la version complète →</a>
      </div>
    </div>`;
  document.body.appendChild(root);
  document.body.classList.add("has-player");

  const $ = (s) => root.querySelector(s);
  const audio = new Audio();
  audio.preload = "metadata";
  const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
  const save = () => {
    state.t = audio.currentTime || 0;
    try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  };

  // iPhone / iPad: le volume ne peut pas être changé par une page web (boutons du téléphone seulement)
  audio.volume = 0.5;
  const volumeWorks = Math.abs(audio.volume - 0.5) < 0.01;
  if (!volumeWorks) root.classList.add("no-volume");

  function load(i, time = 0) {
    state.i = (i + TRACKS.length) % TRACKS.length;
    const tr = TRACKS[state.i];
    audio.src = tr.src;
    if (time) audio.addEventListener("loadedmetadata", () => { if (time < audio.duration - 1) audio.currentTime = time; }, { once: true });
    const title = $(".pl-title");
    title.textContent = tr.title;
    title.classList.remove("is-long");
    requestAnimationFrame(() => title.classList.toggle("is-long", title.scrollWidth > title.parentElement.clientWidth));
    $(".pl-count").textContent = `Extrait ${state.i + 1} / ${TRACKS.length}`;
    syncTracks();
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${tr.title} (extrait)`, artist: "Shamy N", album: "Where It All Begins",
        artwork: [{ src: COVER, sizes: "640x640", type: "image/jpeg" }]
      });
    }
  }
  async function play() {
    try { await audio.play(); } catch (e) { setPlaying(false); }
  }
  function syncTracks() {
    document.querySelectorAll(".track[data-player-play]").forEach((b) => {
      const on = Number(b.dataset.playerPlay) === state.i;
      b.classList.toggle("is-current", on);
      b.classList.toggle("is-playing", on && state.playing);
      b.setAttribute("aria-pressed", String(on && state.playing));
    });
  }
  function setPlaying(p) {
    state.playing = p;
    document.documentElement.classList.toggle("music-playing", p);
    syncTracks();
    root.classList.toggle("is-playing", p);
    $(".pl-play").innerHTML = p ? I.pause : I.play;
    $(".pl-play").setAttribute("aria-label", p ? "Pause" : "Lecture");
    save();
  }
  function setVolume(v) {
    state.vol = Math.min(1, Math.max(0, Math.round(v * 20) / 20));
    audio.volume = state.vol;
    if (state.vol > 0 && state.muted) setMuted(false);
    $(".pl-vol").value = Math.round(state.vol * 100);
    $(".pl-vol").style.setProperty("--fill", `${state.vol * 100}%`);
    save();
  }
  function setMuted(m) {
    state.muted = m;
    audio.muted = m;
    $(".pl-mute").innerHTML = m ? I.mute : I.vol;
    $(".pl-mute").setAttribute("aria-label", m ? "Remettre le son" : "Couper le son");
    root.classList.toggle("is-muted", m);
    save();
  }
  function setOpen(o) {
    state.open = o;
    root.classList.toggle("is-open", o);
    $(".pl-launch").setAttribute("aria-expanded", String(o));
    save();
  }

  // Events
  $(".pl-launch").addEventListener("click", () => { setOpen(true); if (!state.playing) play(); });
  $(".pl-close").addEventListener("click", () => setOpen(false));
  $(".pl-play").addEventListener("click", () => (audio.paused ? play() : audio.pause()));
  $(".pl-prev").addEventListener("click", () => {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    load(state.i - 1); if (state.playing) play();
  });
  $(".pl-next").addEventListener("click", () => { load(state.i + 1); if (state.playing) play(); });
  $(".pl-mute").addEventListener("click", () => setMuted(!state.muted));
  $(".pl-down").addEventListener("click", () => setVolume(state.vol - 0.1));
  $(".pl-up").addEventListener("click", () => setVolume(state.vol + 0.1));
  $(".pl-vol").addEventListener("input", (e) => setVolume(e.target.value / 100));
  const seek = $(".pl-seek");
  let seeking = false;
  seek.addEventListener("input", () => {
    seeking = true;
    if (audio.duration) $(".pl-cur").textContent = fmt((seek.value / 1000) * audio.duration);
    seek.style.setProperty("--fill", `${seek.value / 10}%`);
  });
  seek.addEventListener("change", () => {
    if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration;
    seeking = false;
  });

  audio.addEventListener("play", () => { setPlaying(true); document.dispatchEvent(new CustomEvent("shamy:play", { detail: { i: state.i } })); });
  audio.addEventListener("pause", () => setPlaying(false));
  audio.addEventListener("ended", () => { load(state.i + 1); play(); });
  audio.addEventListener("loadedmetadata", () => { $(".pl-dur").textContent = fmt(audio.duration); });
  audio.addEventListener("timeupdate", () => {
    if (seeking || !audio.duration) return;
    const p = (audio.currentTime / audio.duration) * 1000;
    seek.value = p;
    seek.style.setProperty("--fill", `${p / 10}%`);
    $(".pl-cur").textContent = fmt(audio.currentTime);
  });
  addEventListener("pagehide", save);
  setInterval(() => { if (state.playing) save(); }, 3000);

  if ("mediaSession" in navigator) {
    navigator.mediaSession.setActionHandler("play", play);
    navigator.mediaSession.setActionHandler("pause", () => audio.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => { load(state.i - 1); play(); });
    navigator.mediaSession.setActionHandler("nexttrack", () => { load(state.i + 1); play(); });
  }

  // Boutons « Écouter ici » ailleurs sur la page
  document.querySelectorAll("[data-player-play]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      setOpen(true);
      if (btn.dataset.playerPlay !== "") {
        const i = Number(btn.dataset.playerPlay);
        if (i === state.i && !audio.paused) { audio.pause(); return; }
        if (i !== state.i) load(i);
      }
      play();
    });
  });

  // État initial (reprend où on était rendu sur la page précédente)
  const wasPlaying = state.playing;
  load(state.i, state.t);
  setVolume(state.vol);
  setMuted(state.muted);
  setOpen(state.open);
  setPlaying(false);
  if (wasPlaying) {
    play().then(() => { if (audio.paused) root.classList.add("needs-tap"); });
  }
  audio.addEventListener("play", () => root.classList.remove("needs-tap"));
})();
