const root = document.documentElement;
root.classList.add('js');

const loader = document.getElementById('loader');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hideLoader() {
  if (!loader) return;
  loader.classList.add('is-hidden');
  setTimeout(() => loader.remove(), 900);
}

let fellBack = false;

function enableFallback(reason) {
  fellBack = true;
  console.warn('Mode simplifié (sans 3D) :', reason);
  root.classList.add('no-webgl');
  root.classList.remove('webgl-ready');
  const note = document.getElementById('fallback-note');
  if (note) note.hidden = false;
  hideLoader();
}

/* ---------- Interface (independante de la 3D) ---------- */

function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window) || reduced) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.15 });
  items.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 3) * 90}ms`;
    io.observe(el);
  });
}

function initMenu() {
  const btn = document.getElementById('nav-toggle');
  const nav = document.getElementById('nav');
  if (!btn || !nav) return;
  const set = (open) => {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
}

function initHours() {
  const now = new Date();
  const day = now.getDay();
  const row = document.querySelector(`.hours tr[data-day="${day}"]`);
  if (row) row.classList.add('is-today');
  const status = document.getElementById('open-status');
  if (!status) return;
  const h = now.getHours() + now.getMinutes() / 60;
  const open = day >= 1 && day <= 5 ? h >= 8.5 && h < 19.5 : day === 6 ? h >= 9 && h < 18 : false;
  status.textContent = open ? 'Ouvert actuellement' : 'Fermé actuellement';
  status.classList.toggle('is-closed', !open);
}

function initForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  const ok = document.getElementById('form-ok');
  const rules = {
    nom: (v) => (v.trim().length >= 2 ? '' : 'Veuillez indiquer votre nom (2 caractères minimum).'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Veuillez saisir une adresse e-mail valide.'),
    message: (v) => (v.trim().length >= 10 ? '' : 'Votre message doit contenir au moins 10 caractères.')
  };
  const check = (name) => {
    const input = form.elements[name];
    const msg = rules[name](input.value);
    document.getElementById(`${name}-err`).textContent = msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  };
  Object.keys(rules).forEach((name) => {
    form.elements[name].addEventListener('blur', () => check(name));
    form.elements[name].addEventListener('input', () => {
      if (form.elements[name].getAttribute('aria-invalid') === 'true') check(name);
    });
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ok.hidden = true;
    const results = Object.keys(rules).map(check);
    const firstBad = Object.keys(rules).find((n) => form.elements[n].getAttribute('aria-invalid') === 'true');
    if (results.includes(false)) {
      form.elements[firstBad].focus();
      return;
    }
    // Aucun envoi reseau : demonstration uniquement.
    const prenom = form.elements.nom.value.trim().split(/\s+/)[0];
    ok.textContent = `Merci ${prenom}, votre message a bien été pris en compte. L'équipe vous répondra rapidement.`;
    ok.hidden = false;
    form.reset();
    Object.keys(rules).forEach((n) => form.elements[n].removeAttribute('aria-invalid'));
  });
}

/* ---------- Scene 3D ---------- */

async function initScene() {
  const canvas = document.getElementById('scene');
  const [{ createScene }, { createWorld }, { createScrollRig }] = await Promise.all([
    import('./scene.js'),
    import('./objects.js'),
    import('./scroll.js')
  ]);

  if (fellBack) return;
  const ctx = await createScene(canvas);
  if (fellBack) { ctx.stop(); ctx.renderer.dispose(); return; }
  const world = createWorld(ctx.scene);
  // scene.environmentIntensity n'existe qu'a partir de r162 : on regle les materiaux
  ctx.scene.traverse((o) => {
    const mats = o.material ? [].concat(o.material) : [];
    mats.forEach((m) => { if ('envMapIntensity' in m) m.envMapIntensity = 0.5; });
  });
  world.state.reduced = reduced;
  const rig = createScrollRig({ camera: ctx.camera, lights: ctx.lights, world, canvasHost: canvas, reduced });

  ctx.onFrame((t, dt) => {
    world.update(t, dt);
    rig.update(t, dt);
  });

  ctx.renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    ctx.stop();
    enableFallback('contexte WebGL perdu');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx.stop();
    else if (!root.classList.contains('no-webgl')) ctx.start();
  });

  rig.update(0, 0.016);
  ctx.renderOnce();
  ctx.start();
  root.classList.add('webgl-ready');
  hideLoader();
}

function boot() {
  initReveal();
  initMenu();
  initHours();
  initForm();

  // Securite : ne jamais bloquer l'utilisateur derriere le loader
  const safety = setTimeout(() => {
    if (!root.classList.contains('webgl-ready')) enableFallback('délai de chargement dépassé');
  }, 15000);

  initScene()
    .then(() => clearTimeout(safety))
    .catch((err) => {
      clearTimeout(safety);
      enableFallback(err && err.message ? err.message : err);
    });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
