/* Paneles de contenido, dibujos de proyectos y fichas de la pared.
   Funciona aunque el 3D no cargue. El contenido sale de content.js */
(() => {
  const P = window.PORTFOLIO, T = window.T;
  const dialog = document.querySelector('#panel');
  const body = document.querySelector('#panel-body');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* ── dibujo a mano alzada en canvas ── */
  let seed = 1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const jit = (v, j) => v + (rnd() - .5) * j;
  // trazo de tinta: cada tramo se parte en pasos que tiemblan, se pasa un poco en las puntas
  // y se repasa con una segunda línea más fina, como dibujado con rotulador
  function rough(c, pts, {passes = 2, j = 4, close = false} = {}) {
    const base = c.lineWidth;
    if (close) pts = [...pts, pts[0]];
    for (let p = 0; p < passes; p++) {
      c.lineWidth = base * (p ? .5 : 1) * (.85 + rnd() * .3);
      c.beginPath();
      let first = true;
      for (let k = 1; k < pts.length; k++) {
        const [ax, ay] = pts[k - 1], [bx, by] = pts[k], len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / len, ny = (bx - ax) / len, steps = Math.max(2, Math.round(len / (j * 3)));
        const over = j * (.4 + rnd() * .6), ph = rnd() * 6.28, amp = j * .45, bow = (rnd() - .5) * j * .9;
        for (let s = 0; s <= steps; s++) {
          let t = s / steps;
          if (k === 1 && s === 0) t = -over / len; if (k === pts.length - 1 && s === steps) t = 1 + over / len;
          const w = Math.sin(t * 6.28 * (1 + len / 120) + ph) * amp + Math.sin(t * Math.PI) * bow + (rnd() - .5) * j * .35;
          const x = ax + (bx - ax) * t + nx * w, y = ay + (by - ay) * t + ny * w;
          if (first) { c.moveTo(x, y); first = false; } else c.lineTo(x, y);
        }
      }
      c.stroke();
    }
    c.lineWidth = base;
    // alguna gota de tinta al final del trazo
    if (rnd() < .35) { const [x, y] = pts[pts.length - 1]; c.beginPath(); c.arc(jit(x, j), jit(y, j), base * (.5 + rnd() * .4), 0, 7); c.fill(); }
  }
  const circlePts = (cx, cy, r, n = 30) => Array.from({length: n + 1}, (_, i) => [cx + Math.cos(i / n * 6.283) * r, cy + Math.sin(i / n * 6.283) * r]);
  const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  function blob(c, cx, cy, r) { c.beginPath(); circlePts(cx, cy, r, 18).forEach(([x, y], i) => i ? c.lineTo(jit(x, r * .15), jit(y, r * .15)) : c.moveTo(x, y)); c.fill(); }

  /* dibuja un icono de proyecto dentro del cuadro (x, y, s) */
  function icon(c, kind, X, Y, S) {
    const u = S / 100, at = (x, y) => [X + x * u, Y + y * u], j = u * 2.2;
    const R = (pts, o) => rough(c, pts.map(([x, y]) => at(x, y)), {j, ...o});
    const C = (x, y, r) => rough(c, circlePts(X + x * u, Y + y * u, r * u, 14), {j: j * .6});
    const B = (x, y, r) => blob(c, X + x * u, Y + y * u, r * u);
    if (kind === 'film') { C(42, 50, 30); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; C(42 + Math.cos(a) * 17, 50 + Math.sin(a) * 17, 7); } B(42, 50, 4); R([[64, 74], [92, 62], [96, 92]]); }
    else if (kind === 'route') {
      const n = [[14, 74], [30, 30], [52, 58], [68, 20], [86, 66], [42, 88], [90, 32]];
      [[0, 1], [1, 2], [2, 3], [3, 6], [2, 4], [0, 5], [5, 4], [1, 3]].forEach(([a, b]) => R([n[a], n[b]], {passes: 1}));
      n.forEach(([x, y], i) => { c.save(); c.fillStyle = '#f4f0e6'; c.beginPath(); c.arc(X + x * u, Y + y * u, 5 * u, 0, 7); c.fill(); c.restore(); C(x, y, 5); if (i % 2 === 0) B(x, y, 2.5); });
    } else if (kind === 'code') { R([[30, 25], [12, 50], [30, 75]]); R([[70, 25], [88, 50], [70, 75]]); R([[58, 18], [42, 82]]); }
    else if (kind === 'web') { R(rectPts(10, 18, 80, 64)); R([[10, 32], [90, 32]]); [16, 22, 28].forEach(x => B(x, 25, 2)); R(rectPts(18, 40, 30, 32)); R([[56, 44], [82, 44]]); R([[56, 54], [78, 54]]); R([[56, 64], [72, 64]]); }
    else if (kind === 'chip') { R(rectPts(28, 28, 44, 44)); R(rectPts(40, 40, 20, 20)); for (let i = 0; i < 4; i++) { const v = 34 + i * 11; R([[v, 28], [v, 14]]); R([[v, 72], [v, 86]]); R([[28, v], [14, v]]); R([[72, v], [86, v]]); } }
    else if (kind === 'eye') { R([[8, 50], [30, 26], [70, 26], [92, 50], [70, 74], [30, 74], [8, 50]]); C(50, 50, 16); B(50, 50, 8); R(rectPts(4, 6, 20, 14)); R(rectPts(76, 80, 20, 14)); }
    else if (kind === 'map') { R([[10, 80], [24, 62], [40, 70], [52, 44], [68, 52], [80, 26]]); R([[80, 26], [80, 8], [94, 14], [80, 20]], {passes: 1}); C(10, 80, 4); R([[30, 30], [36, 36]]); R([[36, 30], [30, 36]]); }
    else if (kind === 'game') { R([[14, 32], [86, 32], [92, 70], [72, 76], [62, 64], [38, 64], [28, 76], [8, 70], [14, 32]]); R([[26, 48], [38, 48]]); R([[32, 42], [32, 54]]); C(66, 44, 4); C(76, 52, 4); }
    else if (kind === 'shield') { R([[50, 8], [86, 22], [82, 58], [50, 92], [18, 58], [14, 22], [50, 8]]); R([[34, 50], [46, 62], [68, 36]]); }
    else if (kind === 'gym') { R([[22, 50], [78, 50]]); R(rectPts(10, 32, 10, 36)); R(rectPts(80, 32, 10, 36)); R(rectPts(20, 38, 7, 24)); R(rectPts(73, 38, 7, 24)); }
    else { // wip
      R([[24, 86], [76, 86]]); R([[32, 86], [46, 14], [54, 14], [68, 86]]);
      c.save(); c.beginPath(); c.moveTo(...at(37, 62)); c.lineTo(...at(63, 62)); c.lineTo(...at(60, 50)); c.lineTo(...at(40, 50)); c.closePath(); c.fill(); c.restore();
    }
  }
  window.drawSketch = (c, kind, w, h) => {
    seed = 7 + kind.length * 31;
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(17,17,17,.16)';
    for (let i = 0; i < w * h / 260; i++) c.fillRect(rnd() * w, rnd() * h, rnd() < .9 ? 1 : 2, 1);
    c.strokeStyle = c.fillStyle = '#111'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = Math.max(2, w / 55);
    const s = Math.min(w, h) * .8; icon(c, kind, (w - s) / 2, (h - s) / 2, s);
  };

  /* ── ficha de la pared: el texto va en el color "limpio" que el filtro de tinta deja nítido ── */
  function wrap(c, text, maxW, maxLines) {
    const words = text.split(' '), out = []; let line = '';
    for (const wd of words) {
      const t = line ? line + ' ' + wd : wd;
      if (c.measureText(t).width > maxW && line) { out.push(line); line = wd; if (out.length === maxLines) break; } else line = t;
    }
    if (out.length < maxLines && line) out.push(line);
    if (out.length === maxLines && words.join(' ').length > out.join(' ').length) out[maxLines - 1] = out[maxLines - 1].replace(/\s*\S*$/, '') + '…';
    return out;
  }
  const SANS = '"Helvetica Neue",Helvetica,Arimo,Arial,sans-serif';
  window.drawCard = (c, p, w, h, textColor = '#111') => {
    seed = 3 + p.title.length * 17;
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#111'; c.fillStyle = '#111'; c.lineCap = c.lineJoin = 'round';
    c.lineWidth = 9; rough(c, rectPts(14, 14, w - 28, h - 28), {j: 5});
    const pad = 54;
    if (p.more) {
      c.fillStyle = textColor; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 190px ${SANS}`; c.fillText(String(p.count), w / 2, h * .42);
      c.font = `700 56px ${SANS}`; c.fillText(T('"SEE ALL"', '"VER TODOS"'), w / 2, h * .74);
      c.font = `400 36px ${SANS}`; c.fillText(T('THE GITHUB REPOS →', 'LOS REPOS DE GITHUB →'), w / 2, h * .86);
      return;
    }
    c.lineWidth = 7; icon(c, p.sketch, w - pad - 190, pad + 6, 190);
    c.fillStyle = textColor; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.font = `700 34px ${SANS}`; c.fillText(`${p.n} — ${p.cat.toUpperCase()}`, pad, pad + 40);
    let size = 92; c.font = `700 ${size}px ${SANS}`;
    const maxTitle = w - pad * 2 - 210;
    while (c.measureText(`"${p.title}"`).width > maxTitle && size > 50) { size -= 4; c.font = `700 ${size}px ${SANS}`; }
    c.fillText(`"${p.title}"`, pad, pad + 70 + size);
    c.font = `400 40px ${SANS}`;
    wrap(c, p.text, w - pad * 2, 4).forEach((l, i) => c.fillText(l, pad, pad + 220 + i * 52));
    c.font = `700 32px ${SANS}`;
    c.fillText(p.stack.join(' / ').toUpperCase(), pad, h - pad - 4);
    c.textAlign = 'right'; c.fillText(T('CLICK →', 'CLIC →'), w - pad, h - pad - 4);
  };

  /* ── contenido de los paneles ── */
  const links = () => `<div class="links">${P.links.map(([n, u]) => `<a class="tag-btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">"${esc(n.toUpperCase())}" →</a>`).join('')}</div>`;
  const projectButtons = p => `<div class="links">
      <a class="big-btn small" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${T("\"VIEW ON GITHUB\" →", "\"VER EN GITHUB\" →")}</a>
      ${p.demo ? `<a class="tag-btn" href="${esc(p.demo)}" target="_blank" rel="noopener noreferrer">${T("\"TRY THE DEMO\" →", "\"PROBAR LA DEMO\" →")}</a>` : ''}</div>`;
  const projectRow = (p, i) => `<button class="row" data-panel="project:${i}">
      <canvas width="120" height="120" data-sketch="${esc(p.sketch)}" aria-hidden="true"></canvas>
      <span class="row-txt"><b>"${esc(p.title)}"</b><small>${esc(p.text)}</small><i>${esc(p.stack.join(' / '))}</i></span>
      <span class="row-go">→</span></button>`;
  const pIdx = name => P.projects.findIndex(p => p.name === name);
  const next = (items) => `<div class="next"><span class="next-t">${T("\"NEXT\"", "\"SIGUIENTE\"")}</span>${items.map(([label, panel, main]) => `<button class="${main ? 'big-btn small' : 'tag-btn'}" data-panel="${panel}">${label}</button>`).join('')}</div>`;
  const cats = () => [...new Set(P.projects.map(p => p.cat))];

  const views = {
    about: () => `<div class="p-eyebrow"><span class="ziptie">02</span>${T("\"ABOUT ME\"", "\"SOBRE MÍ\"")}</div>
      <h2 class="p-title">${T("Hi, I'm", "Hola, soy")}<br>Joshua <span class="alias">(iTraed)</span></h2><span class="p-hand">${T("the garage guy :)", "el del garaje :)")}</span>
      <p class="p-lead">${esc(P.about.lead)}</p>${P.about.body.map(t => `<p>${esc(t)}</p>`).join('')}
      <div class="facts">${P.about.facts.map(([n, t]) => `<div><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>
      <div class="p-sub">${T("\"TOOLBOX\"", "\"CAJA DE HERRAMIENTAS\"")}</div>
      ${P.about.stack.map(([g, items]) => `<div class="stack-g"><small>${esc(g.toUpperCase())}</small><div class="chips">${items.map(t => `<span>${esc(t)}</span>`).join('')}</div></div>`).join('')}
      <div class="p-sub">${T("\"CONTACT\"", "\"CONTACTO\"")}</div>
      <p><a class="mail" href="mailto:${esc(P.email)}">${esc(P.email)}</a></p>
      ${links()}
      ${next([[T('"SEE MY PROJECTS" →', '"VER MIS PROYECTOS" →'), 'go:gallery', true], [T('"MY CERTIFICATE" ★︎', '"MI CERTIFICADO" ★︎'), 'go:quad']])}`,
    projects: () => `<div class="p-eyebrow"><span class="ziptie">01</span>${T("\"PROJECTS\"", "\"PROYECTOS\"")}</div>
      <h2 class="p-title">${P.projects.length} repos.</h2><span class="p-hand">${T("everything on my GitHub", "todo lo que hay en mi GitHub")}</span>
      <div class="filters" role="group" aria-label="Filter">${[T('All', 'Todos'), ...cats()].map((c, i) => `<button class="tag-btn${i ? '' : ' on'}" data-filter="${esc(c)}">"${esc(c.toUpperCase())}"</button>`).join('')}</div>
      ${cats().map(cat => `<section class="cat" data-cat="${esc(cat)}"><div class="p-sub">"${esc(cat.toUpperCase())}"</div>
        ${P.projects.map((p, i) => p.cat === cat ? projectRow(p, i) : '').join('')}</section>`).join('')}
      <div class="links"><a class="tag-btn" href="${esc(P.github)}" target="_blank" rel="noopener noreferrer">${T("\"GITHUB PROFILE\" →", "\"PERFIL DE GITHUB\" →")}</a></div>
      ${next([[T('"LET\'S TALK?" →', '"¿HABLAMOS?" →'), 'contact', true], [T('"MY AWARDS" ★︎', '"MIS LOGROS" ★︎'), 'go:quad']])}`,
    logros: () => `<div class="p-eyebrow"><span class="ziptie">04</span>${T("\"AWARDS\"", "\"LOGROS\"")}</div>
      <h2 class="p-title">${T("Trophy shelf.", "Estante de trofeos.")}</h2><span class="p-hand">${T("certificates & awards", "certificados y logros")}</span>
      ${P.achievements.length ? P.achievements.map((a, i) => `<article class="trophy" data-panel="logro:${i}">
          <span class="t-ico" aria-hidden="true">★︎</span>
          <div><span class="n">${esc(a.kind.toUpperCase())} — ${esc(a.org)} — ${esc(a.year)}</span><h3>"${esc(a.title)}"</h3><p>${esc(a.text)}</p>
          ${a.url ? `<a class="go" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${T("\"VIEW\" →", "\"VER\" →")}</a>` : ''}</div></article>`).join('')
        : T('<p>My certificates will go here.</p>', '<p>Aquí irán mis certificados.</p>')}
      <p class="small-note">${T("More certificates on the way.", "Más certificados en camino.")}</p>
      ${next([[T('"SEE THE PROJECTS" →', '"VER LOS PROYECTOS" →'), 'go:gallery', true], [T('"ABOUT ME"', '"SOBRE MÍ"'), 'go:desk']])}`,
    phone: () => `<div class="p-eyebrow"><span class="ziptie">SMS</span>${T("\"1 NEW MESSAGE\" — now", "\"1 MENSAJE NUEVO\" — ahora")}</div>
      <div class="msg"><b>${T("\"VISITOR\"", "\"VISITANTE\"")}</b><p>${T("Hey, I saw your garage. Can we talk about a project?", "Oye, vi tu garaje. ¿Hablamos de un proyecto?")}</p></div>
      <div class="msg me"><b>"JOSHUA"</b><p>${T("Sure! Write to me and let's see. I reply fast.", "¡Claro! Escríbeme y lo vemos. Respondo rápido.")}</p></div>
      <p style="margin-top:18px"><a class="mail" href="mailto:${esc(P.email)}">${esc(P.email)}</a></p>
      ${links()}
      ${next([[T('"SEE MY PROJECTS" →', '"VER MIS PROYECTOS" →'), 'go:gallery', true], [T('"ABOUT ME"', '"SOBRE MÍ"'), 'go:desk']])}`,
    contact: () => `<div class="p-eyebrow"><span class="ziptie">@</span>${T("\"CONTACT\"", "\"CONTACTO\"")}</div>
      <h2 class="p-title">${T("Let's talk.", "Hablemos.")}</h2><span class="p-hand">${T("the garage door is open", "la puerta del garaje está abierta")}</span>
      <p>${T("A project, an idea or a game of pool? Write to me.", "¿Un proyecto, una idea o una partida de billar? Escríbeme.")}</p>
      <p style="margin-top:18px"><a class="mail" href="mailto:${esc(P.email)}">${esc(P.email)}</a></p>
      ${links()}
      ${next([[T('"SEE MY PROJECTS" →', '"VER MIS PROYECTOS" →'), 'go:gallery', true], [T('"PLAY POOL"', '"JUGAR AL BILLAR"'), 'go:pool']])}`,
  };

  /* ── historial del panel: "← VOLVER" lleva a donde estabas (con el mismo filtro y scroll) ── */
  let current = null, stack = [];
  const kind = n => n?.split(':')[0];
  const snapshot = () => ({name: current, scroll: dialog.scrollTop, filter: body.querySelector('[data-filter].on')?.dataset.filter});
  const backLabel = n => n === 'projects' ? T('← "BACK TO THE LIST"', '← "VOLVER A LA LISTA"') : n === 'about' ? T('← "BACK TO ABOUT ME"', '← "VOLVER A SOBRE MÍ"') : T('← "BACK"', '← "VOLVER"');
  dialog.addEventListener('close', () => { current = null; stack = []; });

  window.openPortfolioPanel = (name, restore) => {
    // al cambiar de panel se guarda el anterior; pasar de un proyecto a otro (siguiente/anterior) no apila
    if (!restore && dialog.open && current && current !== name && !(kind(current) === kind(name) && name.includes(':'))) stack.push(snapshot());
    let html;
    if (name.startsWith('project:')) {
      const i = Number(name.split(':')[1]), p = P.projects[i];
      if (!p) return;
      html = `<div class="p-eyebrow"><span class="ziptie">${esc(p.n)}</span>"${esc(p.cat.toUpperCase())}" — ${esc(p.year)}</div>
        <div class="proj-head"><canvas width="240" height="240" data-sketch="${esc(p.sketch)}" aria-hidden="true"></canvas>
        <div><h2 class="p-title">"${esc(p.title)}"</h2><code class="repo">github.com/imTraed/${esc(p.name)}</code></div></div>
        <p class="p-lead">${esc(p.text)}</p>
        <div class="chips">${p.stack.map(s => `<span>${esc(s)}</span>`).join('')}</div>
        ${projectButtons(p)}
        ${(() => { const k = P.achievements.findIndex(a => a.project === p.name); return k < 0 ? '' : `<button class="cert-link" data-panel="go:quad"><span>★︎</span>${T('This project has a certificate', 'Este proyecto tiene certificado')}: "${esc(P.achievements[k].title)}". ${T('See it on the shelf', 'Ve a verlo al estante')} →</button>`; })()}
        ${next([[`${T('"NEXT', '"SIGUIENTE')}: ${esc(P.projects[(i + 1) % P.projects.length].title.toUpperCase())}" →`, 'project:' + ((i + 1) % P.projects.length), true],
                [T('← "PREVIOUS"', '← "ANTERIOR"'), 'project:' + ((i - 1 + P.projects.length) % P.projects.length)], [T('"ALL"', '"TODOS"'), 'projects']])}`;
    } else if (name.startsWith('logro:')) {
      const a = P.achievements[Number(name.split(':')[1])];
      if (!a) return;
      const pi = pIdx(a.project);
      html = `<div class="p-eyebrow"><span class="ziptie">★︎</span>"${esc(a.kind.toUpperCase())}" — ${esc(a.year)}</div>
        <h2 class="p-title">"${esc(a.title)}"</h2><span class="p-hand">${esc(a.org)}</span>
        ${a.image ? `<a class="cert" href="${esc(a.image)}" target="_blank" rel="noopener"><img src="${esc(a.image)}" alt="${T('Certificate', 'Certificado')}: ${esc(a.title)}" loading="lazy"></a>` : ''}
        <p class="p-lead">${esc(a.text)}</p>
        ${a.id ? `<p class="small-note">${T('Certificate ID', 'ID del certificado')}: ${esc(a.id)}</p>` : ''}
        <div class="links">${a.image ? `<a class="big-btn small" href="${esc(a.image)}" target="_blank" rel="noopener">${T("\"VIEW CERTIFICATE\" →", "\"VER CERTIFICADO\" →")}</a>` : ''}
        ${pi >= 0 ? `<button class="big-btn small" data-panel="project:${pi}">${T("\"VIEW PROJECT\" →", "\"VER PROYECTO\" →")}</button>` : ''}</div>
        ${next([[T('"MORE PROJECTS" →', '"MÁS PROYECTOS" →'), 'go:gallery', true], [T('"BACK TO THE SHELF"', '"VOLVER AL ESTANTE"'), 'go:quad']])}`;
    } else html = views[name]?.();
    if (!html) return;
    const zone = name === 'about' ? 'desk' : name.startsWith('project') ? 'gallery' : name.startsWith('logro') ? 'quad' : null;
    if (zone) window.portfolioGo?.(zone);
    const prev = stack[stack.length - 1];
    if (prev) html = `<button class="p-back" data-back>${backLabel(prev.name)}</button>` + html;
    current = name;
    body.innerHTML = html;
    body.querySelectorAll('canvas[data-sketch]').forEach(cv => window.drawSketch(cv.getContext('2d'), cv.dataset.sketch, cv.width, cv.height));
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    if (restore) {
      if (restore.filter) body.querySelector(`[data-filter="${CSS.escape(restore.filter)}"]`)?.click();
      dialog.scrollTop = restore.scroll || 0;
    }
  };

  document.addEventListener('click', e => {
    const f = e.target.closest('[data-filter]');
    if (f) {
      body.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('on', b === f));
      body.querySelectorAll('.cat').forEach(s => { s.hidden = f.dataset.filter !== T('All', 'Todos') && s.dataset.cat !== f.dataset.filter; });
      return;
    }
    if (e.target.closest('[data-back]')) { const s = stack.pop(); if (s) window.openPortfolioPanel(s.name, s); return; }
    const b = e.target.closest('[data-panel]');
    if (!b) return;
    if (b.dataset.panel.startsWith('go:')) { dialog.close(); window.portfolioGo?.(b.dataset.panel.slice(3)); }
    else window.openPortfolioPanel(b.dataset.panel);
  });
  document.querySelector('#close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });

  /* idioma: textos fijos del HTML con data-es, y el botón EN / ES */
  document.documentElement.lang = window.LANG;
  if (window.LANG === 'es') document.querySelectorAll('[data-es]').forEach(el => { el.textContent = el.dataset.es; });
  document.querySelectorAll('#lang [data-l]').forEach(s => s.classList.toggle('on', s.dataset.l === window.LANG));
  // aviso bajo EN / ES, en el otro idioma: sale al entrar, se desvanece a los 9 s y vuelve cada 35 s
  (() => {
    const n = document.querySelector('#lang-nudge'); if (!n) return;
    n.textContent = window.LANG === 'es' ? 'ENGLISH? TAP HERE ↑' : '¿ESPAÑOL? TOCA AQUÍ ↑';
    const show = () => { n.hidden = false; n.classList.remove('bye'); n.style.animation = 'none'; n.offsetWidth; n.style.animation = ''; setTimeout(() => n.classList.add('bye'), 9000); };
    setTimeout(() => { show(); setInterval(show, 35000); }, 1800);
  })();
  document.querySelector('#lang').onclick = () => {
    try { localStorage.setItem('lang', window.LANG === 'es' ? 'en' : 'es'); } catch {}
    location.reload();
  };

  window.portfolioFailure = () => {
    document.body.classList.add('failed');
    document.querySelector('#loading').classList.add('done');
    document.querySelector('#fallback').hidden = false;
  };
  window.addEventListener('error', e => { if (e.filename?.endsWith('/script.js')) window.portfolioFailure(); });
  setTimeout(() => { if (!window.portfolioReady) window.portfolioFailure(); }, 30000);
})();
