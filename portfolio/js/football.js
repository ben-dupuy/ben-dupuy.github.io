// Press any key: a spinning football is thrown from off-screen and hits
// wherever the mouse is pointing, with impact lines bursting from the spot.
(function () {
  // Skip the effect for people who ask for less motion.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Pop-up tip on the front page: shown until the visitor closes it.
  const hint = document.querySelector('.key-hint');
  if (hint) {
    let dismissed = false;
    try { dismissed = localStorage.getItem('keyHintDismissed') === '1'; } catch (e) {}
    if (!dismissed) {
      hint.hidden = false;
      hint.querySelector('.key-hint-close').addEventListener('click', function () {
        hint.hidden = true;
        try { localStorage.setItem('keyHintDismissed', '1'); } catch (e) {}
      });
    }
  }

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const MAX_BALLS = 8; // cap how many can be in the air at once
  const BALL_W = 56;
  const BALL_H = 34;

  // Where the mouse is. Until it moves, aim at the middle of the screen.
  const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  window.addEventListener('mousemove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  }, { passive: true });

  // One fixed layer over the whole page that never blocks clicks.
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;';
  document.body.appendChild(layer);

  let inFlight = 0;

  let ballId = 0;

  // The football: leather body, white stripes near the tips, and laces.
  // The laces and a highlight sit in groups that roll around the ball's long
  // axis each frame, which is what makes it read as a spiral.
  function makeBall() {
    const id = 'fb-clip-' + (ballId++);
    const el = document.createElement('div');
    el.style.cssText =
      'position:absolute;left:0;top:0;width:' + BALL_W + 'px;height:' + BALL_H + 'px;' +
      'margin:' + (-BALL_H / 2) + 'px 0 0 ' + (-BALL_W / 2) + 'px;will-change:transform;' +
      'filter:drop-shadow(0 4px 4px rgba(0,0,0,.25));';
    const body = 'M2 17 C 10 1, 46 1, 54 17 C 46 33, 10 33, 2 17 Z';
    el.innerHTML =
      '<svg viewBox="0 0 56 34" width="56" height="34" style="overflow:visible">' +
        '<defs><clipPath id="' + id + '"><path d="' + body + '"/></clipPath></defs>' +
        '<path d="' + body + '" fill="#6b352f"/>' +
        '<g clip-path="url(#' + id + ')">' +
          // shine from a fixed light, so it stays put while the ball rolls
          '<ellipse cx="28" cy="9" rx="19" ry="3" fill="#bd7a6d" opacity=".5"/>' +
          // the stripes circle the whole ball, so they stay put as it rolls
          '<path d="M12 4 Q 14 17 12 30 M44 4 Q 42 17 44 30" stroke="#f7f6f2" stroke-width="2.5" fill="none"/>' +
          '<g class="fb-laces">' +
            '<path d="M19 17 H37" stroke="#f7f6f2" stroke-width="2" stroke-linecap="round"/>' +
            '<path d="M21 13.5 v7 M24.5 13.5 v7 M28 13.5 v7 M31.5 13.5 v7 M35 13.5 v7" stroke="#f7f6f2" stroke-width="1.6" stroke-linecap="round"/>' +
          '</g>' +
        '</g>' +
        '<path d="' + body + '" fill="none" stroke="#381a15" stroke-width="1.5"/>' +
      '</svg>';
    return el;
  }

  // Roll the ball around its long axis. phase is in radians: at 0 the laces
  // face the viewer; past ±90° they're on the far side and hidden.
  function setRoll(ball, phase) {
    const s = Math.sin(phase);
    const c = Math.cos(phase);
    const laces = ball.querySelector('.fb-laces');
    // Slide toward the edge and flatten as they turn away, like a painted
    // line on a rolling cylinder.
    laces.setAttribute('transform',
      'translate(0 ' + (17 + s * 12) + ') scale(1 ' + Math.max(Math.abs(c), 0.08) + ') translate(0 -17)');
    laces.setAttribute('opacity', c > 0 ? 1 : 0);
  }

  // Pick a random spot just past one of the four screen edges.
  function randomStart() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pad = 80;
    switch (Math.floor(Math.random() * 4)) {
      case 0: return { x: Math.random() * w, y: -pad };     // top
      case 1: return { x: w + pad, y: Math.random() * h };  // right
      case 2: return { x: Math.random() * w, y: h + pad };  // bottom
      default: return { x: -pad, y: Math.random() * h };    // left
    }
  }

  // Point on a quadratic curve from a to b bending through c.
  function bezier(a, c, b, t) {
    const u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y
    };
  }

  function throwBall() {
    if (inFlight >= MAX_BALLS) return;
    inFlight++;

    const target = { x: mouse.x, y: mouse.y };
    const start = randomStart();

    // Bend the path to one side so every throw arcs a little differently.
    const dx = target.x - start.x;
    const dy = target.y - start.y;
    const dist = Math.hypot(dx, dy) || 1;
    const bend = (Math.random() * 0.5 - 0.25) * dist;
    const ctrl = {
      x: (start.x + target.x) / 2 + (-dy / dist) * bend,
      y: (start.y + target.y) / 2 + (dx / dist) * bend
    };

    const spinDir = Math.random() < 0.5 ? -1 : 1;   // lefty or righty spiral
    const revsPerSec = 6 + Math.random() * 2;       // how fast it rolls on its long axis
    const wobble = Math.random() * 2.5;             // a little nose wobble, bigger on some throws
    const duration = 420 + Math.min(dist, 1600) * 0.25;
    const ball = makeBall();
    layer.appendChild(ball);

    const t0 = performance.now();
    let angle = 0;
    function frame(now) {
      const elapsed = (now - t0) / 1000;
      const raw = Math.min((now - t0) / duration, 1);
      const t = 1 - Math.pow(1 - raw, 2);           // ease out: fast release, slows near the target
      const p = bezier(start, ctrl, target, t);

      // Point the nose along the path: the curve's direction at t.
      const tx = 2 * (1 - t) * (ctrl.x - start.x) + 2 * t * (target.x - ctrl.x);
      const ty = 2 * (1 - t) * (ctrl.y - start.y) + 2 * t * (target.y - ctrl.y);
      angle = Math.atan2(ty, tx) * 180 / Math.PI + Math.sin(elapsed * 18) * wobble;

      // Roll at a steady rate, independent of the easing.
      setRoll(ball, spinDir * revsPerSec * elapsed * Math.PI * 2);

      const scale = 0.7 + 0.3 * t;                  // grows as it "comes toward" the screen
      ball.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + angle + 'deg) scale(' + scale + ')';

      if (raw < 1) {
        requestAnimationFrame(frame);
      } else {
        impact(target, ball, angle);
      }
    }
    requestAnimationFrame(frame);
  }

  function impact(p, ball, angle) {
    // Ball hits nose-first: squashes along its length, then pops back and fades.
    const at = 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + angle + 'deg)';
    ball.animate([
      { transform: at + ' scale(0.78, 1.15)', opacity: 1 },
      { transform: at + ' scale(1.05, 1.05)', opacity: 1, offset: 0.35 },
      { transform: at + ' scale(0.6)', opacity: 0 }
    ], { duration: 360, easing: 'ease-out', fill: 'forwards' }).onfinish = function () {
      ball.remove();
      inFlight--;
    };

    // Burst of lines radiating out from the hit point, plus a quick ring.
    const size = 200;
    const c = size / 2;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
    svg.style.cssText = 'position:absolute;left:' + (p.x - c) + 'px;top:' + (p.y - c) + 'px;overflow:visible;';

    const ring = document.createElementNS(SVG_NS, 'circle');
    ring.setAttribute('cx', c);
    ring.setAttribute('cy', c);
    ring.setAttribute('r', 30);
    ring.setAttribute('fill', 'none');
    ring.setAttribute('stroke', '#5a6e3a');
    ring.setAttribute('stroke-width', 3);
    ring.style.transformOrigin = c + 'px ' + c + 'px';
    svg.appendChild(ring);
    ring.animate([
      { transform: 'scale(0.3)', opacity: 0.9 },
      { transform: 'scale(1.6)', opacity: 0 }
    ], { duration: 450, easing: 'ease-out', fill: 'forwards' });

    const count = 10;
    const offset = Math.random() * Math.PI;
    for (let i = 0; i < count; i++) {
      const a = offset + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const inner = 22 + Math.random() * 6;
      const outer = inner + 22 + Math.random() * 26;
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', c + Math.cos(a) * inner);
      line.setAttribute('y1', c + Math.sin(a) * inner);
      line.setAttribute('x2', c + Math.cos(a) * outer);
      line.setAttribute('y2', c + Math.sin(a) * outer);
      line.setAttribute('stroke', i % 2 ? '#6b352f' : '#24231f');
      line.setAttribute('stroke-width', i % 3 === 0 ? 4 : 3);
      line.setAttribute('stroke-linecap', 'round');
      line.style.transformOrigin = c + 'px ' + c + 'px';
      svg.appendChild(line);

      // Each line shoots outward from the center and fades.
      const len = outer - inner;
      line.setAttribute('stroke-dasharray', len);
      line.animate([
        { strokeDashoffset: len, transform: 'scale(0.6)', opacity: 1 },
        { strokeDashoffset: 0, transform: 'scale(1)', opacity: 1, offset: 0.45 },
        { strokeDashoffset: -len, transform: 'scale(1.25)', opacity: 0 }
      ], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    }

    layer.appendChild(svg);
    setTimeout(function () { svg.remove(); }, 600);
  }

  window.addEventListener('keydown', function (e) {
    // Leave shortcuts (Cmd+C, Ctrl+R, …) and lone modifier keys alone.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].indexOf(e.key) !== -1) return;
    // Don't throw while someone is typing in a form field.
    const el = document.activeElement;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    throwBall();
  });
})();
