// Utilidades compartidas por index.html y biblioteca.html
const TEMAS = { aventura: 'Aventuras', amistad: 'Amistad', naturaleza: 'Naturaleza', dormir: 'Buenas noches', misterio: 'Misterio', fantasia: 'Fantasía', espacio: 'Espacio', emociones: 'Emociones', humor: 'Humor', aprender: 'Aprender y crear' };
const EDADES = { 3: '3-5 años', 5: '5-7 años', 7: '7-9 años' };
const el = (tag, props = {}, ...hijos) => {
  const e = document.createElement(tag);
  for (const k in props) k.startsWith('on') ? e.addEventListener(k.slice(2), props[k]) : k in e && k !== 'list' ? e[k] = props[k] : e.setAttribute(k, props[k]);
  e.append(...hijos.filter(x => x || x === 0));
  return e;
};
const guarda = { lee(k, d) { try { return JSON.parse(localStorage.getItem('dogbook_business_' + k)) ?? d; } catch { return d; } }, pon(k, v) { try { localStorage.setItem('dogbook_business_' + k, JSON.stringify(v)); return true; } catch { return false; } } };

// Las portadas se dibujan cuando están a punto de verse
const mirador = new IntersectionObserver(v => v.forEach(x => {
  if (!x.isIntersecting) return;
  mirador.unobserve(x.target);
  x.target.prepend(ilustra(LIBROS[x.target.dataset.n], { ancho: 600, alto: 800 }));
}), { rootMargin: '500px' });
function tapa(n, alPulsar) {
  const b = LIBROS[n], t = b.titulo;
  const caja = el(alPulsar ? 'button' : 'a', alPulsar ? { type: 'button', onclick: alPulsar } : { href: 'biblioteca.html#cuento-' + (n + 1) });
  caja.className = 'tapa'; caja.dataset.n = n;
  caja.append(el('span', { className: 'rotulo' + (t.length > 24 ? ' largo' : '') }, t), el('span', { className: 'sello' }, EDADES[b.edad]));
  mirador.observe(caja);
  return caja;
}

// Vídeos de fondo: solo se cargan y se mueven mientras se ven
(() => {
  const videos = [...document.querySelectorAll('video[data-fondo]')], boton = document.getElementById('pausa');
  if (!videos.length) return;
  let quietos = guarda.lee('quietos', matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData);
  const visibles = new Set();
  const pon = () => {
    for (const v of videos) if (!quietos && visibles.has(v) && !document.hidden) v.play().catch(() => {}); else v.pause();
    if (boton) boton.textContent = quietos ? 'Mover los fondos' : 'Parar los fondos';
  };
  const ojo = new IntersectionObserver(l => { l.forEach(x => visibles[x.isIntersecting ? 'add' : 'delete'](x.target)); pon(); });
  videos.forEach(v => ojo.observe(v));
  document.addEventListener('visibilitychange', pon);
  boton?.addEventListener('click', () => { quietos = !quietos; guarda.pon('quietos', quietos); pon(); });
  window.pararFondos = si => { if (si) videos.forEach(v => v.pause()); else pon(); };
  pon();
})();

// Menú del móvil
(() => {
  const b = document.getElementById('menu'), n = document.getElementById('nav');
  if (!b) return;
  const pon = v => { n.classList.toggle('abierto', v); b.setAttribute('aria-expanded', v); };
  b.addEventListener('click', () => pon(!n.classList.contains('abierto')));
  n.addEventListener('click', () => pon(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') pon(false); });
})();
