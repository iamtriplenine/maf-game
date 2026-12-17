/* MAF-DRIVE-PAD-V1 : boutons de conduite en mode horizontal, deplacables depuis Parametres. */
(function () {
  'use strict';
  const SIZE = 66, KEY = 'maf:drive-pad';
  const DEF = { up: [0.09, 0.56], down: [0.09, 0.82], left: [0.79, 0.78], right: [0.91, 0.78] };
  const TXT = { up: ['▲', 'Avancer'], down: ['▼', 'Reculer'], left: ['◀', 'Tourner à gauche'], right: ['▶', 'Tourner à droite'] };
  let pos = JSON.parse(JSON.stringify(DEF)), edit = false, shown = false;
  try { Object.assign(pos, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* positions par defaut */ }
  const held = {}, btn = {};
  const layer = document.body.appendChild(document.createElement('div'));
  layer.style.cssText = 'position:fixed;inset:0;z-index:57;pointer-events:none;display:none';
  const base = 'position:absolute;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;border:2px solid #ffffff66;background:#05030Fb3;color:#fff;cursor:pointer;';
  const clamp01 = v => Math.max(0, Math.min(1, v));
  function place() {
    for (const k in btn) {
      btn[k].style.left = Math.max(4, Math.min(innerWidth - SIZE - 4, pos[k][0] * innerWidth - SIZE / 2)) + 'px';
      btn[k].style.top = Math.max(4, Math.min(innerHeight - SIZE - 4, pos[k][1] * innerHeight - SIZE / 2)) + 'px';
    }
  }
  for (const k in DEF) {
    const b = btn[k] = layer.appendChild(document.createElement('button'));
    b.type = 'button'; b.textContent = TXT[k][0]; b.setAttribute('aria-label', TXT[k][1]);
    b.style.cssText = base + 'width:' + SIZE + 'px;height:' + SIZE + 'px;border-radius:50%;font:700 26px system-ui';
    const release = () => { held[k] = false; b.style.background = '#05030Fb3'; };
    b.onpointerdown = e => {
      e.preventDefault(); e.stopPropagation();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* facultatif */ }
      held[k] = true; if (!edit) b.style.background = '#2c7ac9';
    };
    b.onpointermove = e => {
      if (!edit || !held[k]) return;
      pos[k] = [clamp01(e.clientX / innerWidth), clamp01(e.clientY / innerHeight)]; place();
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = release;
    b.oncontextmenu = e => e.preventDefault();
  }
  const bar = layer.appendChild(document.createElement('div'));
  bar.style.cssText = 'position:absolute;left:50%;top:12px;transform:translateX(-50%);display:none;gap:8px;align-items:center;white-space:nowrap;pointer-events:auto;background:#05030Fee;color:#fff;border-radius:999px;padding:8px 12px;font:600 13px system-ui';
  bar.appendChild(document.createElement('span')).textContent = 'Glisse les boutons';
  const action = (text, fn) => {
    const b = bar.appendChild(document.createElement('button'));
    b.type = 'button'; b.textContent = text; b.style.cssText = base + 'border-radius:999px;padding:6px 12px;font:700 12px system-ui';
    b.onclick = fn;
  };
  action('Par défaut', () => { pos = JSON.parse(JSON.stringify(DEF)); place(); });
  action('OK', () => { edit = false; try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch (e) { /* facultatif */ } update(); });
  const active = () => !edit && innerWidth > innerHeight && matchMedia('(pointer: coarse)').matches && !!(window.mafDriving && window.mafDriving());
  function update() {
    const on = edit || active();
    bar.style.display = edit ? 'flex' : 'none';
    if (on !== shown) { shown = on; layer.style.display = on ? 'block' : 'none'; for (const k in held) held[k] = false; }
    if (on) place();
  }
  window.mafDriveAxes = () => active() ? { x: (held.right ? 1 : 0) - (held.left ? 1 : 0), z: (held.up ? 1 : 0) - (held.down ? 1 : 0) } : null;
  setInterval(update, 250);
  addEventListener('resize', update);
  (function settings() {
    const phone = document.getElementById('mafPhone'), box = phone && phone.querySelector('.ms');
    if (!box) return setTimeout(settings, 500);
    function add() {
      if (!box.firstChild || box.querySelector('.dp-set')) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dp-set'; b.textContent = '🚗 Placer les boutons de conduite';
      b.style.cssText = 'display:block;width:100%;margin:8px 0;padding:10px;border:0;border-radius:12px;background:#111;color:#fff;font:700 12px system-ui;cursor:pointer';
      b.onclick = () => {
        if (innerWidth <= innerHeight) { b.textContent = 'Tourne d’abord le téléphone à l’horizontale'; return; }
        const home = phone.querySelector('.mp-homebtn');
        if (home) home.click();
        edit = true; update();
      };
      box.insertBefore(b, box.children[1] || null);
    }
    new MutationObserver(add).observe(box, { childList: true });
    add();
  })();
})();
