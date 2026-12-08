const root = document.documentElement;
root.classList.add('js');

const loader = document.getElementById('loader');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduced = reducedMotion.matches;
let fellBack = false;

function hideLoader() {
  if (!loader || loader.classList.contains('is-hidden')) return;
  loader.classList.add('is-hidden');
  window.setTimeout(() => loader.remove(), 900);
}

function enableFallback(reason) {
  if (fellBack) return;
  fellBack = true;
  console.warn('Mode simplifié (sans 3D) :', reason);
  root.classList.add('no-webgl');
  root.classList.remove('webgl-ready');
  const note = document.getElementById('fallback-note');
  if (note) note.hidden = false;
  hideLoader();
}

function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduced) {
    items.forEach((element) => element.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });

  items.forEach((element, index) => {
    element.style.setProperty('--reveal-delay', `${(index % 4) * 70}ms`);
    observer.observe(element);
  });
}

function initHeaderAndNavigation() {
  const header = document.querySelector('.site-header');
  const button = document.getElementById('nav-toggle');
  const nav = document.getElementById('nav');
  const sections = [...document.querySelectorAll('[data-scene]')];
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  const sceneLinks = [...document.querySelectorAll('.scene-nav a')];
  if (!header || !button || !nav) return;

  let lastFocused = null;
  const focusable = () => [button, ...nav.querySelectorAll('a[href]')];
  const setMenu = (open, restoreFocus = true) => {
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    if (open) {
      lastFocused = document.activeElement;
      window.setTimeout(() => nav.querySelector('a')?.focus(), 60);
    } else if (restoreFocus && lastFocused && document.activeElement !== button) {
      lastFocused.focus();
    }
  };

  button.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'));
  navLinks.forEach((link) => link.addEventListener('click', () => {
    const target = document.querySelector(link.hash);
    setMenu(false, false);
    if (!target) return;
    target.setAttribute('tabindex', '-1');
    window.requestAnimationFrame(() => target.focus({ preventScroll: true }));
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }));
  document.addEventListener('pointerdown', (event) => {
    if (nav.classList.contains('is-open') && !nav.contains(event.target) && !button.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false);
    if (event.key !== 'Tab' || !nav.classList.contains('is-open')) return;
    const items = focusable();
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  const update = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
    const marker = window.scrollY + window.innerHeight * 0.45;
    let activeIndex = 0;
    sections.forEach((section, index) => {
      if (marker >= section.offsetTop) activeIndex = index;
    });
    const activeId = sections[activeIndex]?.id;
    navLinks.forEach((link) => link.classList.toggle('is-active', link.hash === `#${activeId}`));
    sceneLinks.forEach((link, index) => {
      const active = index === activeIndex;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 860 && nav.classList.contains('is-open')) setMenu(false);
    update();
  }, { passive: true });
  update();
}

function getParisTime() {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const days = { dim: 0, lun: 1, mar: 2, mer: 3, jeu: 4, ven: 5, sam: 6 };
  return { day: days[values.weekday.slice(0, 3).toLowerCase()], time: Number(values.hour) + Number(values.minute) / 60 };
}

function initHours() {
  const status = document.getElementById('open-status');
  const refresh = () => {
    const { day, time } = getParisTime();
    document.querySelectorAll('.hours tr').forEach((row) => row.classList.toggle('is-today', Number(row.dataset.day) === day));
    if (!status) return;
    const open = day >= 1 && day <= 5 ? time >= 8.5 && time < 19.5 : day === 6 && time >= 9 && time < 18;
    status.textContent = open ? 'Ouvert maintenant' : 'Actuellement fermé';
    status.classList.toggle('is-closed', !open);
  };
  refresh();
  window.setInterval(refresh, 60000);
}

function initForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  const confirmation = document.getElementById('form-ok');
  const rules = {
    nom: (value) => value.trim().length >= 2 ? '' : 'Indiquez votre nom (2 caractères minimum).',
    email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) ? '' : 'Saisissez une adresse e-mail valide.',
    message: (value) => value.trim().length >= 10 ? '' : 'Votre message doit contenir au moins 10 caractères.'
  };
  const check = (name) => {
    const input = form.elements[name];
    const message = rules[name](input.value);
    document.getElementById(`${name}-err`).textContent = message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    return !message;
  };

  Object.keys(rules).forEach((name) => {
    form.elements[name].addEventListener('blur', () => check(name));
    form.elements[name].addEventListener('input', () => {
      if (form.elements[name].getAttribute('aria-invalid') === 'true') check(name);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    confirmation.hidden = true;
    const valid = Object.keys(rules).map(check);
    const firstInvalid = Object.keys(rules).find((name) => form.elements[name].getAttribute('aria-invalid') === 'true');
    if (valid.includes(false)) { form.elements[firstInvalid].focus(); return; }
    confirmation.textContent = 'Message validé. Ce site est une démonstration : aucune donnée n’a été transmise.';
    confirmation.hidden = false;
  });
}

function initUtilities() {
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
}

async function initScene() {
  const canvas = document.getElementById('scene');
  const [{ createScene }, { createWorld }, { createScrollRig }] = await Promise.all([
    import('./scene.js'), import('./objects.js'), import('./scroll.js')
  ]);

  if (fellBack) return;
  const context = await createScene(canvas, { reduced });
  if (fellBack) { context.stop(); context.dispose(); return; }

  const world = createWorld(context.scene, { reduced, quality: context.quality });
  context.scene.traverse((object) => {
    const materials = object.material ? [].concat(object.material) : [];
    materials.forEach((material) => { if ('envMapIntensity' in material) material.envMapIntensity = 0.55; });
  });
  const rig = createScrollRig({ camera: context.camera, lights: context.lights, world, canvasHost: canvas, reduced });

  context.onFrame((time, delta) => {
    world.update(time, delta);
    rig.update(time, delta);
  });

  context.renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    context.stop();
    enableFallback('contexte WebGL perdu');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) context.stop();
    else if (!root.classList.contains('no-webgl') && !reduced) context.start();
  });

  rig.update(0, 0.016);
  world.update(0, 0);
  context.renderOnce();
  if (reduced) {
    let pendingRender = false;
    const renderStaticView = () => {
      if (pendingRender) return;
      pendingRender = true;
      window.requestAnimationFrame(() => {
        rig.update(0, 1);
        context.renderOnce();
        pendingRender = false;
      });
    };
    window.addEventListener('scroll', renderStaticView, { passive: true });
    window.addEventListener('resize', renderStaticView, { passive: true });
  } else {
    context.start();
  }
  root.classList.add('webgl-ready');
  hideLoader();
}

function boot() {
  initReveal();
  initHeaderAndNavigation();
  initHours();
  initForm();
  initUtilities();

  const safety = window.setTimeout(() => {
    if (!root.classList.contains('webgl-ready')) enableFallback('délai de chargement dépassé');
  }, 12000);

  initScene().then(() => window.clearTimeout(safety)).catch((error) => {
    window.clearTimeout(safety);
    enableFallback(error?.message || error);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
