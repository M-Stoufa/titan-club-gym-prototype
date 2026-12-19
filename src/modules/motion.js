/**
 * initMotion() – modern premium transition/animation effects
 * Guarded by window.__titanMotion to prevent double-initialisation when
 * the inline classic script (in index.html) runs before this module.
 */
export function initMotion() {
  if (window.__titanMotion) return;
  window.__titanMotion = true;

  // ── Helpers ──────────────────────────────────────────────────────
  const raf = (fn) => requestAnimationFrame(fn);
  const reduce = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Respect reduced-motion early
  if (reduce) {
    // Force all transitions/animations to instantaneous/visible
    const style = document.createElement('style');
    style.textContent = `
      *,
      *::before,
      *::after {
        animation-duration: .001ms !important;
        transition-duration: .001ms !important;
      }
      @keyframes ticker { from { transform: translateX(0); } to { transform: translateX(0); } }
      .is-scrolled { display: block !important; }
    `;
    document.head.appendChild(style);
  }

  // ── 1. Top scroll progress bar ────────────────────────────────────
  const progressBar = document.createElement('div');
  progressBar.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    height: 2px;
    background: linear-gradient(90deg, #8be832, #5cbb12);
    z-index: 9999;
    opacity: 0;
    transition: opacity .3s ease;
  `;
  document.body.appendChild(progressBar);

  let progressTimeout;
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percent = Math.min(100, (scrollTop / docHeight) * 100);
    progressBar.style.opacity = '1';
    progressBar.style.width = `${percent}%`;
    clearTimeout(progressTimeout);
    progressTimeout = setTimeout(() => {
      progressBar.style.opacity = '0';
    }, 1500);
  }, { passive: true });

  // ── 2. Hero load stagger entrance ─────────────────────────────────
  const hero = document.querySelector('.hero');
  if (hero && !reduce) {
    const tag = hero.querySelector('.hero__tag');
    const title = hero.querySelector('.hero__title');
    const lead = hero.querySelector('.hero__lead');
    const cta = hero.querySelector('.hero__actions');
    const meta = hero.querySelector('.hero__meta');

    if (tag) tag.style.opacity = '0', tag.style.transform = 'translateY(1rem)', tag.style.transition = 'opacity .6s ease, transform .6s ease';
    if (title) title.style.opacity = '0', title.style.transform = 'translateY(1rem)', title.style.transition = 'opacity .8s ease .2s, transform .8s ease .2s';
    if (lead) lead.style.opacity = '0', lead.style.transition = 'opacity .8s ease .4s';
    if (cta) cta.style.opacity = '0', cta.style.transition = 'opacity .8s ease .6s';
    if (meta) meta.style.opacity = '0', meta.style.transition = 'opacity .8s ease .8s';

    // simple load-stagger via setTimeout (no rAF dependency)
    if (tag) setTimeout(() => { tag.style.opacity = '1'; tag.style.transform = 'none'; }, 100);
    if (title) setTimeout(() => { title.style.opacity = '1'; title.style.transform = 'none'; }, 300);
    if (lead) setTimeout(() => { lead.style.opacity = '1'; }, 500);
    if (cta) setTimeout(() => { cta.style.opacity = '1'; }, 700);
    if (meta) setTimeout(() => { meta.style.opacity = '1'; }, 900);
  }

  // ── 3. Floating .hero__deco orb ───────────────────────────────────
  const deco = document.querySelector('.hero__deco');
  if (deco && !reduce) {
    let start = performance.now();
    function floatOrb(now) {
      const dy = Math.sin((now - start) / 800) * 12;
      deco.style.transform = `translateY(${dy}px)`;
      requestAnimationFrame(floatOrb);
    }
    requestAnimationFrame(floatOrb);
  }

  // ── 4. CTA glow/sheen ────────────────────────────────────────────
  const ctaPrimary = document.querySelector('.btn--primary');
  if (ctaPrimary && !reduce) {
    ctaPrimary.style.boxShadow = '0 0 0 1px rgba(139, 232, 50, 0.4)';
    let glowing = true;
    function toggleGlow() {
      if (!ctaPrimary.parentElement) return;
      ctaPrimary.style.boxShadow = glowing
        ? '0 4px 20px rgba(139, 232, 50, 0.4)'
        : '0 0 0 1px rgba(139, 232, 50, 0.4)';
      glowing = !glowing;
      setTimeout(toggleGlow, 2000);
    }
    toggleGlow();
  }

  // ── 5. IntersectionObserver one-shot scroll reveals ────────────────
  const revealTriggers = document.querySelectorAll(
    '.section-head, .card, .grid, .kids-grid, .prices-grid, ' +
    '.coach-card, .hours-card, .contact-card, .map-card, .site-footer'
  );

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry, i) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const stagger = el.dataset.revealStagger
          ? parseInt(el.dataset.revealStagger, 10)
          : 0;
        const delay = stagger * 80;
        setTimeout(() => {
          el.style.transition = 'opacity .6s var(--ease), transform .6s var(--ease)';
          el.style.opacity = '1';
          el.style.transform = 'none';
        }, reduce ? 0 : delay);
        // one-shot: unobserve so it doesn't re-trigger
        revealObserver.unobserve(el);
      });
    },
    {
      rootMargin: '0px 0px -20% 0px',
      threshold: 0.1,
    }
  );

  revealTriggers.forEach((el, i) => {
    if (reduce) {
      el.style.opacity = '1';
      el.style.transition = 'none';
    } else {
      el.style.opacity = '0';
      el.style.transition = 'opacity .6s ease, transform .6s ease';
      el.dataset.revealStagger = i;
      revealObserver.observe(el);
    }
  });

  // ── 6. Header .is-scrolled state ──────────────────────────────────
  const header = document.querySelector('.site-header');
  if (header) {
    let ticking = false;
    const updateScroll = () => {
      if (window.scrollY > 60) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.remove('is-scrolled');
      }
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(updateScroll);
        ticking = true;
      }
    }, { passive: true });
  }

  // ── 7. Mobile menu open animation + staggered nav links ─────────────
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileMenu = document.querySelector('.mobile-menu');
  if (menuToggle && mobileMenu) {
    let menuOpen = false;
    menuToggle.addEventListener('click', () => {
      menuOpen = !menuOpen;
      mobileMenu.hidden = !menuOpen;
      menuToggle.setAttribute('aria-expanded', menuOpen);
      mobileMenu.style.transition = 'max-height .4s ease, opacity .3s ease';
      if (menuOpen) {
        mobileMenu.style.maxHeight = mobileMenu.scrollHeight + 'px';
        mobileMenu.style.opacity = '1';
        // stagger nav links
        const links = mobileMenu.querySelectorAll('.mobile-nav a');
        links.forEach((lnk, idx) => {
          lnk.style.transition = `opacity .3s ease ${idx * 0.05}s, transform .3s ease ${idx * 0.05}s`;
          lnk.style.opacity = '1';
          lnk.style.transform = 'translateY(0)';
        });
      } else {
        mobileMenu.style.maxHeight = '0';
        mobileMenu.style.opacity = '0';
        const links = mobileMenu.querySelectorAll('.mobile-nav a');
        links.forEach((lnk) => {
          lnk.style.opacity = '0';
          lnk.style.transform = 'translateY(.5rem)';
        });
      }
    });
  }

  // ── 8. Touch press scale feedback ──────────────────────────────────
  const interactive = document.querySelectorAll(
    'button, .card, .coach-option, .contact-row, .tour-item, .poster, .price-card'
  );
  if (!reduce) {
    interactive.forEach((el) => {
      // tap feedback only on non-hover devices
      el.addEventListener('touchstart', () => { if (!window.__pressFlag) { el.style.transform = 'scale(0.97)'; window.__pressFlag = true; } }, { passive: true });
      el.addEventListener('touchend', () => { el.style.transform = ''; window.__pressFlag = false; }, { passive: true });
      el.addEventListener('touchcancel', () => { el.style.transform = ''; window.__pressFlag = false; }, { passive: true });
    });
  }

  // ── 9. Gallery expand/filter pop-in ────────────────────────────────
  const galleryItems = document.querySelectorAll('.tour-item:not([hidden])');
  galleryItems.forEach((item, idx) => {
    if (!reduce) {
      item.style.opacity = '0';
      item.style.transform = 'scale(0.95)';
      item.style.transition = `opacity .4s ease ${idx * 0.05}s, transform .4s ease ${idx * 0.05}s`;
      setTimeout(() => {
        item.style.opacity = '1';
        item.style.transform = 'none';
      }, 100 + idx * 40);
    }
  });

  // ── 10. Day-switch .class-row staggered row-in ─────────────────────
  const dayRows = document.querySelectorAll('.class-row');
  dayRows.forEach((row, idx) => {
    if (!reduce) {
      row.style.opacity = '0';
      row.style.transform = 'translateY(.5rem)';
      row.style.transition = `opacity .5s ease ${idx * 0.08}s, transform .5s ease ${idx * 0.08}s`;
      setTimeout(() => {
        row.style.opacity = '1';
        row.style.transform = 'none';
      }, 200 + idx * 60);
    }
  });

  // ── 11. Form result slide-up ───────────────────────────────────────
  const formErr = document.getElementById('cfRes');
  if (formErr) {
    formErr.style.opacity = '0';
    formErr.style.transition = 'opacity .4s ease, transform .2s ease';
    setTimeout(() => {
      formErr.style.opacity = '1';
    }, 100);
  }

  // ── 12. Enhanced lightbox dialog transform ──────────────────────────
  const lightbox = document.querySelector('.lightbox');
  if (lightbox) {
    const dialog = document.querySelector('.lightbox__dialog');
    if (dialog) {
      // Override existing transitions for smoother feel
      dialog.style.transition = 'transform .25s var(--ease), opacity .25s ease';
    }
  }

  // ── 13. Optional scroll-to-top button ──────────────────────────────
  const scrollTopBtn = document.createElement('button');
  scrollTopBtn.style.cssText = `
    position: fixed;
    bottom: 2rem;
    right: 2rem;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: #070907;
    border: 1px solid rgba(139, 232, 50, 0.3);
    color: #8be832;
    font-size: 1.2rem;
    cursor: pointer;
    opacity: 0;
    z-index: 99;
    transition: opacity .3s ease, background .2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
  `;
  scrollTopBtn.innerHTML = '↑';
  scrollTopBtn.title = 'Remontier';
  document.body.appendChild(scrollTopBtn);

  window.addEventListener('scroll', () => {
    if (window.scrollY > 300) {
      scrollTopBtn.style.opacity = '1';
    } else {
      scrollTopBtn.style.opacity = '0';
    }
  });

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
}