// Biblioteca: filtros, libros propios y lector con voz y música
(() => {
  const $ = id => document.getElementById(id);
  const norm = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const AUTOR = 'DogBook', FORMATO = 'Cuento con voz', TANDA = 24;
  const cuentos = LIBROS.map((b, n) => ({ n, titulo: b.titulo, autor: AUTOR, formato: FORMATO, edad: b.edad, cat: b.cat, busca: norm([b.titulo, TEMAS[b.cat], b.lugar, b.cosa, ...b.paginas].join(' ')) }));
  let mios = [], favoritos = new Set(guarda.lee('favoritos', [])), tema = '', cuantos = TANDA;

  /* ---------- libros propios ---------- */
  const limpia = x => {
    if (!x || typeof x !== 'object') return null;
    const t = (a, b, m = 200) => String(x[a] ?? x[b] ?? '').trim().slice(0, m);
    const o = { titulo: t('titulo', 'title'), autor: t('autor', 'author'), categoria: t('categoria', 'category'), formato: t('formato', 'format'), portada: t('portada', 'cover', 2000), descripcion: t('descripcion', 'description', 600) };
    if (!/^(https?:\/\/|data:image\/(png|jpeg|webp);base64,|[\w.-][^:]*$)/i.test(o.portada)) o.portada = '';
    return o.titulo ? o : null;
  };
  const ponMios = lista => {
    mios = (Array.isArray(lista) ? lista : []).map(limpia).filter(Boolean).map(b => ({ ...b, propio: true, cat: 'mios', busca: norm([b.titulo, b.autor, b.categoria, b.descripcion].join(' ')) }));
    $('borrar').hidden = !mios.length;
    for (const [id, k, todos] of [['autor', 'autor', 'Todos los autores'], ['formato', 'formato', 'Todos los formatos']]) {
      const v = [...new Set([...cuentos, ...mios].map(b => b[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
      $(id).replaceChildren(new Option(todos, ''), ...v.map(x => new Option(x, x)));
      $(id).parentElement.hidden = v.length < 2;
    }
    if (tema === 'mios' && !mios.length) tema = '';
    botones();
  };
  $('archivo').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      if (f.size > 15e6) throw Error('el archivo supera los 15 MB');
      const d = JSON.parse(await f.text());
      if (!Array.isArray(d)) throw Error('el archivo debe contener una lista de libros');
      if (d.length > 20000) throw Error('la lista supera los 20.000 libros');
      ponMios(d);
      const ok = guarda.pon('catalogo', mios.map(({ busca, propio, cat, ...b }) => b));
      $('mensaje').textContent = `Se han añadido ${mios.length} libros.` + (ok ? '' : ' Ocupan demasiado para guardarlos: se perderán al cerrar la página.');
      tema = mios.length ? 'mios' : ''; cuantos = TANDA; botones(); pinta();
    } catch (x) { $('mensaje').textContent = 'No se ha podido añadir: ' + (x instanceof SyntaxError ? 'el archivo no es un JSON válido' : x.message) + '.'; }
    e.target.value = '';
  });
  $('borrar').addEventListener('click', () => { guarda.pon('catalogo', []); ponMios([]); $('mensaje').textContent = 'Tus libros se han quitado de este navegador.'; pinta(); });

  /* ---------- filtros ---------- */
  function botones() {
    const cuenta = c => c === 'fav' ? favoritos.size : c === 'mios' ? mios.length : c ? cuentos.filter(b => b.cat === c).length : cuentos.length + mios.length;
    const lista = [['', 'Todos'], ...Object.entries(TEMAS), ['fav', 'Favoritos'], ...(mios.length ? [['mios', 'Mis libros']] : [])];
    $('temas').replaceChildren(...lista.map(([c, t]) => { const b = el('button', { type: 'button', className: 'tema', onclick: () => { tema = c; cuantos = TANDA; botones(); pinta(); $('temas').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); } }, `${t} (${cuenta(c)})`); b.setAttribute('aria-pressed', tema === c); return b; }));
  }
  const filtra = () => {
    const q = norm($('buscar').value).split(/\s+/).filter(Boolean), e = $('edad').value, a = $('autor').value, f = $('formato').value;
    return [...cuentos, ...mios].filter(b => (!tema || (tema === 'fav' ? favoritos.has(b.n) : b.cat === tema)) && q.every(x => b.busca.includes(x)) && (!e || String(b.edad) === e) && (!a || b.autor === a) && (!f || b.formato === f));
  };
  const ficha = b => {
    if (b.propio) {
      const c = el('div', { className: 'tapa', style: 'cursor:default' });
      if (b.portada) c.append(el('img', { src: b.portada, alt: '', loading: 'lazy', onerror: e => { e.target.remove(); c.append(rotulo()); } })); else c.append(rotulo());
      function rotulo() { return el('span', { className: 'rotulo' }, b.titulo); }
      return el('article', { className: 'libro' }, c, el('div', { className: 'dato' }, [b.titulo, b.autor].filter(Boolean).join(', ')));
    }
    const h = el('button', { type: 'button', className: 'corazon', onclick: () => { favoritos.has(b.n) ? favoritos.delete(b.n) : favoritos.add(b.n); guarda.pon('favoritos', [...favoritos]); marca(); botones(); } });
    const marca = () => { const si = favoritos.has(b.n); h.textContent = si ? '♥' : '♡'; h.setAttribute('aria-pressed', si); h.setAttribute('aria-label', 'Favorito: ' + b.titulo); };
    marca();
    return el('article', { className: 'libro' }, tapa(b.n, () => abre(b.n)), el('div', { className: 'dato' }, el('span', {}, TEMAS[b.cat]), h));
  };
  function pinta() {
    const v = filtra();
    $('cuenta').textContent = v.length === 1 ? '1 libro' : `${v.length} libros`;
    $('estante').replaceChildren(...v.slice(0, cuantos).map(ficha));
    if (!v.length) $('estante').append(el('p', { style: 'grid-column:1/-1' }, tema === 'fav' && !favoritos.size ? 'Aún no tienes favoritos. Pulsa el corazón de un cuento para guardarlo aquí.' : 'No hay libros con estos filtros. Prueba con otra palabra o quita los filtros.'));
    $('mas').parentElement.hidden = v.length <= cuantos;
  }
  for (const id of ['buscar', 'edad', 'autor', 'formato']) $(id).addEventListener('input', () => { cuantos = TANDA; pinta(); });
  $('limpiar').addEventListener('click', () => { for (const id of ['buscar', 'edad', 'autor', 'formato']) $(id).value = ''; tema = ''; cuantos = TANDA; botones(); pinta(); });
  $('mas').addEventListener('click', () => { const v = filtra(), d = cuantos; cuantos += TANDA; const n = v.slice(d, cuantos).map(ficha); $('estante').append(...n); n[0]?.querySelector('button')?.focus({ preventScroll: true }); $('mas').parentElement.hidden = v.length <= cuantos; });
  const alAzar = () => abre(Math.floor(Math.random() * LIBROS.length));
  $('azar').addEventListener('click', alAzar);

  /* ---------- lector ---------- */
  const MUSICA = { aventura: 'aventura', amistad: 'tierna', naturaleza: 'tierna', dormir: 'nana', misterio: 'misterio', fantasia: 'magia', espacio: 'espacio', emociones: 'tierna', humor: 'alegre', aprender: 'alegre' };
  const lector = $('lector'), voz = new Audio(), mus = new Audio(); voz.preload = 'auto'; mus.loop = true;
  let n = 0, pag = 0, conMusica = guarda.lee('musica', true), palabras = [], reloj = 0, avisoT = 0;
  const FIN = 5; // 0 portada, 1-4 páginas, 5 final
  const tiempos = () => (window.VOCES || {})[n + 1];
  const aviso = t => { $('aviso').textContent = t; $('aviso').hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => $('aviso').hidden = true, 5000); };

  // La música baja mientras suena la voz y sube cuando calla
  let volumen = 0;
  const mezcla = () => { const m = conMusica && lector.open ? (voz.paused ? .9 : .5) : 0; volumen += Math.sign(m - volumen) * Math.min(Math.abs(m - volumen), .035); mus.volume = Math.max(0, Math.min(1, volumen)); if (!m && volumen < .01) mus.pause(); };
  const suena = () => { $('musica').setAttribute('aria-pressed', conMusica); if (conMusica) mus.play().catch(() => {}); };
  $('musica').addEventListener('click', () => { conMusica = mus.paused ? true : !conMusica; guarda.pon('musica', conMusica); suena(); });

  function pagina(nueva, { salta = true, sentido = Math.sign(nueva - pag) } = {}) {
    pag = nueva;
    const b = LIBROS[n], T = tiempos(), pl = $('pliego'), hoja = el('div', { className: 'hoja' });
    palabras = [];
    if (pag === 0) hoja.append(el('span', { className: 'ceja' }, TEMAS[b.cat]), el('h2', {}, b.titulo), el('p', { className: 'sub' }, `Para ${EDADES[b.edad]}. ${T ? `Dura ${Math.round(T[1])} segundos.` : ''}`), el('div', { className: 'acciones' }, el('button', { type: 'button', className: 'boton', onclick: toca }, 'Escuchar el cuento'), el('button', { type: 'button', className: 'boton sec', onclick: () => pagina(1) }, 'Leerlo yo')));
    else if (pag === FIN) hoja.append(el('h2', {}, 'Fin'), el('p', { className: 'sub' }, '¿Otro más antes de cerrar el libro?'), el('div', { className: 'acciones' }, el('button', { type: 'button', className: 'boton', onclick: () => abre(siguiente(), !0) }, 'Siguiente cuento'), el('button', { type: 'button', className: 'boton sec', onclick: () => { voz.currentTime = 0; pagina(0); toca(); } }, 'Otra vez')));
    else {
      const p = el('p'); let peso = 0;
      b.paginas[pag - 1].split(' ').forEach((w, i) => { const s = el('span', { className: 'pal' }, w); palabras.push([s, peso]); peso += w.length + 1.5 + (/[.!?…]["»]?$/.test(w) ? 7 : /[,:;]$/.test(w) ? 3.5 : 0); p.append(i ? ' ' : '', s); });
      palabras.forEach(x => x[1] /= peso);
      hoja.append(p, el('div', { className: 'folio' }, `${pag} de 4`));
    }
    const d = Math.min(pag, 4);
    pl.replaceChildren(el('div', { className: 'dibujo' }, ilustra(b, { ancho: 900, alto: 760, pagina: d })), hoja);
    $('ambiente').replaceChildren(ilustra(b, { ancho: 900, alto: 760, pagina: d }));
    pl.classList.remove('gira', 'vuelve');
    if (sentido) { void pl.offsetWidth; pl.classList.add(sentido > 0 ? 'gira' : 'vuelve'); }
    $('antes').disabled = pag === 0; $('luego').disabled = pag === FIN;
    if (salta && T) { if (pag === FIN) voz.pause(); else voz.currentTime = pag ? T[0][pag - 1] : 0; }
  }
  const siguiente = () => { const v = filtra().filter(b => !b.propio), i = v.findIndex(b => b.n === n); return v.length > 1 ? v[(i + 1) % v.length].n : (n + 1) % LIBROS.length; };
  function toca() {
    if (!voz.paused) return voz.pause();
    if (pag === FIN) { voz.currentTime = 0; pagina(0); }
    voz.play().catch(e => { if (e.name !== 'AbortError') aviso('No se ha podido cargar la voz. Comprueba la conexión e inténtalo de nuevo.'); });
    suena();
  }
  const estado = () => $('voz').textContent = voz.paused ? 'Escuchar' : 'Pausa';
  voz.addEventListener('play', estado); voz.addEventListener('pause', estado);
  voz.addEventListener('ended', () => { if (lector.open) pagina(FIN, { salta: false }); });
  function sigue() {
    const T = tiempos(), t = voz.currentTime;
    mezcla();
    if (!T || voz.paused || voz.seeking) return;
    let p = 0; T[0].forEach((x, i) => { if (t >= x - .15) p = i + 1; });
    if (p !== pag && pag !== FIN) pagina(p, { salta: false });
    if (p) { const a = T[0][p - 1], z = (T[0][p] ?? T[1]) - .85, k = (t - a) / (z - a); let va = -1; palabras.forEach((x, i) => { if (k >= x[1]) va = i; }); palabras.forEach((x, i) => x[0].classList.toggle('va', i === va && k < 1)); }
  }
  function abre(i, seguido) {
    n = i; voz.pause(); voz.src = `voz/${String(n + 1).padStart(3, '0')}.mp3`;
    const m = `musica/${MUSICA[LIBROS[n].cat]}.mp3`; if (mus.getAttribute('src') !== m) { mus.src = m; volumen = 0; }
    $('nombre').textContent = LIBROS[n].titulo;
    if (!lector.open) { lector.showModal(); document.documentElement.style.overflow = 'hidden'; window.pararFondos?.(true); }
    clearInterval(reloj); reloj = setInterval(sigue, 60);
    history.replaceState(null, '', '#cuento-' + (n + 1));
    pagina(0, { salta: false, sentido: 1 }); estado(); suena();
    if (seguido) toca();
  }
  lector.addEventListener('close', () => { voz.pause(); mus.pause(); clearInterval(reloj); document.documentElement.style.overflow = ''; $('pliego').replaceChildren(); $('ambiente').replaceChildren(); history.replaceState(null, '', location.pathname + location.search); window.pararFondos?.(false); });
  $('cerrar').addEventListener('click', () => lector.close());
  $('voz').addEventListener('click', toca);
  $('antes').addEventListener('click', () => pag > 0 && pagina(pag - 1)); $('luego').addEventListener('click', () => pag < FIN && pagina(pag + 1));
  lector.addEventListener('keydown', e => { if (e.key === 'ArrowRight') $('luego').click(); else if (e.key === 'ArrowLeft') $('antes').click(); });
  // Si se llega por un enlace, el navegador no deja sonar la música hasta el primer toque
  lector.addEventListener('pointerdown', e => { if (conMusica && mus.paused && !e.target.closest('#musica')) suena(); });
  let x0 = null;
  $('pliego').addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
  $('pliego').addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 60) $(d < 0 ? 'luego' : 'antes').click(); });

  /* ---------- arranque ---------- */
  Object.entries(EDADES).forEach(([v, t]) => $('edad').add(new Option(t, v)));
  ponMios(guarda.lee('catalogo', []));
  const direccion = () => {
    const h = location.hash.slice(1), c = /^cuento-(\d+)$/.exec(h), t = /^tema-(\w+)$/.exec(h);
    if (c && LIBROS[c[1] - 1]) abre(c[1] - 1); else if (h === 'sorpresa') alAzar(); else if (t && TEMAS[t[1]]) { tema = t[1]; botones(); pinta(); $('libros').scrollIntoView(); }
  };
  pinta(); direccion(); addEventListener('hashchange', direccion);
})();
