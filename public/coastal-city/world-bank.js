/* MAF-WORLD-BANK-V1 : application Banque du telephone. */
(function start() {
  'use strict';
  const phone = document.getElementById('mafPhone');
  const page = phone && phone.querySelector('.mp-page');
  if (!page) { setTimeout(start, 300); return; }
  const P = '#mafPhone .bk', fmt = n => Number(n || 0).toLocaleString('fr-FR');
  const css = document.createElement('style');
  css.textContent = P + '{display:none;position:absolute;inset:0;box-sizing:border-box;background:#fff;flex-direction:column;gap:8px;padding:52px 12px 34px;overflow-y:auto;touch-action:pan-y;color:#111;text-align:left;font-size:12px}' +
    '#mafPhone .mp-page[data-app=banque] .bk{display:flex}' + P + ' h3{margin:0;font-size:21px}' +
    P + ' section{background:#f2f2f7;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px}' +
    P + ' b{font-size:17px}' + P + ' input{border:1px solid #d5d5dc;border-radius:10px;padding:8px;font-size:16px;width:100%;box-sizing:border-box;background:#fff;color:#111}' +
    P + ' button{border:0;border-radius:999px;padding:9px;background:#111;color:#fff;font-weight:700;cursor:pointer}' + P + ' button:disabled{opacity:.4}';
  const C = P + ' .card', chipLines = ['0,50 35,50', '0,20 20,20 35,35', '50,0 50,35', '65,35 80,20 100,20', '100,50 65,50', '35,35 65,35 65,65 35,65 35,35', '0,80 20,80 35,65', '50,100 50,65', '65,65 80,80 100,80'];
  css.textContent += C + '{flex:none;align-self:center;position:relative;overflow:hidden;width:10.3em;height:6.8em;font-size:19px;border-radius:.5em;color:#fff;background:radial-gradient(circle at 100% 0%,#ffffff14 29.5%,#fff0 30%),radial-gradient(circle at 100% 0%,#ffffff14 39.5%,#fff0 40%),radial-gradient(circle at 100% 0%,#ffffff14 49.5%,#fff0 50%),#1f2a6b;box-shadow:0 .2em .7em #0005;animation:bkTurn 3s ease-in-out infinite}' +
    C + '__info{position:absolute;inset:0;display:flex;flex-wrap:wrap;align-items:center;padding:.5em;font:12px/1 "DM Sans",system-ui,sans-serif;box-sizing:border-box}' +
    C + '__logo{width:100%;font-weight:800;font-style:italic}' +
    C + '__chip{position:relative;overflow:hidden;width:22px;height:22px;border-radius:3px;background:linear-gradient(#b3b3b3,#ccc);box-shadow:0 0 0 1px #0008 inset}' +
    C + '__chip svg{width:100%;height:100%}' +
    C + '__chip-texture,' + C + '__texture{position:absolute;top:0;left:0;width:200%;height:100%;pointer-events:none;animation:bkShine 3s ease-in-out infinite}' +
    C + '__chip-texture{background:linear-gradient(-80deg,#fff0,#fff9 48% 52%,#fff0)}' + C + '__texture{background:linear-gradient(-80deg,#ffffff4d 25%,#fff0 45%)}' +
    C + '__money{margin-left:auto;text-align:right}' + P + ' .card__money b{display:block;font-size:17px;color:#ffd166}' + C + '__money span{font-size:10px;opacity:.85}' +
    C + '__number{width:100%;display:flex;justify-content:space-between;font:700 14px "Courier Prime",monospace;text-shadow:0 1px #0008}' +
    C + '__exp,' + C + '__name{width:100%;font:700 11px "Courier Prime",monospace;text-transform:uppercase;text-shadow:0 1px #0008}' +
    C + '__name{width:75%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}' +
    C + '__vendor{position:absolute;right:8px;bottom:7px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#ffe08a,#f59d1a);color:#1f2a6b;font:900 13px system-ui}' +
    '@keyframes bkTurn{0%,100%{transform:perspective(600px) rotateY(-8deg)}50%{transform:perspective(600px) rotateY(8deg)}}@keyframes bkShine{50%{transform:translateX(-50%)}}';
  document.head.appendChild(css);
  const root = document.createElement('div');
  root.className = 'bk';
  root.innerHTML = '<h3>Banque</h3>' +
    '<div class="card"><div class="card__info"><div class="card__logo">MAF Bank</div>' +
    '<div class="card__chip"><svg viewBox="0 0 100 100" aria-hidden="true">' + chipLines.map(p => '<polyline points="' + p + '" fill="none" stroke="#000" stroke-width="3" opacity=".8"/>').join('') + '</svg><div class="card__chip-texture"></div></div>' +
    '<div class="card__money"><b data-k="world">…</b><span data-k="real">…</span></div>' +
    '<div class="card__number" data-k="number">•••• •••• •••• ••••</div>' +
    '<div class="card__exp" data-k="exp">Expire --/--</div><div class="card__name" data-k="name">…</div></div>' +
    '<div class="card__vendor">M</div><div class="card__texture"></div></div>' +
    '<button type="button" data-k="copy" disabled>📋 Copier le numéro</button>' +
    '<section>Bonus du jour<button type="button" data-k="gift" disabled>…</button></section>' +
    '<section>Convertir en argent du jeu<input data-k="f" inputmode="numeric" placeholder="Montant en F (min. 100)" aria-label="Montant en F">' +
    '<span data-k="preview"></span><button type="button" data-k="go" disabled>Convertir</button>' +
    '<small>Définitif : l’argent du jeu ne peut pas être retiré.</small></section>' +
    '<span data-k="msg" role="status"></span>';
  page.insertBefore(root, page.firstChild);
  const q = k => root.querySelector('[data-k=' + k + ']');
  let data = null, until = 0, busy = false, key = null;
  const amount = () => Number(q('f').value.replace(/\D/g, ''));

  async function call(path, body) {
    const a = window.mafSocialAuth && window.mafSocialAuth();
    if (!a || !a.token) throw new Error('Connecte-toi à ton compte.');
    const r = await fetch(a.api + '/api/world/wallet' + path, { method: body ? 'POST' : 'GET', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.token }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Service indisponible.');
    return j;
  }
  function render() {
    const left = Math.max(0, Math.ceil((until - Date.now()) / 1000)), f = amount();
    q('world').textContent = data ? '$' + fmt(data.world_cash) : '…';
    q('real').textContent = data ? 'Réel : ' + fmt(data.balance) + ' F' : '…';
    q('gift').textContent = !data ? '…' : left ? 'Disponible dans ' + Math.floor(left / 3600) + ' h ' + Math.ceil(left % 3600 / 60 - 0.01) + ' min' : 'Prendre $' + fmt(data.gift);
    q('gift').disabled = !data || left > 0 || busy;
    q('preview').textContent = data && f ? (f > data.balance ? 'Solde réel insuffisant' : 'Tu reçois $' + fmt(f * data.rate)) : '';
    q('go').disabled = !data || busy || f < 100 || f > data.balance;
  }
  let card = null;
  async function loadCard() {
    const a = window.mafSocialAuth && window.mafSocialAuth();
    if (card || !a || !a.token) return;
    try {
      const r = await fetch(a.api + '/api/world/card', { cache: 'no-store', headers: { Authorization: 'Bearer ' + a.token } });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      card = j;
      q('number').innerHTML = j.number.match(/.{4}/g).map(g => '<span>' + g + '</span>').join('');
      q('exp').textContent = 'Expire ' + j.expiry;
      q('name').textContent = j.name;
      q('copy').disabled = false;
    } catch (e) { q('msg').textContent = e.message || 'Carte indisponible.'; }
  }
  q('copy').onclick = async () => {
    if (!card) return;
    let ok = false;
    try { await navigator.clipboard.writeText(card.number); ok = true; }
    catch (e) {
      const t = document.body.appendChild(document.createElement('textarea'));
      t.value = card.number; t.select(); ok = document.execCommand('copy'); t.remove();
    }
    q('msg').textContent = ok ? 'Numéro copié ✔' : 'Copie impossible.';
  };
  function apply(d) {
    data = d; until = Date.now() + d.next_in * 1000;
    if (window.mafBankSync) window.mafBankSync({ balance: d.balance, world_cash: d.world_cash });
  }
  async function run(fn, done) {
    if (busy) return;
    busy = true; q('msg').textContent = ''; render();
    try { if (fn) await fn(); apply(await call('/daily')); q('msg').textContent = done || ''; }
    catch (e) { q('msg').textContent = e.message; }
    finally { busy = false; render(); }
  }
  q('gift').onclick = () => run(() => call('/daily', {}), 'Bonus ajouté ✔');
  q('f').oninput = () => { key = null; render(); };
  q('f').onkeydown = e => e.stopPropagation();
  q('go').onclick = () => {
    const f = amount();
    key = key || (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ Math.random() * 16 >> c / 4).toString(16)));
    run(async () => {
      await call('/convert', { direction: 'in', f, request_key: key });
      key = null; q('f').value = '';
      try { parent.postMessage({ mafWorldWalletChanged: true }, location.origin); } catch (e) { /* hors cadre */ }
    }, 'Conversion faite ✔');
  };
  const shown = () => page.getAttribute('data-app') === 'banque' && page.classList.contains('on');
  new MutationObserver(() => { if (shown()) { loadCard(); run(); } }).observe(page, { attributes: true, attributeFilter: ['data-app', 'class'] });
  setInterval(() => { if (shown()) render(); }, 15000);
  window.mafBankOpen = () => {
    if (!phone.classList.contains('open')) phone.click();
    setTimeout(() => phone.querySelector('.mp-appb[data-app=banque]').click(), 250);
  };
})();
