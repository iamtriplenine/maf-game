/* MAF-WORLD-GESTURES-V1 : toucher un joueur proche affiche les raccourcis de geste. */
(function () {
  'use strict';
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const G = {
    hello: ['Saluer', 'te salue', '<path d="M8 12V6a1.5 1.5 0 013 0v5V4.5a1.5 1.5 0 013 0V11V6a1.5 1.5 0 013 0v8a7 7 0 01-7 7c-3 0-4-2-7-7 0-2 2-2 3 0z"/>'],
    talk: ['Discuter', 'veut discuter', '<path d="M4 5h16v11H9l-5 4z"/>'],
    bravo: ['Bravo', 'te dit bravo', '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/>'],
    like: ['J\u2019aime', 't\u2019aime bien', '<path d="M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z"/>']
  };
  const css = document.createElement('style');
  css.textContent = '.gx{position:fixed;z-index:60;left:0;top:0;width:0;height:0}' +
    '.gx button{position:absolute;width:46px;height:46px;margin:-23px;padding:11px;border-radius:50%;border:1px solid #ffffff40;background:#05030Fd9;cursor:pointer}' +
    '.gx svg,.gc svg{display:block;width:22px;height:22px;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.gc{position:fixed;z-index:61;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:92vw;padding:7px 10px;border-radius:999px;background:#05030Fee;color:#fff;font:600 13px system-ui;white-space:nowrap}' +
    '.gc span{overflow:hidden;text-overflow:ellipsis}.gc button{border:0;border-radius:999px;padding:6px 11px;background:#ffffff26;color:#fff;font:600 12px system-ui;cursor:pointer}';
  document.head.appendChild(css);
  let menu = null, card = null, cardTimer = 0, down = null;
  const B = () => window.mafGestureBridge;
  const el = (tag, cls, parent) => { const n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; };

  function closeMenu() { if (menu) { menu.box.remove(); menu = null; } }
  function closeCard() { clearTimeout(cardTimer); if (card) { card.remove(); card = null; } }
  function show(icon, text, actions, ms) {
    closeCard();
    card = el('div', 'gc', document.body);
    if (icon) card.insertAdjacentHTML('beforeend', svg(icon));
    el('span', '', card).textContent = text;
    for (const [label, fn] of actions || []) {
      const b = el('button', '', card); b.type = 'button'; b.textContent = label;
      b.onclick = e => { e.stopPropagation(); closeCard(); fn(); };
    }
    cardTimer = setTimeout(closeCard, ms || 3000);
  }
  function openChat(chat) {
    const phone = document.getElementById('mafPhone');
    if (!phone || !window.mafOpenChat) return show(G.talk[2], 'Ouvre Messages dans ton téléphone.');
    if (!phone.classList.contains('open')) phone.click();
    setTimeout(() => window.mafOpenChat(chat), 250);
  }
  async function send(to, kind) {
    const a = window.mafSocialAuth && window.mafSocialAuth();
    if (!a || !a.token) return;
    try {
      const r = await fetch(a.api + '/api/world/gesture', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.token }, body: JSON.stringify({ to, kind }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Envoi impossible.');
      if (j.chat) openChat(j.chat);
      else if (G[kind]) show(G[kind][2], kind === 'talk' ? 'Demande envoyée' : G[kind][0] + ' envoyé');
    } catch (e) { show(null, e.message); }
  }
  window.mafGestureNotice = n => {
    if (n.g === 'yes') return show(G.talk[2], n.name + ' accepte de discuter', [['Ouvrir', () => openChat(n.chat)]], 12000);
    if (n.g === 'no') return show(G.talk[2], n.name + ' n\u2019est pas disponible');
    const g = G[n.g]; if (!g) return;
    const acts = n.g === 'talk' ? [['Accepter', () => send(n.from, 'yes')], ['Refuser', () => send(n.from, 'no')]]
      : n.g === 'hello' ? [['Répondre', () => send(n.from, 'hello')]] : [];
    show(g[2], n.name + ' ' + g[1], acts, n.g === 'talk' ? 30000 : 8000);
  };
  function openMenu(id) {
    closeMenu();
    const box = el('div', 'gx', document.body);
    Object.keys(G).forEach((k, i) => {
      const b = el('button', '', box), a = (-165 + i * 50) * Math.PI / 180;   // arc au-dessus du joueur
      b.type = 'button'; b.title = G[k][0]; b.setAttribute('aria-label', G[k][0]);
      b.innerHTML = svg(G[k][2]);
      b.style.left = Math.cos(a) * 72 + 'px'; b.style.top = Math.sin(a) * 72 + 'px';
      b.onclick = e => { e.stopPropagation(); closeMenu(); send(id, k); };
    });
    const m = menu = { box, id, until: Date.now() + 6000 };
    (function follow() {
      if (menu !== m) return;
      const p = B().players().find(q => q.id === id);
      if (!p || Date.now() > m.until) return closeMenu();
      box.style.transform = 'translate(' + Math.max(95, Math.min(innerWidth - 95, p.x)) + 'px,' + Math.max(100, Math.min(innerHeight - 40, p.y)) + 'px)';
      requestAnimationFrame(follow);
    })();
  }
  const world = t => t && t.closest && t.closest('#gl,#stickZone,#lookZone');
  document.addEventListener('pointerdown', e => {
    if (menu && !menu.box.contains(e.target)) closeMenu();
    down = e.isPrimary && world(e.target) ? { x: e.clientX, y: e.clientY, t: Date.now() } : null;
  }, true);
  document.addEventListener('pointerup', e => {
    const d = down; down = null;
    if (!d || !B() || Date.now() - d.t > 350 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
    let best = null, min = 60;
    for (const p of B().players()) { const k = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (k < min) { min = k; best = p; } }
    if (best) openMenu(best.id);
  }, true);
})();
