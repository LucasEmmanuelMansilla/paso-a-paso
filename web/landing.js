const TICKS = 60;

const $ = (sel, root = document) => root.querySelector(sel);
const $all = (sel, root = document) => [...root.querySelectorAll(sel)];
const formatSteps = n => new Intl.NumberFormat('es-ES').format(n);
const minutesLabel = n => (n === 1 ? '1 minuto' : `${n} minutos`);

/** La esfera se llena con 60 minutos, igual que en la app. */
const dialPercent = minutes => (Math.min(minutes, 60) / 60) * 100;

/** Misma geometría que src/components/Dial.tsx: 60 marcas y una aguja. */
function setDial(dial, percent) {
  const on = Math.round((percent / 100) * TICKS);
  const paths = { off: '', 'off-major': '', on: '', 'on-major': '' };
  for (let i = 0; i < TICKS; i++) {
    const angle = (i / TICKS) * Math.PI * 2;
    const major = i % 5 === 0;
    const point = r =>
      `${(120 + Math.sin(angle) * r).toFixed(1)} ${(120 - Math.cos(angle) * r).toFixed(1)}`;
    const key = (i < on ? 'on' : 'off') + (major ? '-major' : '');
    paths[key] += `M${point(116)}L${point(major ? 100 : 106)}`;
  }
  Object.keys(paths).forEach(key => $(`.${key}`, dial).setAttribute('d', paths[key]));
  $('.hand', dial).style.transform = `rotate(${percent * 3.6}deg)`;
}

function bindCalculator() {
  const root = $('[data-calc]');
  if (!root) {
    return;
  }
  const state = { steps: 100, goal: 6000 };

  const paint = () => {
    const minutes = Math.floor(state.goal / state.steps);
    $('[data-calc-min]', root).textContent = String(minutes);
    $('[data-calc-copy]', root).textContent =
      `Con ${formatSteps(state.goal)} pasos al día ganas ${minutes} min.`;
    setDial($('.dial', root), dialPercent(minutes));
    $all('[data-steps]', root).forEach(el => {
      el.setAttribute('aria-pressed', String(Number(el.dataset.steps) === state.steps));
    });
    $all('[data-goal]', root).forEach(el => {
      el.setAttribute('aria-pressed', String(Number(el.dataset.goal) === state.goal));
    });
  };

  $all('[data-steps]', root).forEach(el => {
    el.addEventListener('click', () => {
      state.steps = Number(el.dataset.steps);
      paint();
    });
  });
  $all('[data-goal]', root).forEach(el => {
    el.addEventListener('click', () => {
      state.goal = Number(el.dataset.goal);
      paint();
    });
  });
}

/** La pantalla de bloqueo con las reglas de la app: un solo total de minutos para todas las apps. */
function bindDemo() {
  const root = $('[data-demo]');
  if (!root) {
    return;
  }
  const START = 42;
  const PROPOSED = 10;
  const state = { app: 'Instagram', minutes: START, selected: PROPOSED, until: {} };
  let timer = null;

  const el = name => $(`[data-demo-${name}]`, root);
  const note = text => {
    el('note').textContent = text;
  };
  const remainingMs = () => Math.max(0, (state.until[state.app] ?? 0) - Date.now());
  const clock = ms => {
    const total = Math.ceil(ms / 1000);
    const pad = n => String(n).padStart(2, '0');
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  };

  const paint = () => {
    const left = remainingMs();
    const free = left > 0;
    const empty = !free && state.minutes === 0;
    const title = `${state.app} está ${free ? 'libre' : 'bloqueada'}`;
    state.selected = Math.max(1, Math.min(state.selected, state.minutes || 1));

    el('badge').textContent = state.app[0];
    if (el('title').textContent !== title) {
      el('title').textContent = title;
    }
    el('min').textContent = free ? clock(left) : String(state.minutes);
    el('min').classList.toggle('is-clock', free);
    el('unit').hidden = free;
    el('hint').hidden = !empty;
    setDial($('.dial', root), dialPercent(free ? left / 60000 : state.minutes));

    el('ready').hidden = free || empty;
    el('free').hidden = !free;
    el('empty').hidden = !empty;
    el('selected').textContent = String(state.selected);
    el('less').disabled = state.selected <= 1;
    el('more').disabled = state.selected >= state.minutes;
    el('use').textContent = `Usar ${minutesLabel(state.selected)}`;
    el('open').textContent = `Abrir ${state.app}`;
    el('reset').hidden = state.minutes === START && !free;
    $all('[data-app]', root).forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.app === state.app));
    });

    if (free && timer == null) {
      timer = setInterval(paint, 1000);
    } else if (!free && timer != null) {
      clearInterval(timer);
      timer = null;
    }
  };

  const actions = {
    less: () => {
      state.selected -= 1;
    },
    more: () => {
      state.selected += 1;
    },
    use: () => {
      const used = state.selected;
      state.minutes -= used;
      state.until[state.app] = Date.now() + used * 60000;
      state.selected = PROPOSED;
      const rest = state.minutes === 0 ? 'Ya no te quedan.' : `Te quedan ${state.minutes}.`;
      note(`Usaste ${minutesLabel(used)}. ${rest}`);
    },
    exit: () => note('Sales sin usar minutos.'),
    open: () => note(`En tu teléfono, aquí se abre ${state.app}.`),
    walk: () => {
      state.minutes += PROPOSED;
      state.selected = PROPOSED;
      note(`Caminas ${formatSteps(PROPOSED * 100)} pasos y ganas ${minutesLabel(PROPOSED)}.`);
    },
    paso: () => note('En tu teléfono, aquí se abre Paso a Paso.'),
    reset: () => {
      state.minutes = START;
      state.selected = PROPOSED;
      state.until = {};
      note('');
    },
  };

  Object.keys(actions).forEach(name => {
    el(name).addEventListener('click', () => {
      actions[name]();
      paint();
      // Si el botón pulsado desaparece, el foco pasa al botón principal del nuevo estado.
      if (!el(name).offsetParent) {
        $('.screen-lock > :not([hidden]) .ui-btn', root).focus({ preventScroll: true });
      }
    });
  });
  $all('[data-app]', root).forEach(btn => {
    btn.addEventListener('click', () => {
      state.app = btn.dataset.app;
      state.selected = PROPOSED;
      note('');
      paint();
    });
  });
}

/** En el móvil, el botón fijo aparece cuando el de la portada ya no se ve. */
function bindMobileCta() {
  const cta = $('.mobile-cta');
  const heroButton = $('.hero .btn');
  if (!cta || !heroButton || !window.IntersectionObserver) {
    return;
  }
  new window.IntersectionObserver(([entry]) => {
    cta.classList.toggle('is-on', !entry.isIntersecting && entry.boundingClientRect.top < 0);
  }).observe(heroButton);
}

bindCalculator();
bindDemo();
bindMobileCta();
