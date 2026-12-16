/* MAF-WORLD-SOCIAL-V1 : applications Contacts et Messages du telephone. */
(function () {
  'use strict';
  let phone, page, box, data = null, chat = null, sig = '', busy = false, last = 0;

  const ICON = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    add: '<path d="M12 5v14M5 12h14"/>',
    ok: '<path d="M4 12l5 5L20 6"/>',
    no: '<path d="M6 6l12 12M18 6L6 18"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z"/>',
    del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    block: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
    send: '<path d="M3 12l18-8-7 17-3-7z"/>'
  };
  const app = () => { const a = page.getAttribute('data-app'); return a === 'contacts' || a === 'messages' ? a : null; };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(icon, label, action) {
    const b = el('button', 'so-b');
    b.type = 'button'; b.setAttribute('aria-label', label); b.title = label;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[icon] + '</svg>';
    b.addEventListener('click', action);
    return b;
  }
  async function call(path, body) {
    const a = window.mafSocialAuth && window.mafSocialAuth();
    if (!a || !a.ready || !a.token) throw new Error('Connecte-toi pour utiliser le téléphone.');
    const headers = { Authorization: 'Bearer ' + a.token };
    if (body) headers['Content-Type'] = 'application/json';
    const r = await fetch(a.api + '/api/world/social' + path, { method: body ? 'POST' : 'GET', cache: 'no-store', headers, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Connexion impossible.');
    return j;
  }
  const say = t => { const s = box.querySelector('.so-note'); if (s) s.textContent = t || ''; };
  async function act(path, body) {
    try { if (document.activeElement) document.activeElement.blur(); const j = await call(path, body); await refresh(true); say(j.message); return true; }
    catch (e) { say(e.message); return false; }
  }

  function badge(name, n) {
    const holder = phone.querySelector('.mp-appb[data-app="' + name + '"] .mp-icw');
    if (!holder) return;
    let b = holder.querySelector('.mp-badge');
    if (!n) { if (b) b.remove(); return; }
    if (!b) b = holder.appendChild(el('span', 'mp-badge'));
    b.textContent = n > 99 ? '99+' : n;
  }

  function row(name, sub, online, buttons, open) {
    const r = el('div', 'so-row');
    const who = el('div', 'so-who');
    const title = el('b', '', name);
    if (online) title.appendChild(el('i', 'so-on'));
    who.append(title, el('span', '', sub));
    if (open) who.addEventListener('click', open);
    r.append(who, ...buttons);
    return r;
  }
  function openChat(f) { chat = { id: f.id, name: f.name }; sig = ''; page.setAttribute('data-app', 'messages'); draw(); loadChat(); }

  window.mafOpenChat = openChat;

  function draw() {
    const which = app();
    if (!which) return;
    box.textContent = '';
    if (which === 'messages' && chat) return drawChat();
    box.appendChild(el('div', 'so-title', which === 'contacts' ? 'Contacts' : 'Messages'));
    box.appendChild(el('div', 'so-note'));
    const list = box.appendChild(el('div', 'so-list'));
    if (!data) { say('Chargement...'); return; }
    if (which === 'messages') {
      data.friends.slice().sort((a, b) => b.unread - a.unread || !!b.last - !!a.last).slice(0, 60).forEach(f => list.appendChild(
        row(f.name, f.unread ? f.unread + ' non lu(s)' : (f.last || 'Aucun message'), f.online, [btn('msg', 'Écrire à ' + f.name, () => openChat(f))], () => openChat(f))));
      if (!data.friends.length) list.appendChild(el('p', 'so-empty', 'Ajoute un ami dans Contacts pour discuter.'));
      return;
    }
    const form = el('form', 'so-form'), input = el('input');
    input.placeholder = 'Pseudo ou ID'; input.maxLength = 60; input.autocomplete = 'off';
    const go = btn('add', 'Ajouter un ami', () => {});
    go.type = 'submit';
    form.append(input, go);
    form.addEventListener('submit', e => { e.preventDefault(); const who = input.value.trim(); if (who) act('/add', { who }); else say('Entre un pseudo ou un ID.'); });
    // La meme case filtre la liste des amis pendant la saisie.
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      for (const r of list.querySelectorAll('.so-friend')) r.style.display = r.dataset.find.includes(q) ? '' : 'none';
    });
    list.append(form, el('div', 'so-me', data.me ? 'Ton ID : ' + data.me : ''));
    const head = t => list.appendChild(el('h4', '', t));
    if (data.requests.length) head('Demandes reçues');
    data.requests.forEach(p => list.appendChild(row(p.name, 'ID ' + p.id, false, [
      btn('ok', 'Accepter', () => act('/answer', { id: p.id, accept: true })),
      btn('no', 'Refuser', () => act('/answer', { id: p.id, accept: false }))])));
    head('Mes amis');
    data.friends.forEach(f => {
      // Deux touchers pour retirer ou bloquer : evite les erreurs.
      const sure = (path, body, text) => { let armed = 0; return () => { if (Date.now() - armed < 3000) act(path, body); else { armed = Date.now(); say(text); } }; };
      const line = list.appendChild(row(f.name, (f.online ? 'En ligne' : 'Hors ligne') + ' - ID ' + f.id, f.online, [
        btn('msg', 'Écrire', () => openChat(f)),
        btn('del', 'Retirer', sure('/remove', { id: f.id }, 'Touche encore pour retirer ' + f.name + '.')),
        btn('block', 'Bloquer', sure('/remove', { id: f.id, block: true }, 'Touche encore pour bloquer ' + f.name + '.'))]));
      line.classList.add('so-friend'); line.dataset.find = (f.name + ' ' + f.id).toLowerCase();
    });
    if (!data.friends.length) list.appendChild(el('p', 'so-empty', 'Pas encore d’ami.'));
    if (data.nearby.length) head('Dans la ville');
    data.nearby.forEach(p => list.appendChild(row(p.name, 'En ligne', true, [btn('add', 'Ajouter ' + p.name, () => act('/add', { id: p.id }))])));
  }

  function drawChat() {
    const top = el('div', 'so-head');
    top.append(btn('back', 'Retour', () => { chat = null; draw(); }), el('b', '', chat.name));
    const form = el('form', 'so-form'), input = el('input');
    input.placeholder = 'Message...'; input.maxLength = 300; input.autocomplete = 'off';
    const go = btn('send', 'Envoyer', () => {});
    go.type = 'submit';
    form.append(input, go);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || go.disabled || !chat) return;
      go.disabled = true;
      try { await call('/messages', { id: chat.id, text }); input.value = ''; say(''); sig = ''; await loadChat(); }
      catch (err) { say(err.message); }
      go.disabled = false;
    });
    // La saisie est en haut : le clavier du telephone couvre le bas de l'ecran.
    box.append(top, form, el('div', 'so-note'), el('div', 'so-list so-msgs'));
  }
  async function loadChat() {
    if (!chat || app() !== 'messages') return;
    const id = chat.id;
    try {
      const j = await call('/messages/' + id);
      if (!chat || chat.id !== id) return;
      const next = id + ':' + (j.messages[0] ? j.messages[0].id : 0);
      const list = box.querySelector('.so-msgs');
      if (!list || next === sig) return;
      sig = next; list.textContent = '';
      j.messages.forEach(m => list.appendChild(el('div', 'so-m' + (m.mine ? ' mine' : ''), m.text)));
    } catch (e) { say(e.message); }
  }

  async function refresh(force) {
    if (busy && !force) return;
    busy = true; last = Date.now();
    try {
      const fresh = await call('');
      const changed = JSON.stringify(fresh) !== JSON.stringify(data);
      data = fresh;
      badge('messages', data.friends.reduce((n, f) => n + f.unread, 0));
      badge('contacts', data.requests.length);
      // Ne pas effacer un champ en cours de saisie.
      const typing = document.activeElement && document.activeElement.tagName === 'INPUT' && box.contains(document.activeElement);
      if (changed && !chat && app() && !typing) draw();
    } catch (e) { if (app()) say(e.message); }
    busy = false;
  }

  function start() {
    phone = document.getElementById('mafPhone');
    page = phone && phone.querySelector('.mp-page');
    if (!page) return setTimeout(start, 500);
    const css = el('style');
    const s = '#mafPhone .so';
    css.textContent = s + '{display:none;position:absolute;left:0;right:0;top:52px;bottom:34px;flex-direction:column;padding:0 12px;color:#111;text-align:left}' +
      '#mafPhone .mp-page[data-app=contacts] .so,#mafPhone .mp-page[data-app=messages] .so{display:flex}' +
      s + '-title{font-size:21px;font-weight:800;padding:2px 2px 4px}' + s + '-note{min-height:14px;font-size:11px;color:#8a5a00}' +
      s + '-list{flex:1;min-height:0;overflow-y:auto;touch-action:pan-y}' + s + ' h4{margin:10px 0 4px;font-size:12px;color:#6b6b70}' +
      s + '-row{display:flex;align-items:center;gap:4px;padding:6px 0;border-bottom:1px solid #ececf1}' +
      s + '-who{flex:1;min-width:0}' + s + '-who b{display:block;font-size:13px}' +
      s + '-who span{display:block;font-size:11px;color:#6b6b70;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      s + '-on{display:inline-block;width:7px;height:7px;margin-left:5px;border-radius:50%;background:#22c55e}' +
      s + '-b{flex:none;width:28px;height:28px;padding:5px;border:0;border-radius:50%;background:#ececf1;cursor:pointer}' +
      s + '-b svg{display:block;width:18px;height:18px;fill:none;stroke:#111;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}' +
      s + '-form{display:flex;gap:6px;padding:4px 0}' +
      s + '-form input{flex:1;min-width:0;border:0;border-radius:14px;padding:6px 10px;background:#ececf1;color:#111;font-size:16px}' +
      s + '-me,' + s + '-empty{font-size:12px;color:#6b6b70}' + s + '-head{display:flex;align-items:center;justify-content:center;gap:8px;padding:0 36px}' +
      s + '-msgs{display:flex;flex-direction:column;gap:5px}' +
      s + '-m{align-self:flex-start;max-width:85%;padding:6px 10px;border-radius:13px;background:#ececf1;font-size:13px;overflow-wrap:anywhere;flex:none}' +
      s + '-m.mine{align-self:flex-end;background:#0a7cff;color:#fff}';
    document.head.appendChild(css);
    box = page.appendChild(el('div', 'so'));
    // Les touches tapees dans le telephone ne doivent pas faire bouger le personnage.
    for (const t of ['keydown', 'keyup']) box.addEventListener(t, e => e.stopPropagation());
    badge('messages', 0);
    new MutationObserver(() => {
      if (!app()) { chat = null; return; }
      draw();
      if (Date.now() - last > 1000) refresh();
    }).observe(page, { attributes: true, attributeFilter: ['data-app'] });
    setInterval(() => {
      if (document.hidden) return;
      const open = app() && phone.classList.contains('open');
      if (open && chat) loadChat();
      if (Date.now() - last > (open ? 6000 : 25000)) refresh();
    }, 3000);
    setTimeout(refresh, 4000);
  }
  start();
})();
