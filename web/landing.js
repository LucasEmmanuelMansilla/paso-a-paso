const PLAY_URL = "https://play.google.com/store/apps/details?id=com.saludapp";

const APPS = {
  instagram: {
    name: "Instagram",
    steps: "4.280",
    remain: "20",
    available: "42",
    cost: "10",
  },
  tiktok: {
    name: "TikTok",
    steps: "4.280",
    remain: "20",
    available: "42",
    cost: "15",
  },
  youtube: {
    name: "YouTube",
    steps: "4.280",
    remain: "20",
    available: "8",
    cost: "10",
  },
};

function $(sel, root = document) {
  return root.querySelector(sel);
}

function $all(sel, root = document) {
  return [...root.querySelectorAll(sel)];
}

function bindPlayLinks() {
  $all("[data-play]").forEach((el) => {
    el.setAttribute("href", PLAY_URL);
    el.setAttribute("rel", "noopener noreferrer");
    el.setAttribute("target", "_blank");
  });
}

function closeMenu(btn, nav) {
  nav.classList.remove("is-open");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-label", "Abrir menú");
}

function bindMenu() {
  const btn = $(".menu-btn");
  const nav = $(".nav");
  if (!btn || !nav) {
    return;
  }

  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu(btn, nav));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      closeMenu(btn, nav);
      btn.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (!nav.classList.contains("is-open")) {
      return;
    }
    if (nav.contains(event.target) || btn.contains(event.target)) {
      return;
    }
    closeMenu(btn, nav);
  });
}

function setLock(appKey) {
  const app = APPS[appKey];
  const card = $("[data-lock-card]");
  if (!app || !card) {
    return;
  }
  $("[data-lock-name]").textContent = app.name.toUpperCase();
  $("[data-lock-steps]").textContent = `Hoy llevas ${app.steps} pasos`;
  $("[data-lock-remain]").textContent =
    `Te faltan ${app.remain} pasos para desbloquear 1 minuto.`;
  $("[data-lock-available]").textContent = `${app.available} min`;
  $("[data-lock-cost]").textContent = `${app.cost} min`;
  $("[data-lock-cta]").textContent = `Usar créditos · ${app.cost} min`;
  card.classList.remove("shake");
  void card.offsetWidth;
  card.classList.add("shake");
  $all("[data-app]").forEach((btn) => {
    const on = btn.dataset.app === appKey;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", String(on));
  });
}

function bindDemo() {
  $all("[data-app]").forEach((btn) => {
    btn.addEventListener("click", () => setLock(btn.dataset.app));
  });
}

function formatEs(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function minutesFrom(goal, perMinute) {
  return Math.floor(goal / perMinute);
}

function bindCalculator() {
  const root = $("[data-calc]");
  if (!root) {
    return;
  }
  let perMinute = 100;
  let goal = 6000;

  const paint = () => {
    const mins = minutesFrom(goal, perMinute);
    $("[data-calc-minutes]", root).textContent = String(mins);
    $("[data-calc-copy]", root).textContent =
      `${formatEs(goal)} pasos. ${mins} minutos de Instagram.`;
    $all("[data-steps]", root).forEach((el) => {
      const on = Number(el.dataset.steps) === perMinute;
      el.classList.toggle("is-on", on);
      el.setAttribute("aria-pressed", String(on));
    });
    $all("[data-goal]", root).forEach((el) => {
      const on = Number(el.dataset.goal) === goal;
      el.classList.toggle("is-on", on);
      el.setAttribute("aria-pressed", String(on));
    });
  };

  $all("[data-steps]", root).forEach((el) => {
    el.addEventListener("click", () => {
      perMinute = Number(el.dataset.steps);
      paint();
    });
  });
  $all("[data-goal]", root).forEach((el) => {
    el.addEventListener("click", () => {
      goal = Number(el.dataset.goal);
      paint();
    });
  });
  paint();
}

bindPlayLinks();
bindMenu();
bindDemo();
bindCalculator();
