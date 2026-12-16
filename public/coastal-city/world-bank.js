/* MAF-WORLD-BANK-V1 : application Banque du telephone. */
(function start() {
  'use strict';
  const phone = document.getElementById('mafPhone');
  const page = phone && phone.querySelector('.mp-page');
  if (!page) { setTimeout(start, 300); return; }
  const P = '#mafPhone .bk', fmt = n => Number(n || 0).toLocaleString('fr-FR');
  const css = document.createElement('style');
  css.textContent = P + '{display:none;position:absolute;left:0;right:0;top:52px;bottom:34px;flex-direction:column;gap:8px;padding:0 12px;overflow-y:auto;touch-action:pan-y;color:#111;text-align:left;font-size:12px}' +
    '#mafPhone .mp-page[data-app=banque] .bk{display:flex}' + P + ' h3{margin:0;font-size:21px}' +
    P + ' section{background:#f2f2f7;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px}' +
    P + ' b{font-size:17px}' + P + ' input{border:1px solid #d5d5dc;border-radius:10px;padding:8px;font-size:16px;width:100%;box-sizing:border-box;background:#fff;color:#111}' +
    P + ' button{border:0;border-radius:999px;padding:9px;background:#111;color:#fff;font-weight:700;cursor:pointer}' + P + ' button:disabled{opacity:.4}';
  document.head.appendChild(css);
  const root = document.createElement('div');
  root.className = 'bk';
  root.innerHTML = '<h3>Banque</h3>' +
    '<section>Solde du jeu<b data-k="world">…</b>Solde réel<b data-k="real">…</b></section>' +
    '<section>Bonus du jour<button type="button" data-k="gift" disabled>…</button></section>' +
    '<section>Convertir en argent du jeu<input data-k="f" inputmode="numeric" placeholder="Montant en F (min. 100)" aria-label="Montant en F">' +
    '<span data-k="preview"></span><button type="button" data-k="go" disabled>Convertir</button>' +
    '<small>Définitif : l’argent du jeu ne peut pas être retiré.</small></section>' +
    '<span data-k="msg" role="status"></span>';
  page.insertBefore(root, page.querySelector('.mp-homebtn'));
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
    q('real').textContent = data ? fmt(data.balance) + ' F' : '…';
    q('gift').textContent = !data ? '…' : left ? 'Disponible dans ' + Math.floor(left / 3600) + ' h ' + Math.ceil(left % 3600 / 60 - 0.01) + ' min' : 'Prendre $' + fmt(data.gift);
    q('gift').disabled = !data || left > 0 || busy;
    q('preview').textContent = data && f ? (f > data.balance ? 'Solde réel insuffisant' : 'Tu reçois $' + fmt(f * data.rate)) : '';
    q('go').disabled = !data || busy || f < 100 || f > data.balance;
  }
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
  new MutationObserver(() => { if (shown()) run(); }).observe(page, { attributes: true, attributeFilter: ['data-app', 'class'] });
  setInterval(() => { if (shown()) render(); }, 15000);
  window.mafBankOpen = () => {
    if (!phone.classList.contains('open')) phone.click();
    setTimeout(() => phone.querySelector('.mp-appb[data-app=banque]').click(), 250);
  };
})();
