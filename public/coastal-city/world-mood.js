/* MAF-WORLD-MOOD-V1 : application Suivi (joie) et commande au bar. */
(function start() {
  'use strict';
  const phone = document.getElementById('mafPhone');
  const page = phone && phone.querySelector('.mp-page'), grid = phone && phone.querySelector('.mp-grid');
  if (!page || !grid) return setTimeout(start, 400);
  const P = '#mafPhone .jo', B = 'border:1px solid #ffffff55;border-radius:999px;padding:9px 14px;background:#05030Fd9;color:#fff;font:700 13px system-ui;cursor:pointer';
  const css = document.head.appendChild(document.createElement('style'));
  css.textContent = P + '{display:none;position:absolute;left:0;right:0;top:52px;bottom:34px;flex-direction:column;gap:10px;padding:0 14px;color:#111;text-align:left;font-size:12px}' +
    '#mafPhone .mp-page[data-app=suivi] .jo{display:flex}' + P + ' h3{margin:0;font-size:21px}' +
    P + ' section{background:#f2f2f7;border-radius:14px;padding:12px}' + P + ' header{display:flex;justify-content:space-between;font-weight:800;font-size:15px}' +
    P + ' .g{height:12px;border-radius:9px;background:#dcdce3;overflow:hidden;margin-top:8px}' + P + ' .g i{display:block;height:100%;width:0;background:#ffb300;transition:width .5s}';
  grid.insertAdjacentHTML('beforeend', '<button type="button" class="mp-appb" data-app="suivi"><span class="mp-icw"><span class="mp-ic">' +
    '<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="#ffcc33"/><circle cx="30" cy="30" r="19" fill="none" stroke="#3a2a00" stroke-width="4"/>' +
    '<circle cx="23" cy="25" r="3" fill="#3a2a00"/><circle cx="37" cy="25" r="3" fill="#3a2a00"/><path d="M21 36q9 9 18 0" fill="none" stroke="#3a2a00" stroke-width="4" stroke-linecap="round"/></svg>' +
    '</span></span><span class="mp-lbl">Suivi</span></button>');
  const root = document.createElement('div');
  root.className = 'jo';
  root.innerHTML = '<h3>Suivi</h3>' + [['joy', '😊', 'Joie'], ['social', '👥', 'Social'], ['food', '🍔', 'Faim']].map(g =>
    '<section data-g="' + g[0] + '"><header><span>' + g[1] + ' ' + g[2] + '</span><span class="v">…</span></header><div class="g"><i></i></div></section>').join('') +
    '<small>😊 boire au bar · 👥 rencontrer des joueurs, aller en boîte · 🍔 manger</small>';
  page.insertBefore(root, page.querySelector('.mp-homebtn'));

  const note = document.createElement('div');
  async function call(path, body) {
    const a = window.mafSocialAuth && window.mafSocialAuth();
    if (!a || !a.token) throw new Error('Connecte-toi à ton compte.');
    const r = await fetch(a.api + '/api/world/mood' + path, { method: body ? 'POST' : 'GET', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.token }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Service indisponible.');
    return j;
  }
  const gauge = (key, v) => {
    const s = root.querySelector('[data-g=' + key + ']');
    s.querySelector('.v').textContent = v + ' / 100'; s.querySelector('.g i').style.width = v + '%';
  };
  const show = joy => gauge('joy', joy);
  const food = () => { if (window.mafEnergy) gauge('food', window.mafEnergy()); };
  const load = () => { food(); call('').then(j => { show(j.joy); gauge('social', j.social); }).catch(() => {}); };
  new MutationObserver(() => { if (page.getAttribute('data-app') === 'suivi') load(); }).observe(page, { attributes: true, attributeFilter: ['data-app'] });

  const bar = document.body.appendChild(document.createElement('div'));
  bar.style.cssText = 'position:fixed;z-index:55;right:calc(10px + env(safe-area-inset-right,0px));top:calc(50% - 4px);width:46px;height:46px;display:none';
  const list = bar.appendChild(document.createElement('div'));
  list.style.cssText = 'position:absolute;right:54px;top:50%;transform:translateY(-50%);display:none;flex-direction:column;align-items:flex-end;gap:6px;white-space:nowrap';
  note.style.cssText = B + ';display:none;position:absolute;right:54px;top:-44px;white-space:nowrap;pointer-events:none';
  bar.appendChild(note);
  let busy = false, timer = 0;
  const say = text => { note.textContent = text; note.style.display = 'block'; clearTimeout(timer); timer = setTimeout(() => { note.style.display = 'none'; }, 3000); };
  const button = (parent, text, onTap) => {
    const b = parent.appendChild(document.createElement('button'));
    b.type = 'button'; b.textContent = text; b.style.cssText = B;
    b.onclick = e => { e.stopPropagation(); onTap(); };
  };
  [['beer', '🍺', 300, 10], ['wine', '🍷', 500, 15], ['whisky', '🥃', 1000, 30]].forEach(([id, name, price, joy]) =>
    button(list, name + ' $' + price + '  😊 +' + joy, async () => {
      if (busy) return;
      busy = true; list.style.display = 'none';
      try {
        const j = await call('/drink', { drink: id });
        show(j.joy);
        if (window.mafBankSync) window.mafBankSync({ balance: j.balance, world_cash: j.world_cash });
        say('🥂 😊 ' + j.joy + ' / 100');
      } catch (e) { say(e.message); }
      finally { busy = false; }
    }));
  button(bar, '🍷', () => { list.style.display = list.style.display === 'none' ? 'flex' : 'none'; });
  bar.lastChild.setAttribute('aria-label', 'Commander');
  bar.lastChild.style.cssText += ';width:46px;height:46px;padding:0;border-radius:50%;font-size:18px';
  setInterval(() => { if (page.getAttribute('data-app') === 'suivi') food(); }, 2000);
  setInterval(() => {
    const m = !document.hidden && window.mafMeet && window.mafMeet();
    if (m && (m.near.length || m.club)) call('/social', m).catch(() => {});
  }, 30000);
  setInterval(() => {
    const seated = !!(window.mafClubSeated && window.mafClubSeated());
    bar.style.display = seated ? 'block' : 'none';
    if (!seated) list.style.display = 'none';
  }, 300);
})();
