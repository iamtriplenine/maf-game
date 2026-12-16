/* MAF-PHONE-SKIN-V1 : nouveau boitier, application Bourse et theme clair/sombre du telephone. */
(function () {
  'use strict';
  const P = '#mafPhone', D = P + '.ph-dark ';
  const CSS = `
P .mp-body{padding:8px;border-radius:48px;background:linear-gradient(160deg,#1b2030,#05060a);box-shadow:0 0 0 2px #46506a,0 0 0 4px #141824,0 14px 38px rgba(0,0,0,.6)}
P .mp-screen{border-radius:40px}
P .ph-island{position:absolute;left:50%;top:8px;width:72px;height:21px;margin-left:-36px;border-radius:12px;background:#000;z-index:20;pointer-events:none}
P .mp-bar{padding:0 14px}
P .mp-name{max-width:60px;overflow:hidden;text-overflow:ellipsis;font-size:12px}
P .mp-batt,P .mv-batt{border:0;background:#22c55e;color:#04210f}
P .mp-homebtn i{background:#fff}
P .mp-page .mp-homebtn i{background:#1b1130}
P .mp-grid{padding:0 5px;grid-template-columns:repeat(4,48px);column-gap:8px}
P .mp-icw,P .mp-ic,P .mp-ic svg{width:48px;height:48px}
P .mp-ic{border-radius:13px}
P .mp-lbl{font-size:9.5px}
P .bo{display:none;position:absolute;inset:0;flex-direction:column;align-items:center;gap:8px;padding:38px 11px 26px;background:linear-gradient(#242b57,#0a0d16 62%);color:#fff}
P .mp-page[data-app=bourse] .bo{display:flex}
P .mp-page[data-app=bourse] .mp-exit{display:none}
P .mp-page[data-app=bourse] .mp-homebtn i{background:#fff}
P .bo-time{font-size:46px;font-weight:800;line-height:48px}
P .bo-date{font-size:11px;color:#9aa0b8}
P .bo-card{width:100%;padding:9px 11px;border:1px solid #1f6f8b;border-radius:17px;background:#141b30}
P .bo-head{display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#3fd0e8}
P .bo-price{font-size:18px;font-weight:800;margin-top:3px}
P .bo-card svg{display:block;width:100%;height:42px;fill:none;stroke-width:2}
P .bo-apps{display:flex;justify-content:space-between;width:100%}
P .bo-apps button{width:46px;padding:0;border:0;background:none;color:#fff;font:700 9px system-ui,sans-serif;cursor:pointer}
P .bo-apps i{display:grid;place-items:center;width:46px;height:46px;margin-bottom:4px;border-radius:13px}
P .bo-apps svg{width:24px;height:24px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
P .bo-stats{display:flex;justify-content:space-around;width:100%;padding:9px 4px;border-radius:15px;background:#161c2c;text-align:center;font-size:8.5px;color:#9aa0b8}
P .bo-stats b{display:block;font-size:13px;color:#fff}
P .bo-tip{font-size:10px;text-align:center;color:#9aa0b8}
D.mp-page{background:#0e1018}
D.mv,D.mt,D.ms,D.so{color:#f2f3f7}
D.mv-top,D.mv-title,D.mv-name,D.mv-car,D.mt-top,D.mt-title{color:#f2f3f7}
D.mv-search,D.mv-search input,D.ms button,D.mt-c,D.so-b,D.so-form input,D.so-m,D.mp-exit{background-color:#232736;color:#f2f3f7}
D.so-row{border-color:#232736}
D.so-b svg{stroke:#f2f3f7}
D.mp-exit svg path{stroke:#f2f3f7}
D.ms button[aria-pressed=true],D.so-m.mine{background:#0a7cff}
D.mt-c[aria-pressed=true]{background:#4a3a0a}
D.mt-hint{color:#aab}
D.mp-page .mp-homebtn i{background:#fff}`.replace(/^D/gm, D).replace(/,D/g, ',' + D).replace(/^P /gm, P + ' ').replace(/,P /g, ',' + P + ' ');

  const ico = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const APPS = [
    ['Voleur', '#1d8fee', 'M5 9h14M7 9l2-5h6l2 5M8 14a2 2 0 104 0 2 2 0 10-4 0M12 14a2 2 0 104 0 2 2 0 10-4 0'],
    ['MemeCoin', '#e8ad26', 'M12 3v18M16 7H10a3 3 0 000 6h4a3 3 0 010 6H8'],
    ['Messages', '#27b84f', 'M4 5h16v11H9l-5 4z'],
    ['Marché', '#1b2130', 'M6 19v-5M12 19V9M18 19V5']];
  let theme = 'light';
  try { theme = localStorage.getItem('maf:phone-theme') || 'light'; } catch (e) { /* facultatif */ }

  // Cours fictif calcule a partir de l'heure : le meme pour tous les joueurs.
  const price = t => 70000 + 2600 * Math.sin(t / 97) + 1100 * Math.sin(t / 23) + 420 * Math.sin(t / 7) + 160 * Math.sin(t / 2.3);
  const money = v => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function start() {
    const phone = document.querySelector(P), page = phone && phone.querySelector('.mp-page'), grid = phone && phone.querySelector('.mp-grid');
    if (!page || !grid) return setTimeout(start, 500);
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = CSS;
    const island = phone.querySelector('.mp-screen').appendChild(document.createElement('div'));
    island.className = 'ph-island';
    phone.classList.toggle('ph-dark', theme === 'dark');

    grid.insertAdjacentHTML('beforeend', '<button type="button" class="mp-appb" data-app="bourse"><span class="mp-icw"><span class="mp-ic">' +
      '<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="#141b30"/><path d="M9 43l13-14 10 8 18-22M39 15h11v11" fill="none" stroke="#2ee58a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</span></span><span class="mp-lbl">Bourse</span></button>');

    const bo = page.appendChild(document.createElement('div'));
    bo.className = 'bo';
    bo.innerHTML = '<div class="bo-time"></div><div class="bo-date"></div>' +
      '<div class="bo-card"><div class="bo-head"><span>MafCoin $MAF</span><span class="bo-var"></span></div><div class="bo-price"></div>' +
      '<svg viewBox="0 0 180 42" preserveAspectRatio="none" aria-hidden="true"><polyline/></svg></div>' +
      '<div class="bo-apps">' + APPS.map(a => '<button type="button" data-bo="' + a[0] + '"><i style="background:' + a[1] + '">' + ico(a[2]) + '</i>' + a[0] + '</button>').join('') + '</div>' +
      '<div class="bo-stats"><div><b class="bo-hi"></b>PLUS HAUT</div><div><b class="bo-pc"></b>VARIATION</div><div><b class="bo-lo"></b>PLUS BAS</div></div>' +
      '<div class="bo-tip">Cours fictif, uniquement pour le jeu.</div>';
    const q = s => bo.querySelector(s);
    bo.addEventListener('click', e => {
      const b = e.target.closest('[data-bo]');
      if (!b) return;
      if (b.dataset.bo === 'Messages') phone.querySelector('.mp-appb[data-app=messages]').click();
      else q('.bo-tip').textContent = b.dataset.bo + ' : bientôt disponible.';
    });

    function draw() {
      if (page.getAttribute('data-app') !== 'bourse') return;
      const now = new Date(), end = Math.floor(now / 1000);
      const v = Array.from({ length: 60 }, (_, i) => price(end - (59 - i) * 5));
      const hi = Math.max(...v), lo = Math.min(...v), pc = (v[59] / v[0] - 1) * 100, color = pc < 0 ? '#ff4d63' : '#2ee58a';
      q('.bo-time').textContent = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      q('.bo-date').textContent = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      q('.bo-price').textContent = money(v[59]);
      for (const s of ['.bo-var', '.bo-pc']) { q(s).textContent = (pc < 0 ? '' : '+') + pc.toFixed(2) + '%'; q(s).style.color = color; }
      q('.bo-hi').textContent = (hi / 1000).toFixed(1) + 'K';
      q('.bo-lo').textContent = (lo / 1000).toFixed(1) + 'K';
      const line = q('polyline');
      line.setAttribute('points', v.map((x, i) => (i * 180 / 59).toFixed(1) + ',' + (39 - (x - lo) / (hi - lo || 1) * 36).toFixed(1)).join(' '));
      line.setAttribute('stroke', color);
    }
    new MutationObserver(draw).observe(page, { attributes: true, attributeFilter: ['data-app'] });
    setInterval(draw, 2000);

    // Choix du theme dans les parametres (la liste est reconstruite a chaque ouverture).
    const settings = phone.querySelector('.ms');
    function themeButtons() {
      if (!settings || !settings.firstChild || settings.querySelector('.ph-theme')) return;
      const box = document.createElement('div');
      box.className = 'ph-theme';
      box.appendChild(document.createElement('h4')).textContent = 'Thème du téléphone';
      for (const [id, label] of [['light', 'Clair'], ['dark', 'Sombre']]) {
        const b = box.appendChild(document.createElement('button'));
        b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(theme === id));
        b.onclick = () => {
          theme = id;
          try { localStorage.setItem('maf:phone-theme', id); } catch (e) { /* facultatif */ }
          phone.classList.toggle('ph-dark', id === 'dark');
          box.remove(); themeButtons();
        };
      }
      settings.insertBefore(box, settings.children[1] || null);
    }
    if (settings) new MutationObserver(themeButtons).observe(settings, { childList: true });
  }
  start();
})();
