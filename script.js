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

// Extracts carousel
document.querySelectorAll(".carousel").forEach((carousel) => {
  const track = carousel.querySelector(".track");
  const section = carousel.closest("section");
  const buttons = section.querySelectorAll(".car-btn");
  const cards = Array.from(track.children);
  const dots = document.createElement("div");
  dots.className = "car-dots";
  dots.setAttribute("aria-hidden", "true");
  cards.forEach(() => dots.appendChild(document.createElement("span")));
  carousel.appendChild(dots);

  const step = () => (cards[0] ? cards[0].getBoundingClientRect().width + 20 : track.clientWidth);
  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 4;
    buttons.forEach((b) => {
      b.disabled = Number(b.dataset.dir) < 0 ? track.scrollLeft <= 4 : track.scrollLeft >= max;
    });
    const index = Math.round(track.scrollLeft / step());
    Array.from(dots.children).forEach((d, i) => d.classList.toggle("on", i === Math.min(index, cards.length - 1)));
  };
  buttons.forEach((b) => b.addEventListener("click", () => track.scrollBy({ left: Number(b.dataset.dir) * step(), behavior: "smooth" })));
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); track.scrollBy({ left: step() }); }
    if (e.key === "ArrowLeft") { e.preventDefault(); track.scrollBy({ left: -step() }); }
  });
  track.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  window.addEventListener("resize", update);
  update();
});
