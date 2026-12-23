(function () {
  'use strict';

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReduced = () => reducedQuery.matches;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ============================================================
     TOAST NOTIFICATION HELPER
     ============================================================ */
  const toastRoot = document.getElementById('toast-root');
  let toastTimeout = null;
  function showToast(msg) {
    if (!toastRoot) return;
    const pill = document.createElement('div');
    pill.className = 'liquid-glass-pill px-5 py-2.5 text-xs font-medium text-inkPrimary';
    pill.textContent = msg;
    toastRoot.innerHTML = '';
    toastRoot.appendChild(pill);
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => { toastRoot.innerHTML = ''; }, 2600);
  }

  /* ============================================================
     CURSOR-REACTIVE LIQUID GLASS SPECULAR GLARE (--mx / --my)
     ============================================================ */
  let glareRaf = null;
  let latestPointerEvent = null;
  document.addEventListener('pointermove', (e) => {
    if (prefersReduced()) return;
    latestPointerEvent = e;
    if (glareRaf) return;
    glareRaf = requestAnimationFrame(() => {
      glareRaf = null;
      if (!latestPointerEvent) return;
      const card = latestPointerEvent.target.closest('.liquid-glass, .liquid-glass-pill, .liquid-glass-strong');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      card.style.setProperty('--mx', `${(((latestPointerEvent.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(((latestPointerEvent.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
    });
  }, { passive: true });

  /* ============================================================
     COLLAPSIBLE LIQUID GLASS NAV CAPSULE & ACTIVE THUMB
     ============================================================ */
  const navHeader = document.getElementById('nav-header');
  const navCapsule = document.getElementById('nav-capsule');
  const navToggleBtn = document.getElementById('nav-toggle-btn');
  const mobileNavMenu = document.getElementById('mobile-nav-menu');
  const navItems = Array.from(document.querySelectorAll('.nav-item'));
  const navActiveThumb = document.getElementById('nav-active-thumb');
  let isNavOpen = false;
  let currentNavIdx = 0;

  function setActiveNavItem(targetEl) {
    if (!targetEl || !navActiveThumb) return;
    const idx = navItems.indexOf(targetEl);
    if (idx !== -1) currentNavIdx = idx;
    navItems.forEach((btn) => {
      const isMatch = btn === targetEl;
      btn.classList.toggle('text-inkPrimary', isMatch);
      btn.classList.toggle('text-inkSecondary', !isMatch);
    });
    if (window.innerWidth < 1024) return;
    const width = targetEl.offsetWidth;
    if (width <= 0) return;
    navActiveThumb.style.width = `${width}px`;
    navActiveThumb.style.transform = `translate3d(${Math.max(0, targetEl.offsetLeft - 4)}px, 0, 0)`;
  }

  const remeasureNav = () => setActiveNavItem(navItems[currentNavIdx] || navItems[0]);

  function syncMobileMenuVisibility() {
    if (!mobileNavMenu) return;
    const isMobile = window.innerWidth < 1024;
    const showMobile = isNavOpen && isMobile;
    mobileNavMenu.classList.toggle('is-open', showMobile);
    mobileNavMenu.classList.toggle('pointer-events-none', !showMobile);
    mobileNavMenu.classList.toggle('pointer-events-auto', showMobile);
    mobileNavMenu.setAttribute('aria-hidden', showMobile ? 'false' : 'true');
  }

  function openNav() {
    if (isNavOpen) return;
    isNavOpen = true;
    if (navCapsule) navCapsule.setAttribute('data-open', 'true');
    if (navToggleBtn) {
      navToggleBtn.setAttribute('aria-expanded', 'true');
      navToggleBtn.setAttribute('aria-label', 'Close navigation menu');
    }
    syncMobileMenuVisibility();
    if (window.innerWidth >= 1024) {
      requestAnimationFrame(remeasureNav);
      setTimeout(remeasureNav, 440);
    }
  }

  function closeNav(restoreFocus = false) {
    if (!isNavOpen) return;
    isNavOpen = false;
    if (navCapsule) navCapsule.setAttribute('data-open', 'false');
    if (navToggleBtn) {
      navToggleBtn.setAttribute('aria-expanded', 'false');
      navToggleBtn.setAttribute('aria-label', 'Open navigation menu');
    }
    syncMobileMenuVisibility();
    if (restoreFocus && navToggleBtn && typeof navToggleBtn.focus === 'function') {
      navToggleBtn.focus();
    }
  }

  if (navToggleBtn) {
    navToggleBtn.addEventListener('click', () => {
      if (isNavOpen) closeNav(false);
      else openNav();
    });
  }

  document.addEventListener('click', (e) => {
    if (isNavOpen && navHeader && !navHeader.contains(e.target)) {
      closeNav(false);
    }
  });

  /* ============================================================
     GSAP / SCROLLTRIGGER / LENIS & SHARED SCROLL STATE
     ============================================================ */
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (!prefersReduced() && typeof window.Lenis !== 'undefined' && hasGSAP) {
    try {
      lenis = new Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } catch {
      lenis = null;
    }
  }

  let horizontalST = null;
  const navProgressLine = document.getElementById('nav-progress-line');
  const panelOrder = ['#panel-profile', '#panel-education', '#panel-experience', '#panel-techstack', '#panel-seminars', '#panel-work'];

  function updateScrollProgress() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (navProgressLine) {
      navProgressLine.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / max))})`;
    }
    const certSection = document.getElementById('certificates');
    if (certSection && certSection.getBoundingClientRect().top <= window.innerHeight * 0.45) {
      setActiveNavItem(navItems[6]);
      return;
    }
    if (!horizontalST) {
      let activeIdx = 0;
      panelOrder.forEach((sel, i) => {
        const el = document.querySelector(sel);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.45) activeIdx = i;
      });
      setActiveNavItem(navItems[activeIdx]);
    } else if (horizontalST.isActive === false && window.scrollY < horizontalST.start) {
      setActiveNavItem(navItems[0]);
    } else if (horizontalST.isActive === false && window.scrollY >= horizontalST.end) {
      setActiveNavItem(navItems[5]);
    }
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', () => {
    syncMobileMenuVisibility();
    remeasureNav();
  });

  requestAnimationFrame(remeasureNav);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      remeasureNav();
      if (hasGSAP) ScrollTrigger.refresh();
    }).catch(() => {});
  }
  updateScrollProgress();

  document.querySelectorAll('.jump-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      const sel = el.dataset.jump || el.getAttribute('href');
      if (!sel) return;
      e.preventDefault();
      closeNav(false);
      if (sel === '#hero') {
        if (lenis) lenis.scrollTo(0, { duration: 0.95 });
        else window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
        return;
      }
      const pIdx = panelOrder.indexOf(sel);
      if (pIdx !== -1 && horizontalST && window.innerWidth >= 1024 && window.innerHeight >= 680) {
        const targetY = horizontalST.start + (horizontalST.end - horizontalST.start) * (pIdx / 5);
        if (lenis) lenis.scrollTo(targetY, { duration: 0.95 });
        else window.scrollTo({ top: targetY, behavior: prefersReduced() ? 'auto' : 'smooth' });
        setActiveNavItem(navItems[pIdx]);
        return;
      }
      const target = document.querySelector(sel);
      if (!target) return;
      if (lenis) lenis.scrollTo(target, { duration: 0.95 });
      else target.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' });
    });
  });

  /* ============================================================
     LIVE CURSOR-REACTIVE TOPOGRAPHIC ELEVATION CONTOUR CANVAS
     ============================================================ */
  const topoCanvas = document.getElementById('topo-canvas');
  const topoCtx = topoCanvas ? topoCanvas.getContext('2d') : null;

  let topoW = 1;
  let topoH = 1;
  let topoCols = 0;
  let topoRows = 0;
  let topoCellX = 24;
  let topoCellY = 24;
  let topoField = new Float32Array(0);
  let topoTime = 0;
  let topoRafId = null;

  const topoPointer = {
    targetX: 0.5,
    targetY: 0.5,
    x: 0.5,
    y: 0.5,
    lastX: 0.5,
    lastY: 0.5,
    vel: 0,
    active: 0,
    targetActive: 0,
  };
  let smoothScrollY = window.scrollY || 0;

  const TOPO_LEVELS = [
    -0.78, -0.62, -0.46, -0.30, -0.14, 0.02, 0.18, 0.34, 0.50, 0.66, 0.82,
  ];

  function resizeTopoCanvas() {
    if (!topoCanvas || !topoCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    topoW = Math.max(1, window.innerWidth || 1);
    topoH = Math.max(1, window.innerHeight || 1);
    topoCanvas.width = Math.max(1, Math.round(topoW * dpr));
    topoCanvas.height = Math.max(1, Math.round(topoH * dpr));
    topoCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCell = topoW < 768 ? 32 : 24;
    topoCols = Math.min(72, Math.max(16, Math.ceil(topoW / targetCell)));
    topoRows = Math.min(44, Math.max(12, Math.ceil(topoH / targetCell)));
    topoCellX = topoW / topoCols;
    topoCellY = topoH / topoRows;

    const required = (topoCols + 1) * (topoRows + 1);
    if (topoField.length !== required) {
      topoField = new Float32Array(required);
    }
  }

  function sampleTopoHeight(wx, wy, t) {
    const w1 = Math.sin(wx * 0.0044 + t * 0.28 + Math.cos(wy * 0.0036 - t * 0.19) * 1.15);
    const w2 = Math.cos(wy * 0.0052 - t * 0.23 + Math.sin(wx * 0.0031 + t * 0.15) * 1.1);
    const r3x = wx * 0.78 - wy * 0.62;
    const r3y = wx * 0.62 + wy * 0.78;
    const w3 = Math.sin(r3x * 0.0074 + Math.cos(r3y * 0.0061 + t * 0.22) * 0.9 - t * 0.17);
    const r4x = wx * 0.42 + wy * 0.91;
    const r4y = -wx * 0.91 + wy * 0.42;
    const w4 = Math.cos(r4x * 0.0098 - t * 0.14 + Math.sin(r4y * 0.0085 - t * 0.26) * 0.7);
    return w1 * 0.36 + w2 * 0.31 + w3 * 0.21 + w4 * 0.12;
  }

  function updateTopoPointer(clientX, clientY) {
    if (prefersReduced()) return;
    topoPointer.targetX = Math.min(1, Math.max(0, clientX / Math.max(1, topoW)));
    topoPointer.targetY = Math.min(1, Math.max(0, clientY / Math.max(1, topoH)));
    topoPointer.targetActive = 1;
  }

  window.addEventListener('pointermove', (e) => {
    updateTopoPointer(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches[0]) {
      updateTopoPointer(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    topoPointer.targetActive = 0;
  }, { passive: true });

  function interpIso(vA, vB, level) {
    const denom = vB - vA;
    if (Math.abs(denom) < 1e-5) return 0.5;
    return (level - vA) / denom;
  }

  function emitSegment(ctx, x0, y0, x1, y1) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }

  function renderTopoFrame() {
    if (!topoCtx || topoCols === 0 || topoRows === 0) return;
    const reduced = prefersReduced();

    if (!reduced) {
      topoTime += 0.0085;
      topoPointer.x += (topoPointer.targetX - topoPointer.x) * 0.085;
      topoPointer.y += (topoPointer.targetY - topoPointer.y) * 0.085;
      topoPointer.active += (topoPointer.targetActive - topoPointer.active) * 0.05;

      const dx = topoPointer.x - topoPointer.lastX;
      const dy = topoPointer.y - topoPointer.lastY;
      const instVel = Math.min(1, Math.hypot(dx, dy) * 28);
      topoPointer.vel += (instVel - topoPointer.vel) * 0.14;
      topoPointer.lastX = topoPointer.x;
      topoPointer.lastY = topoPointer.y;

      smoothScrollY += ((window.scrollY || 0) - smoothScrollY) * 0.09;
    }

    const panX = reduced ? 0 : (topoPointer.x - 0.5) * 144;
    const panY = reduced ? 0 : (topoPointer.y - 0.5) * 144 + smoothScrollY * 0.18;

    const curPx = topoPointer.x * topoW;
    const curPy = topoPointer.y * topoH;
    const sigma = Math.min(topoW, topoH) * 0.24;
    const invTwoSigmaSq = 1 / (2 * sigma * sigma);
    const domeAmp = reduced ? 0 : topoPointer.active * (0.19 + topoPointer.vel * 0.34);

    const stride = topoCols + 1;
    for (let r = 0; r <= topoRows; r++) {
      const sy = r * topoCellY;
      const wy = sy + panY;
      const dyC = sy - curPy;
      const dySq = dyC * dyC;
      const rowOff = r * stride;
      for (let c = 0; c <= topoCols; c++) {
        const sx = c * topoCellX;
        const wx = sx + panX;
        let h = sampleTopoHeight(wx, wy, topoTime);
        if (domeAmp > 0.002) {
          const dxC = sx - curPx;
          h += domeAmp * Math.exp(-(dxC * dxC + dySq) * invTwoSigmaSq);
        }
        topoField[rowOff + c] = h;
      }
    }

    topoCtx.clearRect(0, 0, topoW, topoH);
    topoCtx.lineCap = 'round';
    topoCtx.lineJoin = 'round';

    const proxRadiusSq = 220 * 220;
    const useHighlight = !reduced && topoPointer.active > 0.04;

    for (let li = 0; li < TOPO_LEVELS.length; li++) {
      const level = TOPO_LEVELS[li];
      const isMajor = li % 3 === 0;

      topoCtx.beginPath();
      const hiSegs = useHighlight ? [] : null;

      for (let r = 0; r < topoRows; r++) {
        const y0 = r * topoCellY;
        const y1 = y0 + topoCellY;
        const row0 = r * stride;
        const row1 = row0 + stride;

        for (let c = 0; c < topoCols; c++) {
          const tl = topoField[row0 + c];
          const tr = topoField[row0 + c + 1];
          const br = topoField[row1 + c + 1];
          const bl = topoField[row1 + c];

          let mask = 0;
          if (tl >= level) mask |= 8;
          if (tr >= level) mask |= 4;
          if (br >= level) mask |= 2;
          if (bl >= level) mask |= 1;
          if (mask === 0 || mask === 15) continue;

          const x0 = c * topoCellX;
          const x1 = x0 + topoCellX;

          const tx = x0 + interpIso(tl, tr, level) * topoCellX;
          const ry = y0 + interpIso(tr, br, level) * topoCellY;
          const bx = x0 + interpIso(bl, br, level) * topoCellX;
          const ly = y0 + interpIso(tl, bl, level) * topoCellY;

          const nearCursor = useHighlight && (
            ((x0 + topoCellX * 0.5 - curPx) ** 2 + (y0 + topoCellY * 0.5 - curPy) ** 2) < proxRadiusSq
          );

          const push = (ax, ay, zx, zy) => {
            emitSegment(topoCtx, ax, ay, zx, zy);
            if (nearCursor) hiSegs.push(ax, ay, zx, zy);
          };

          switch (mask) {
            case 1:  push(x0, ly, bx, y1); break;
            case 2:  push(bx, y1, x1, ry); break;
            case 3:  push(x0, ly, x1, ry); break;
            case 4:  push(tx, y0, x1, ry); break;
            case 5:
              push(x0, ly, tx, y0);
              push(bx, y1, x1, ry);
              break;
            case 6:  push(tx, y0, bx, y1); break;
            case 7:  push(x0, ly, tx, y0); break;
            case 8:  push(x0, ly, tx, y0); break;
            case 9:  push(tx, y0, bx, y1); break;
            case 10:
              push(x0, ly, bx, y1);
              push(tx, y0, x1, ry);
              break;
            case 11: push(tx, y0, x1, ry); break;
            case 12: push(x0, ly, x1, ry); break;
            case 13: push(bx, y1, x1, ry); break;
            case 14: push(x0, ly, bx, y1); break;
          }
        }
      }

      if (isMajor) {
        topoCtx.lineWidth = 1.35;
        topoCtx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      } else {
        topoCtx.lineWidth = 0.85;
        topoCtx.strokeStyle = li % 2 === 0
          ? 'rgba(255, 255, 255, 0.18)'
          : 'rgba(255, 255, 255, 0.12)';
      }
      topoCtx.stroke();

      if (useHighlight && hiSegs.length > 0) {
        topoCtx.beginPath();
        for (let i = 0; i < hiSegs.length; i += 4) {
          emitSegment(topoCtx, hiSegs[i], hiSegs[i + 1], hiSegs[i + 2], hiSegs[i + 3]);
        }
        topoCtx.lineWidth = isMajor ? 1.65 : 1.15;
        const hiAlpha = (0.34 + topoPointer.vel * 0.28) * topoPointer.active;
        topoCtx.strokeStyle = `rgba(255, 255, 255, ${Math.min(0.75, hiAlpha).toFixed(3)})`;
        topoCtx.stroke();
      }
    }
  }

  function startTopoLoop() {
    if (topoRafId !== null || prefersReduced() || document.hidden) return;
    const tick = () => {
      if (document.hidden || prefersReduced()) {
        topoRafId = null;
        return;
      }
      renderTopoFrame();
      topoRafId = requestAnimationFrame(tick);
    };
    topoRafId = requestAnimationFrame(tick);
  }

  function stopTopoLoop() {
    if (topoRafId !== null) {
      cancelAnimationFrame(topoRafId);
      topoRafId = null;
    }
  }

  resizeTopoCanvas();
  renderTopoFrame();
  startTopoLoop();

  window.addEventListener('resize', () => {
    resizeTopoCanvas();
    if (prefersReduced() || document.hidden) renderTopoFrame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopTopoLoop();
    else startTopoLoop();
  });

  /* ============================================================
     ACT 1 — HERO CHAPTER SCROLL TIMELINE
     ============================================================ */
  const heroChapters = [
    document.getElementById('hero-ch-0'),
    document.getElementById('hero-ch-1'),
    document.getElementById('hero-ch-2'),
    document.getElementById('hero-ch-3'),
  ];

  if (hasGSAP && !prefersReduced()) {
    const heroTl = gsap.timeline({
      scrollTrigger: {
        trigger: '#hero',
        start: 'top top',
        end: '+=360%',
        pin: true,
        scrub: 0.9,
        onUpdate: (self) => {
          const idx = Math.min(3, Math.floor(self.progress * 4));
          heroChapters.forEach((c, i) => c && c.classList.toggle('is-active', i === idx));
        },
      },
    });

    heroTl
      .to('#hero-ch-0', { opacity: 0, scale: 1.07, filter: 'blur(8px)', duration: 0.55, ease: 'none' }, 0.72)
      .fromTo('#hero-ch-1', { opacity: 0, scale: 0.93, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.55, ease: 'none' }, 0.92)
      .to('#hero-ch-1', { opacity: 0, scale: 1.07, filter: 'blur(8px)', duration: 0.55, ease: 'none' }, 1.85)
      .fromTo('#hero-ch-2', { opacity: 0, scale: 0.93, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.55, ease: 'none' }, 2.05)
      .to('#hero-ch-2', { opacity: 0, scale: 1.07, filter: 'blur(8px)', duration: 0.55, ease: 'none' }, 2.95)
      .fromTo('#hero-ch-3', { opacity: 0, scale: 0.93, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.55, ease: 'none' }, 3.15);
  }

  /* ============================================================
     ACT 2 — PINNED HORIZONTAL SCROLL TRACK
     ============================================================ */
  if (hasGSAP) {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (min-height: 680px)', () => {
      if (prefersReduced()) return;
      const track = document.getElementById('horizontal-track');
      const getScrollAmount = () => Math.max(0, track.scrollWidth - window.innerWidth);

      const hTween = gsap.to(track, {
        x: () => -getScrollAmount(),
        ease: 'none',
        scrollTrigger: {
          trigger: '#journey',
          start: 'top top',
          end: () => `+=${getScrollAmount()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(5, Math.floor(self.progress * 6));
            setActiveNavItem(navItems[idx]);
          },
        },
      });
      horizontalST = hTween.scrollTrigger;

      document.querySelectorAll('.h-panel').forEach((panel) => {
        const items = panel.querySelectorAll('.h-reveal');
        if (items.length) {
          gsap.from(items, {
            opacity: 0,
            y: 22,
            scale: 0.985,
            duration: 0.65,
            stagger: 0.06,
            ease: 'power3.out',
            // Clear opacity/transform after reveal so nested preserve-3d never flattens
            clearProps: 'opacity,transform',
            scrollTrigger: {
              trigger: panel,
              containerAnimation: hTween,
              start: 'left 82%',
              once: true,
            },
          });
        }
        const bars = panel.querySelectorAll('.skill-fill');
        if (bars.length) {
          gsap.from(bars, {
            scaleX: 0,
            duration: 0.9,
            stagger: 0.06,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: panel,
              containerAnimation: hTween,
              start: 'left 78%',
              once: true,
            },
          });
        }
      });

      return () => {
        horizontalST = null;
        hTween.kill();
      };
    });
  }

  /* ============================================================
     INTERACTIVE 3D LIQUID GLASS PORTRAIT FLIP CARD
     Default (front): Formal Attire — RYZZAMAE PIC.jpg
     Flipped (back):  Hoodie        — 957141135_1273148935223759_5302326679200107840_n.jpg
     ============================================================ */
  const flipStage = document.getElementById('portrait-flip-stage');
  const tiltLayer = document.getElementById('portrait-tilt-layer');
  const flipper = document.getElementById('portrait-flipper');
  const floorShadow = document.getElementById('portrait-shadow');

  const imgFormal = document.getElementById('portrait-img-formal');
  const imgHoodie = document.getElementById('portrait-img-hoodie');
  const fallbackFormal = document.getElementById('portrait-fallback-formal');
  const fallbackHoodie = document.getElementById('portrait-fallback-hoodie');

  const sheenFormal = flipper ? flipper.querySelector('.flip-face-front .flip-sheen') : null;
  const sheenHoodie = flipper ? flipper.querySelector('.flip-face-back .flip-sheen') : null;

  let isHoodieSide = false;
  let flipTl = null;

  function bindPortraitImage(imgEl, fallbackEl) {
    if (!imgEl || !fallbackEl) return;

    const showImage = () => {
      imgEl.classList.add('is-loaded');
      fallbackEl.classList.add('hidden');
      fallbackEl.setAttribute('aria-hidden', 'true');
    };

    const showFallback = () => {
      imgEl.classList.remove('is-loaded');
      fallbackEl.classList.remove('hidden');
      fallbackEl.setAttribute('aria-hidden', 'false');
    };

    imgEl.addEventListener('load', showImage);
    imgEl.addEventListener('error', showFallback);

    if (imgEl.complete) {
      if (imgEl.naturalWidth > 0) showImage();
      else showFallback();
    }
  }

  bindPortraitImage(imgFormal, fallbackFormal);
  bindPortraitImage(imgHoodie, fallbackHoodie);

  function syncFlipMotionPreference() {
    if (!flipper) return;
    const reduced = prefersReduced();
    flipper.classList.toggle('is-reduced-flip', reduced);
    if (reduced && hasGSAP) {
      gsap.killTweensOf([flipper, tiltLayer, floorShadow, sheenFormal, sheenHoodie]);
      gsap.set(flipper, { clearProps: 'transform' });
      gsap.set(tiltLayer, { clearProps: 'transform' });
      gsap.set(floorShadow, { clearProps: 'transform,opacity' });
    }
  }
  syncFlipMotionPreference();
  if (typeof reducedQuery.addEventListener === 'function') {
    reducedQuery.addEventListener('change', syncFlipMotionPreference);
  }

  function updatePortraitUI(showHoodie) {
    if (!flipper) return;
    flipper.dataset.side = showHoodie ? 'back' : 'front';
    flipper.setAttribute('aria-pressed', showHoodie ? 'true' : 'false');
    flipper.setAttribute(
      'aria-label',
      showHoodie
        ? 'Portrait of Randolf Atutubo wearing a hoodie. Click or press Enter to flip back to formal attire.'
        : 'Portrait of Randolf Atutubo in formal attire. Click or press Enter to flip to hoodie photo.'
    );
  }

  function togglePortraitFlip() {
    if (!flipper) return;
    isHoodieSide = !isHoodieSide;
    const targetDeg = isHoodieSide ? 180 : 0;
    updatePortraitUI(isHoodieSide);

    if (prefersReduced()) return;

    if (hasGSAP && tiltLayer) {
      gsap.to(tiltLayer, {
        rotationX: 0,
        rotationY: 0,
        duration: 0.25,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    } else if (tiltLayer) {
      tiltLayer.style.transform = '';
    }

    if (!hasGSAP) {
      flipper.style.transform = `rotateY(${targetDeg}deg)`;
      return;
    }

    if (flipTl) flipTl.kill();
    flipTl = gsap.timeline();

    flipTl
      .to(flipper, {
        rotationY: targetDeg,
        duration: 0.86,
        ease: 'back.out(1.22)',
      }, 0)
      .to(flipper, {
        scale: 1.045,
        y: -6,
        duration: 0.3,
        ease: 'power2.out',
      }, 0)
      .to(flipper, {
        scale: 1,
        y: 0,
        duration: 0.52,
        ease: 'power3.out',
      }, 0.28);

    if (floorShadow) {
      flipTl
        .to(floorShadow, {
          scaleX: 0.28,
          opacity: 0.35,
          y: 4,
          duration: 0.26,
          ease: 'power2.in',
        }, 0)
        .to(floorShadow, {
          scaleX: 1,
          opacity: 1,
          y: 0,
          duration: 0.48,
          ease: 'power3.out',
        }, 0.26);
    }

    const incomingSheen = isHoodieSide ? sheenHoodie : sheenFormal;
    if (incomingSheen) {
      flipTl.fromTo(
        incomingSheen,
        { xPercent: 0, opacity: 0 },
        {
          xPercent: 300,
          opacity: 0.9,
          duration: 0.62,
          ease: 'power2.inOut',
          onComplete: () => gsap.set(incomingSheen, { opacity: 0, xPercent: 0 }),
        },
        0.16
      );
    }
  }

  if (flipper) {
    flipper.addEventListener('click', togglePortraitFlip);
    flipper.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        togglePortraitFlip();
      }
    });
  }

  if (flipStage && tiltLayer) {
    flipStage.addEventListener('pointermove', (e) => {
      if (prefersReduced() || e.pointerType === 'touch') return;
      if (flipTl && flipTl.isActive()) return;
      const rect = flipStage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const rotY = nx * 11;
      const rotX = -ny * 10;
      if (hasGSAP) {
        gsap.to(tiltLayer, {
          rotationX: rotX,
          rotationY: rotY,
          duration: 0.35,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      } else {
        tiltLayer.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      }
    });

    flipStage.addEventListener('pointerleave', () => {
      if (prefersReduced()) return;
      if (hasGSAP) {
        gsap.to(tiltLayer, {
          rotationX: 0,
          rotationY: 0,
          duration: 0.55,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      } else {
        tiltLayer.style.transform = '';
      }
    });

    flipStage.addEventListener('dragover', (e) => {
      e.preventDefault();
      flipStage.classList.add('is-dragover');
    });
    flipStage.addEventListener('dragleave', () => {
      flipStage.classList.remove('is-dragover');
    });
    flipStage.addEventListener('drop', (e) => {
      e.preventDefault();
      flipStage.classList.remove('is-dragover');
      const file = Array.from(e.dataTransfer.files || []).find((f) => f.type.startsWith('image/'));
      if (file) loadPortraitFile(isHoodieSide ? 'hoodie' : 'formal', file);
    });
  }

  function loadPortraitFile(side, file) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const targetImg = side === 'hoodie' ? imgHoodie : imgFormal;
      if (!targetImg) return;
      targetImg.src = ev.target.result;
      showToast(side === 'hoodie' ? 'Hoodie photo loaded.' : 'Formal photo loaded.');
      if (side === 'hoodie' && !isHoodieSide) togglePortraitFlip();
      if (side === 'formal' && isHoodieSide) togglePortraitFlip();
    };
    reader.readAsDataURL(file);
  }

  /* ============================================================
     ACT 3 — INLINE SVG STELLAR CYBER CERTIFICATES
     ============================================================ */
  function buildStellarSvg(title, dateStr) {
    const safeTitle = escapeHtml(title);
    const safeDate = escapeHtml(dateStr);
    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" class="w-full h-full block" role="img" aria-label="${safeTitle} Certificate">
        <rect width="800" height="450" fill="#ffffff"/>
        <rect x="14" y="14" width="772" height="422" rx="12" fill="none" stroke="#e2e8f0" stroke-width="1.5"/>

        <g fill="#081b66">
          <path d="M640 42 L690 96 L622 128 L652 88 Z"/>
          <path d="M524 186 L618 140 L584 222 L646 286 L542 234 Z"/>
          <path d="M662 252 L756 312 L662 384 L696 316 Z"/>
          <path d="M744 128 L792 174 L744 236 L768 180 Z"/>
        </g>

        <g transform="translate(48, 48)">
          <path d="M18 0 L23 11 L15 13 Z" fill="#f97316"/>
          <path d="M35 12 L25 18 L22 11 Z" fill="#fb923c"/>
          <path d="M29 31 L20 23 L26 19 Z" fill="#f97316"/>
          <path d="M7 31 L14 21 L19 25 Z" fill="#fb923c"/>
          <path d="M1 12 L13 13 L12 20 Z" fill="#f97316"/>
          <text x="48" y="23" fill="#111827" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="22" letter-spacing="2.5">STELLAR <tspan font-weight="300">CYBER</tspan></text>
          <text x="272" y="13" fill="#111827" font-family="sans-serif" font-size="10">&reg;</text>
        </g>

        <text x="48" y="136" fill="#111827" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="28">Certificate of Achievement</text>
        <text x="48" y="176" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="15">This document certifies that</text>
        <text x="48" y="212" fill="#111827" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="25">Randolf Atutubo</text>
        <text x="48" y="246" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="15">has successfully attained a certification as a</text>
        <text x="48" y="284" fill="#111827" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="23">${safeTitle}</text>
        <text x="48" y="318" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="14">on ${safeDate}</text>

        <path d="M62 362 C72 330, 82 328, 86 360 C92 340, 102 338, 108 358 C118 334, 134 338, 142 359 C152 346, 168 336, 186 356" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round"/>
        <line x1="48" y1="370" x2="265" y2="370" stroke="#111827" stroke-width="1.4"/>
        <text x="48" y="392" fill="#111827" font-family="Plus Jakarta Sans, sans-serif" font-weight="600" font-size="13.5">David Shirley</text>
        <text x="48" y="411" fill="#475569" font-family="Plus Jakarta Sans, sans-serif" font-size="12">Director of Training and Certification</text>
      </svg>
    `;
  }

  const certificates = [
    {
      id: 'sc-essentials',
      title: 'Stellar Cyber Essentials Associate',
      issuer: 'Stellar Cyber',
      date: 'Aug/24/2026',
      category: 'Security & SOC',
      customImg: null,
      verified: true,
    },
    {
      id: 'sc-soc',
      title: 'Stellar Cyber SOC Analyst Associate',
      issuer: 'Stellar Cyber',
      date: 'Aug/31/2026',
      category: 'Security & SOC',
      customImg: null,
      verified: true,
    },
    {
      id: 'sc-admin',
      title: 'Stellar Cyber Admin Associate',
      issuer: 'Stellar Cyber',
      date: 'Sep/13/2026',
      category: 'Administration',
      customImg: null,
      verified: true,
    },
  ];

  let replaceTargetId = null;
  const certGrid = document.getElementById('cert-grid');
  const replaceInput = document.getElementById('cert-replace-input');

  function renderCertificates() {
    certGrid.innerHTML = '';

    certificates.forEach((cert) => {
      const card = document.createElement('article');
      card.className = 'liquid-glass-strong p-3.5 flex flex-col justify-between transition-all';

      const safeTitle = escapeHtml(cert.title);
      const safeIssuer = escapeHtml(cert.issuer);
      const safeDate = escapeHtml(cert.date);
      const safeCategory = escapeHtml(cert.category.toUpperCase());

      const mediaHtml = cert.customImg
        ? `<img src="${escapeHtml(cert.customImg)}" alt="${safeTitle}" class="w-full h-full object-contain bg-white" />`
        : buildStellarSvg(cert.title, cert.date);

      card.innerHTML = `
        <div>
          <button type="button" class="inspect-btn w-full text-left block relative aspect-[16/9] rounded-2xl overflow-hidden bg-white shadow-lg group">
            ${mediaHtml}
            <span class="liquid-glass-pill absolute top-2.5 right-2.5 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-inkPrimary !bg-black/55">
              INSPECT
            </span>
          </button>

          <div class="px-2 pt-4 pb-3">
            <div class="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
              <span class="text-cyanGlow">${safeDate}</span>
              <span class="text-inkSecondary">${safeCategory}</span>
            </div>
            <h3 class="text-base font-bold text-inkPrimary mt-1.5 leading-snug">${safeTitle}</h3>
            <p class="text-xs text-inkSecondary mt-1">${safeIssuer}${cert.verified ? ' &middot; Signed by David Shirley' : ''}</p>
          </div>
        </div>

        <div class="px-2 pt-3 pb-1 border-t border-white/10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em]">
          <button type="button" class="replace-btn tactile text-inkSecondary hover:text-cyanGlow transition-colors">Replace Image</button>
          <span class="text-champagne">${cert.verified ? 'OJT VERIFIED' : 'CUSTOM'}</span>
        </div>
      `;

      card.querySelector('.inspect-btn').addEventListener('click', () => openLightbox(cert));
      card.querySelector('.replace-btn').addEventListener('click', () => {
        replaceTargetId = cert.id;
        replaceInput.click();
      });

      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        card.style.boxShadow = '0 0 0 2px #7dd3fc, 0 20px 50px rgba(0,0,0,0.45)';
      });
      card.addEventListener('dragleave', () => { card.style.boxShadow = ''; });
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.style.boxShadow = '';
        const file = Array.from(e.dataTransfer.files || []).find((f) => f.type.startsWith('image/'));
        if (file) replaceCertificateWithFile(cert.id, file);
      });

      certGrid.appendChild(card);
    });
  }

  function replaceCertificateWithFile(id, file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const item = certificates.find((c) => c.id === id);
      if (!item) return;
      item.customImg = ev.target.result;
      renderCertificates();
      showToast(`Replaced image for ${item.title}.`);
    };
    reader.readAsDataURL(file);
  }

  replaceInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file && replaceTargetId) replaceCertificateWithFile(replaceTargetId, file);
    replaceInput.value = '';
    replaceTargetId = null;
  });

  renderCertificates();

  /* ============================================================
     ADD CERTIFICATE UPLOAD MODAL (Fully wired open/close/submit)
     ============================================================ */
  const uploadModal = document.getElementById('upload-modal');
  const openUploadBtn = document.getElementById('open-upload-btn');
  const closeUploadBtn = document.getElementById('close-upload-btn');
  const cancelUploadBtn = document.getElementById('cancel-upload-btn');
  const addCertForm = document.getElementById('add-cert-form');
  let lastUploadTrigger = null;

  function openUploadModal() {
    if (!uploadModal) return;
    lastUploadTrigger = document.activeElement;
    uploadModal.classList.remove('hidden');
    uploadModal.classList.add('flex');
    uploadModal.setAttribute('aria-hidden', 'false');
    const firstInput = document.getElementById('cert-title-input');
    if (firstInput) firstInput.focus();
  }

  function closeUploadModal() {
    if (!uploadModal) return;
    const wasOpen = uploadModal.getAttribute('aria-hidden') === 'false';
    uploadModal.classList.add('hidden');
    uploadModal.classList.remove('flex');
    uploadModal.setAttribute('aria-hidden', 'true');
    if (wasOpen && lastUploadTrigger && typeof lastUploadTrigger.focus === 'function') {
      lastUploadTrigger.focus();
      lastUploadTrigger = null;
    }
  }

  if (openUploadBtn) openUploadBtn.addEventListener('click', openUploadModal);
  if (closeUploadBtn) closeUploadBtn.addEventListener('click', closeUploadModal);
  if (cancelUploadBtn) cancelUploadBtn.addEventListener('click', closeUploadModal);
  if (uploadModal) {
    uploadModal.addEventListener('click', (e) => {
      if (e.target === uploadModal) closeUploadModal();
    });
  }

  if (addCertForm) {
    addCertForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleVal = (document.getElementById('cert-title-input').value || '').trim();
      const issuerVal = (document.getElementById('cert-issuer-input').value || 'Custom Issuer').trim();
      const dateVal = (document.getElementById('cert-date-input').value || '2026').trim();
      const catVal = document.getElementById('cert-category-input').value || 'Custom';
      const fileInput = document.getElementById('cert-file-input');
      const file = fileInput.files && fileInput.files[0];
      if (!titleVal || !file) return;

      const reader = new FileReader();
      reader.onload = (ev) => {
        certificates.push({
          id: `custom-${Date.now()}`,
          title: titleVal,
          issuer: issuerVal,
          date: dateVal,
          category: catVal,
          customImg: ev.target.result,
          verified: false,
        });
        renderCertificates();
        addCertForm.reset();
        closeUploadModal();
        showToast(`Added certificate: ${titleVal}`);
      };
      reader.readAsDataURL(file);
    });
  }

  /* ============================================================
     LIGHTBOX MODAL (100% / 150% / 200% Zoom with full panning)
     ============================================================ */
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxCloseBtn = document.getElementById('lightbox-close-btn');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxMeta = document.getElementById('lightbox-meta');
  const lightboxContent = document.getElementById('lightbox-content');
  const zoomBtns = document.querySelectorAll('.zoom-btn');
  let lastLightboxTrigger = null;

  function setLightboxZoom(scale) {
    const widthPct = scale * 100;
    const maxRem = scale * 48;
    lightboxContent.style.width = `${widthPct}%`;
    lightboxContent.style.maxWidth = `${maxRem}rem`;
    zoomBtns.forEach((b) => {
      const active = Number(b.dataset.zoom) === scale;
      b.classList.toggle('text-inkPrimary', active);
      b.classList.toggle('text-inkSecondary', !active);
    });
  }

  function openLightbox(cert) {
    lastLightboxTrigger = document.activeElement;
    lightboxTitle.textContent = cert.title;
    lightboxMeta.textContent = `${cert.issuer} · ${cert.date} · ${cert.category}`;
    lightboxContent.innerHTML = cert.customImg
      ? `<img src="${escapeHtml(cert.customImg)}" alt="${escapeHtml(cert.title)}" class="w-full h-auto block" />`
      : buildStellarSvg(cert.title, cert.date);
    setLightboxZoom(1);
    lightboxModal.classList.remove('hidden');
    lightboxModal.classList.add('flex');
    lightboxModal.setAttribute('aria-hidden', 'false');
    lightboxCloseBtn.focus();
  }

  function closeLightbox() {
    const wasOpen = lightboxModal.getAttribute('aria-hidden') === 'false';
    lightboxModal.classList.add('hidden');
    lightboxModal.classList.remove('flex');
    lightboxModal.setAttribute('aria-hidden', 'true');
    if (wasOpen && lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
      lastLightboxTrigger.focus();
      lastLightboxTrigger = null;
    }
  }

  lightboxCloseBtn.addEventListener('click', closeLightbox);
  lightboxModal.addEventListener('click', (e) => { if (e.target === lightboxModal) closeLightbox(); });
  zoomBtns.forEach((btn) => {
    btn.addEventListener('click', () => setLightboxZoom(Number(btn.dataset.zoom)));
  });

  /* ============================================================
     FOOTER CONTACT PILLS (Email mailto + Click-to-copy Phone)
     ============================================================ */
  function copyTextToClipboard(text) {
    const prevFocus = document.activeElement;
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.width = '1px';
      ta.style.height = '1px';
      ta.style.opacity = '0';
      ta.style.pointerEvents = 'none';
      document.body.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus({ preventScroll: true });
      }
      if (ok) return Promise.resolve(true);
    } catch {
      // Fall through to async Clipboard API if unavailable
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
    }
    return Promise.resolve(false);
  }

  const emailActionPill = document.getElementById('email-action-pill');
  if (emailActionPill) {
    emailActionPill.addEventListener('click', () => {
      showToast('Opening email: randolfatutubo2@gmail.com');
    });
  }

  const copyPhoneBtn = document.getElementById('copy-phone-btn');
  const copyPhoneTag = document.getElementById('copy-phone-tag');
  let phoneCopyTimer = null;

  if (copyPhoneBtn) {
    copyPhoneBtn.addEventListener('click', async () => {
      const phone = copyPhoneBtn.dataset.phone || '+63 994 4882 625';
      const copied = await copyTextToClipboard(phone);

      copyPhoneBtn.classList.add('is-expanded');
      if (copied) {
        copyPhoneBtn.classList.add('is-copied');
        if (copyPhoneTag) copyPhoneTag.textContent = 'COPIED ✓';
        showToast(`Phone number copied: ${phone}`);
      } else {
        showToast(`Phone number: ${phone}`);
      }

      clearTimeout(phoneCopyTimer);
      phoneCopyTimer = setTimeout(() => {
        copyPhoneBtn.classList.remove('is-expanded', 'is-copied');
        if (copyPhoneTag) copyPhoneTag.textContent = 'COPY';
      }, 1800);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeNav(true);
      closeLightbox();
      closeUploadModal();
    }
  });
})();