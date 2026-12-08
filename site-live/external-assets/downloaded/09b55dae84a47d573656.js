(function () {
  'use strict';

  var section = document.querySelector('.cases-section');
  var canvas = document.getElementById('cases-canvas');
  if (!section || !canvas || section.dataset.effectsReady) return;
  section.dataset.effectsReady = 'true';
  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var palette = ['47,199,247', '125,210,255', '255,255,255'];
  var width = 0, height = 0, sectionTop = 0, sectionLeft = 0, sectionHeight = 0;
  var scrollY = window.scrollY || 0;
  var visible = true, layoutDirty = true, positionDirty = true;
  var frameId = 0, lastTime = null, staticDirty = true;
  var particles = [], activeCard = null, cardRect = null;
  var rectScrollY = 0, cardDirty = false, rectDirty = false;
  var pointer = { x: -999, y: -999, inside: false };

  function makeParticle() {
    var angle = Math.random() * Math.PI * 2;
    var speed = 6 + Math.random() * 6;
    return {
      x: Math.random() * width, y: Math.random() * height,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      fx: 0, fy: 0, r: Math.random() * 1.6 + 0.5,
      alpha: Math.random() * 0.4 + 0.15,
      tone: Math.random() < 0.5 ? 0 : (Math.random() < 0.64 ? 1 : 2),
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.3 + Math.random() * 0.9
    };
  }

  function requestFrame() {
    if (!frameId && !document.hidden && (visible || layoutDirty)) {
      frameId = window.requestAnimationFrame(frame);
    }
  }

  function cancelFrame() {
    if (frameId) window.cancelAnimationFrame(frameId);
    frameId = 0;
    lastTime = null;
  }

  // Layout is read after resize/layout changes, never in the animation loop
  // or in a pointermove handler. Canvas height is independent of catalog height.
  function measure() {
    var bounds = section.getBoundingClientRect();
    sectionTop = bounds.top + scrollY;
    sectionLeft = bounds.left;
    sectionHeight = bounds.height;
    var nextWidth = Math.max(1, Math.ceil(bounds.width));
    var nextHeight = Math.max(1, Math.ceil(window.innerHeight));
    if (width !== nextWidth || height !== nextHeight) {
      var oldWidth = width || nextWidth, oldHeight = height || nextHeight;
      width = nextWidth;
      height = nextHeight;
      canvas.width = width;
      canvas.height = height;
      canvas.style.height = height + 'px';
      particles.forEach(function (p) {
        p.x *= width / oldWidth;
        p.y *= height / oldHeight;
      });
      var count = Math.max(18, Math.min(56, Math.round(width * height / 28000)));
      while (particles.length < count) particles.push(makeParticle());
      particles.length = count;
    }
    layoutDirty = false;
    positionDirty = true;
    staticDirty = true;
    rectDirty = true;
    visible = scrollY < sectionTop + sectionHeight && scrollY + height > sectionTop;
  }

  function clearCard() {
    if (activeCard) {
      activeCard.classList.remove('is-tilting');
      activeCard.style.removeProperty('--rx');
      activeCard.style.removeProperty('--ry');
      activeCard.style.removeProperty('--mouse-x');
      activeCard.style.removeProperty('--mouse-y');
    }
    activeCard = null;
    cardRect = null;
    cardDirty = false;
  }

  function updateCard() {
    if (!activeCard || !cardDirty) return;
    if (!finePointer.matches || reduced.matches || !activeCard.isConnected) {
      clearCard();
      return;
    }
    if (!cardRect || rectDirty) {
      cardRect = activeCard.getBoundingClientRect();
      rectScrollY = scrollY;
      rectDirty = false;
    }
    if (!cardRect.width || !cardRect.height) { clearCard(); return; }
    var x = Math.max(0, Math.min(1, (pointer.x - cardRect.left) / cardRect.width));
    var y = Math.max(0, Math.min(1,
      (pointer.y - cardRect.top + scrollY - rectScrollY) / cardRect.height));
    activeCard.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
    activeCard.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
    activeCard.style.setProperty('--mouse-x', (x * 100).toFixed(2) + '%');
    activeCard.style.setProperty('--mouse-y', (y * 100).toFixed(2) + '%');
    activeCard.classList.add('is-tilting');
    cardDirty = false;
  }

  function draw(dt) {
    ctx.clearRect(0, 0, width, height);
    var mx = pointer.x - sectionLeft, my = pointer.y;
    if (pointer.inside && finePointer.matches && !reduced.matches) {
      var glow = ctx.createRadialGradient(mx, my, 0, mx, my, 200);
      glow.addColorStop(0, 'rgba(47,199,247,0.14)');
      glow.addColorStop(1, 'rgba(47,199,247,0)');
      ctx.fillStyle = glow;
      // Only the 400px glow area needs filling, not the entire catalog.
      ctx.fillRect(mx - 200, my - 200, 400, 400);
    }

    var damping = Math.exp(-4 * dt);
    particles.forEach(function (p) {
      if (dt) {
        var dx = mx - p.x, dy = my - p.y, distance2 = dx * dx + dy * dy;
        if (pointer.inside && finePointer.matches && distance2 > 1 && distance2 < 40000) {
          var distance = Math.sqrt(distance2);
          var pull = 12 * (1 - distance / 200) * dt;
          p.fx += dx / distance * pull;
          p.fy += dy / distance * pull;
        }
        // Only pointer-induced velocity decays. Ambient drift stays constant.
        p.fx *= damping;
        p.fy *= damping;
        p.x += (p.vx + p.fx) * dt;
        p.y += (p.vy + p.fy) * dt;
        p.pulse += p.pulseSpeed * dt;
        if (p.x < -4) p.x = width + 4;
        if (p.x > width + 4) p.x = -4;
        if (p.y < -4) p.y = height + 4;
        if (p.y > height + 4) p.y = -4;
      }
      var alpha = p.alpha * (0.7 + 0.3 * Math.sin(p.pulse));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + palette[p.tone] + ',' + alpha + ')';
      ctx.fill();
    });

    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var a = particles[i], b = particles[j];
        var dx = b.x - a.x, dy = b.y - a.y, squared = dx * dx + dy * dy;
        if (squared > 0 && squared < 10000) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = 'rgba(125,210,255,' + (0.12 * (1 - Math.sqrt(squared) / 100)) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  function frame(time) {
    frameId = 0;
    if (document.hidden) { lastTime = null; return; }
    if (layoutDirty) measure();
    if (!visible) { lastTime = null; return; }
    if (positionDirty) {
      canvas.style.transform = 'translate3d(0,' + (scrollY - sectionTop) + 'px,0)';
      positionDirty = false;
    }
    var dt = lastTime === null ? 0 : Math.min(0.05, Math.max(0, (time - lastTime) / 1000));
    lastTime = time;
    updateCard();
    if (!reduced.matches || staticDirty) {
      draw(reduced.matches ? 0 : dt);
      staticDirty = false;
    }
    if (!reduced.matches) requestFrame();
  }

  function invalidateLayout() {
    layoutDirty = true;
    requestFrame();
  }

  section.addEventListener('pointermove', function (event) {
    if (!finePointer.matches || reduced.matches || event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
    cardDirty = !!activeCard;
    requestFrame();
  }, { passive: true });

  section.addEventListener('pointerover', function (event) {
    if (!finePointer.matches || reduced.matches || event.pointerType === 'touch') return;
    if (section.classList.contains('view-list')) return;
    var card = event.target.closest('.case-card');
    if (!card || card === activeCard) return;
    clearCard();
    activeCard = card;
    rectDirty = cardDirty = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
    requestFrame();
  }, { passive: true });

  section.addEventListener('pointerout', function (event) {
    if (activeCard && (!event.relatedTarget || !activeCard.contains(event.relatedTarget))) clearCard();
  }, { passive: true });

  section.addEventListener('pointerleave', function () {
    pointer.inside = false;
    clearCard();
    requestFrame();
  }, { passive: true });

  window.addEventListener('scroll', function () {
    scrollY = window.scrollY || 0;
    positionDirty = true;
    // Cached card coordinates can be translated by scroll delta without a read.
    cardDirty = !!activeCard;
    visible = scrollY < sectionTop + sectionHeight && scrollY + height > sectionTop;
    if (visible) requestFrame();
    else { cancelFrame(); clearCard(); }
  }, { passive: true });

  window.addEventListener('resize', invalidateLayout, { passive: true });
  section.addEventListener('cases:layoutchange', function () {
    clearCard();
    invalidateLayout();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { cancelFrame(); clearCard(); }
    else { layoutDirty = true; staticDirty = true; requestFrame(); }
  });

  function preferenceChange() {
    clearCard();
    pointer.inside = false;
    staticDirty = true;
    lastTime = null;
    requestFrame();
  }
  [reduced, finePointer].forEach(function (query) {
    if (query.addEventListener) query.addEventListener('change', preferenceChange);
    else if (query.addListener) query.addListener(preferenceChange);
  });
  if ('ResizeObserver' in window) new ResizeObserver(invalidateLayout).observe(section);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) { positionDirty = true; requestFrame(); }
      else { cancelFrame(); clearCard(); }
    }).observe(section);
  }

  // Native lazy loading remains a no-JS fallback; request upcoming covers early.
  if ('IntersectionObserver' in window) {
    var imageObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.loading = 'eager';
          imageObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '1400px 0px' });
    section.querySelectorAll('.case-img-wrap > img[loading="lazy"]').forEach(function (img) {
      imageObserver.observe(img);
    });
  }
  requestFrame();
})();
