/* ==========================================================
   ARTHIX — Shared site interactions (all pages)
   ========================================================== */

// 👉 Waitlist form: paste your free Formspree endpoint here (see README)
//    Example: 'https://formspree.io/f/abcdwxyz'
const FORM_ENDPOINT = '';

document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Navbar on scroll + back-to-top ---------- */
  const nav = $('#nav');
  const toTop = $('#toTop');
  let demoInView = false;
  const onScroll = () => {
    const y = window.scrollY;
    nav?.classList.toggle('scrolled', y > 20);
    toTop?.classList.toggle('show', y > 700 && !demoInView);
  };
  // Hide back-to-top while an interactive demo window is on screen (it would cover buttons on mobile)
  const demoWins = $$('.app-window, .connect');
  if (demoWins.length && 'IntersectionObserver' in window) {
    const visible = new Set();
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      demoInView = visible.size > 0;
      onScroll();
    }, { threshold: 0.05 });
    demoWins.forEach(w => obs.observe(w));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop?.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Mobile menu ---------- */
  const burger = $('#burger');
  const links = $('#navLinks');
  if (burger && links) {
    const closeMenu = () => {
      burger.classList.remove('open');
      links.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    };
    burger.addEventListener('click', () => {
      const open = !links.classList.contains('open');
      burger.classList.toggle('open', open);
      links.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
    });
    $$('a', links).forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- Reveal on scroll (staggered) ---------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const siblings = $$(':scope > .reveal', el.parentElement);
        const idx = Math.max(0, siblings.indexOf(el));
        el.style.transitionDelay = `${Math.min(idx * 80, 400)}ms`;
        el.classList.add('in');
        revealObs.unobserve(el);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    revealEls.forEach(el => revealObs.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------- Animated counters ---------- */
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const duration = 1600;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { animateCount(e.target); countObs.unobserve(e.target); }
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach(el => countObs.observe(el));

  /* ---------- Pricing toggle ---------- */
  const sw = $('#billingSwitch');
  if (sw) {
    sw.addEventListener('click', () => {
      const yearly = sw.classList.toggle('on');
      sw.setAttribute('aria-pressed', String(yearly));
      $('#lblM')?.classList.toggle('active', !yearly);
      $('#lblY')?.classList.toggle('active', yearly);
      $$('.amt').forEach(a => {
        const v = yearly ? a.dataset.y : a.dataset.m;
        a.textContent = Number(v).toLocaleString('en-IN');
      });
    });
  }

  /* ---------- Card spotlight ---------- */
  $$('.feature, .explore-card').forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Hero mockup 3D tilt (desktop only) ---------- */
  const mock = $('.tilt');
  const visual = $('.hero-visual');
  if (mock && visual && window.matchMedia('(hover: hover) and (min-width: 1025px)').matches) {
    visual.addEventListener('pointermove', (e) => {
      const r = visual.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      mock.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`;
    });
    visual.addEventListener('pointerleave', () => { mock.style.transform = ''; });
  }

  /* ---------- Waitlist form ---------- */
  const form = $('#waitlistForm');
  if (form) {
    const status = $('#formStatus');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#name'), email = $('#email');
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      name.classList.toggle('invalid', !name.value.trim());
      email.classList.toggle('invalid', !emailOk);
      if (!name.value.trim() || !emailOk) {
        status.className = 'form-status err';
        status.textContent = 'Please enter your name and a valid email.';
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = 'Joining…';

      try {
        if (FORM_ENDPOINT) {
          const res = await fetch(FORM_ENDPOINT, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: new FormData(form),
          });
          if (!res.ok) throw new Error('Request failed');
        } else {
          console.warn('Arthix: FORM_ENDPOINT is empty in js/main.js — submissions are not being saved yet.');
        }
        status.className = 'form-status ok';
        status.textContent = `🎉 Thanks ${name.value.trim().split(' ')[0]}! You're on the Arthix waitlist.`;
        form.reset();
      } catch (err) {
        status.className = 'form-status err';
        status.textContent = 'Something went wrong. Please try again in a moment.';
      } finally {
        btn.disabled = false;
        btn.textContent = 'Join the waitlist';
      }
    });
  }
});
