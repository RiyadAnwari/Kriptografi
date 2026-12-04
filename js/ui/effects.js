(function (root) {
  'use strict';

  function initCyberCanvas() {
    const canvas = document.getElementById('cyberCanvas');
    if (!canvas) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pointer = { x: -9999, y: -9999, active: false };
    const NODE_COUNT = 42;
    const MAX_DIST = 145;
    const COLORS = ['rgba(34, 211, 238, 0.7)', 'rgba(59, 130, 246, 0.7)', 'rgba(139, 92, 246, 0.65)'];

    const nodes = Array.from({ length: NODE_COUNT }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00032,
      vy: (Math.random() - 0.5) * 0.00032,
      r: 1.4 + (i % 3) * 0.65,
      color: COLORS[i % COLORS.length],
    }));

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener(
      'mousemove',
      (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
      },
      { passive: true }
    );
    window.addEventListener(
      'mouseleave',
      () => {
        pointer.active = false;
      },
      { passive: true }
    );

    resize();

    let rafId = 0;
    function frame() {
      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > 1) n.vx *= -1;
        if (n.y < 0 || n.y > 1) n.vy *= -1;
      }

      // Draw connecting lines
      for (let i = 0; i < nodes.length; i++) {
        const ax = nodes[i].x * width;
        const ay = nodes[i].y * height;

        for (let j = i + 1; j < nodes.length; j++) {
          const bx = nodes[j].x * width;
          const by = nodes[j].y * height;
          const dx = ax - bx;
          const dy = ay - by;
          const dist = Math.hypot(dx, dy);

          if (dist < MAX_DIST) {
            const alpha = (1 - dist / MAX_DIST) * 0.16;
            ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }

        // Subtle pointer link
        if (pointer.active) {
          const pd = Math.hypot(ax - pointer.x, ay - pointer.y);
          if (pd < 170) {
            const alpha = (1 - pd / 170) * 0.28;
            ctx.strokeStyle = `rgba(139, 92, 246, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const px = n.x * width;
        const py = n.y * height;
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(px, py, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    root.__cyberCanvasStop = () => cancelAnimationFrame(rafId);
  }

  function initCardSpotlights() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('.glass-panel').forEach((panel) => {
      panel.addEventListener(
        'mousemove',
        (e) => {
          const rect = panel.getBoundingClientRect();
          panel.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          panel.style.setProperty('--my', `${e.clientY - rect.top}px`);
        },
        { passive: true }
      );
    });
  }

  function triggerOutputSweep(el) {
    if (!el) return;
    el.classList.remove('reveal-sweep');
    void el.offsetWidth;
    el.classList.add('reveal-sweep');
  }

  document.addEventListener('DOMContentLoaded', () => {
    initCyberCanvas();
    initCardSpotlights();
  });

  root.CyberEffects = { triggerOutputSweep };
})(typeof globalThis !== 'undefined' ? globalThis : this);
