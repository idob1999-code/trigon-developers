/* TRIGON – one line on the developer's project page:
   <script src="https://view.trigon.co.il/embed.js" data-project="<id>" defer></script>
   The page stays exactly as it is. A floating button ("היכנסו לבניין ובחרו דירה") is added;
   tapping it opens the 3D viewer full screen. ✕ / Esc / phone Back closes it and returns to the page.
   Options: data-target="<css selector>" puts the button inline there instead of floating;
            data-count="off" hides the live number of available apartments;
            data-viewer="<url>" overrides the viewer address. */
(() => {
  const me = document.currentScript || document.querySelector('script[src*="embed.js"]');
  const d = me.dataset;
  const viewer = d.viewer || new URL((d.project || '') + '/', me.src.replace(/embed\.js.*$/, '')).href;
  const q = (extra) => viewer + (viewer.includes('?') ? '&' : '?') + extra + (d.extra ? '&' + d.extra : '');
  const FILM = 'film' in d;                       // recording: animations stepped from outside
  const Z = 2147483000;

  // ---- the button ----
  const inline = d.target && document.querySelector(d.target);
  const bf = document.createElement('iframe');
  bf.title = 'בחירת דירה בתלת־ממד'; bf.setAttribute('allowtransparency', 'true');
  bf.src = q('btn=1' + (d.count === 'off' ? '&nocount=1' : ''));
  bf.style.cssText = 'border:0;border-radius:22px;background:transparent;color-scheme:normal;display:block;' + (inline
    ? 'width:100%;max-width:440px;height:68px;margin:12px auto;'
    : `position:fixed;z-index:${Z};left:50%;bottom:calc(14px + env(safe-area-inset-bottom));width:min(92vw,420px);height:68px;transform:translate(-50%,140%);`);
  const NOBTN = d.button === 'off';
  if (!NOBTN) (inline ? inline : document.body).appendChild(bf);

  // ---- the full-screen viewer ----
  let ov = null, t = 0, dir = 0, pill = 0, from = null;
  const ease = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const paint = () => {
    if (!inline && !NOBTN) bf.style.transform = `translate(-50%,${(1 - ease(Math.min(pill, 1))) * 140}%)`;
    if (!ov) return;
    const e = ease(t), r = from, W = innerWidth, H = innerHeight;
    const ins = [r.top * (1 - e), (W - r.right) * (1 - e), (H - r.bottom) * (1 - e), r.left * (1 - e)].map(v => v.toFixed(1) + 'px').join(' ');
    ov.style.clipPath = `inset(${ins} round ${(22 * (1 - e)).toFixed(1)}px)`;
    ov.style.opacity = Math.min(1, .35 + e);
    if (t <= 0 && dir < 0) { ov.remove(); ov = null; document.documentElement.style.overflow = ''; dir = 0 }
  };
  const step = (dt) => {
    if (pill < 1) pill = Math.min(1, pill + dt / .6);
    if (dir) t = Math.max(0, Math.min(1, t + dir * dt / .65));
    paint();
  };
  const open = () => {
    if (ov) return;
    from = NOBTN ? (window.__trigonFrom || { top: innerHeight * .4, bottom: innerHeight * .6, left: innerWidth * .2, right: innerWidth * .8 }) : bf.getBoundingClientRect();
    ov = document.createElement('iframe');
    ov.title = 'בחירת דירה בתלת־ממד'; ov.allow = 'fullscreen; accelerometer; gyroscope';
    ov.src = q('overlay=1');
    ov.style.cssText = `position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;border:0;z-index:${Z + 1};background:#0b1020;`;
    document.body.appendChild(ov); document.documentElement.style.overflow = 'hidden';
    t = 0; dir = 1; paint();
    if (!FILM) try { history.pushState({ trigon: 1 }, '') } catch (e) {}
  };
  const close = (fromBack) => {
    if (!ov || dir < 0) return; dir = -1;
    if (!fromBack && !FILM) try { if (history.state && history.state.trigon) history.back() } catch (e) {}
  };
  addEventListener('message', (e) => {
    if (e.source !== bf.contentWindow && (!ov || e.source !== ov.contentWindow)) return;
    const m = e.data && e.data.trigon;
    if (m === 'open') open(); else if (m === 'close') close(false);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(false) });
  addEventListener('popstate', () => close(true));

  window.trigonOpen = open; window.trigonClose = () => close(false);
  if (FILM) window.trigonEmbed = { step, open, close, frame: () => ov, button: () => bf };
  else { let last = performance.now(); const loop = (now) => { step(Math.min((now - last) / 1000, .05)); last = now; requestAnimationFrame(loop) }; requestAnimationFrame(loop) }
})();
