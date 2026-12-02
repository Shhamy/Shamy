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
