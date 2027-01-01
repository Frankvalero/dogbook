// Ilustraciones de los cuentos: dibuja en SVG la escena, el perro y el objeto de cada libro.
// Uso: ilustra(libro, { ancho, alto, pagina })  ->  elemento <svg>. No usa red ni imágenes.
const ilustra = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  let serie = 0;
  const s = (tag, at = {}, ...hijos) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) if (at[k] !== undefined) e.setAttribute(k, at[k]);
    e.append(...hijos.flat(9).filter(Boolean));
    return e;
  };
  const g = (x, y, k, ...h) => s('g', { transform: `translate(${x} ${y}) scale(${Array.isArray(k) ? k.join(' ') : k})` }, h);
  const P = (d, fill, o = {}) => s('path', { d, fill: fill || 'none', ...o });
  const L = (d, stroke, w = 3, o = {}) => s('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
  const C = (cx, cy, r, fill, o = {}) => s('circle', { cx, cy, r, fill, ...o });
  const E = (cx, cy, rx, ry, fill, o = {}) => s('ellipse', { cx, cy, rx, ry, fill, ...o });
  const R = (x, y, width, height, fill, rx = 0, o = {}) => s('rect', { x, y, width, height, fill, rx, ...o });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mez = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const azar = n => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const HORAS = {
    d: { cielo: ['#2f8fd6', '#8fd3f2', '#fff1cf'], luz: '#fff2b8', tinte: '#ffffff', t: 0, tp: 0, lomas: ['#9ccbd0', '#63ad9a', '#3f8f6c'] },
    m: { cielo: ['#6ea3e0', '#f5bccb', '#ffe7ae'], luz: '#ffe3a1', tinte: '#f3a3a6', t: .16, tp: .07, lomas: ['#b9a9d6', '#8a96bd', '#5f8f93'] },
    a: { cielo: ['#2c2162', '#cf4f7c', '#ffbf66'], luz: '#ffca73', tinte: '#6b2358', t: .36, tp: .14, lomas: ['#a1548a', '#6c3a78', '#462a62'] },
    n: { cielo: ['#050922', '#16245f', '#4f4a9e'], luz: '#cfe0ff', tinte: '#0b1747', t: .58, tp: .2, lomas: ['#31418a', '#1f2e69', '#14204e'] },
    l: { cielo: ['#33475f', '#70899e', '#bfd0d4'], luz: '#e6f1f2', tinte: '#34506a', t: .36, tp: .14, lomas: ['#748d9b', '#54707d', '#3c5863'] }
  };
  const SUELO = { bosque: '#3f8f52', jardin: '#67b85a', montaña: '#6a9a63', granja: '#9bb955', castillo: '#6ba565', ciudad: '#8b8798', playa: '#f2d193', desierto: '#eebb72', nieve: '#f4f8ff', mar: '#2a8fb5', espacio: '#b9b3cf', submarino: '#d9c48d' };
  const DENTRO = { cuarto: ['#6f7fc4', '#c98d5e'], cocina: ['#e5b06a', '#b56f49'], biblioteca: ['#5d3a2c', '#7d4a2c'], escuela: ['#7fb9a4', '#c79a62'], teatro: ['#7a1f35', '#a5623a'] };

  // Razas: c pelo, k zonas claras, m máscara u orejas, o tipo de oreja, w/h cuerpo, f pelo largo, p manchas
  const RAZAS = {
    dorado: { c: '#e9a950', k: '#fbdda3', m: '#c77f2f', o: 'caida', f: 1, cola: 'pluma' },
    husky: { c: '#70788c', k: '#ffffff', m: '#4b5266', o: 'punta', f: 1, mascara: 1, ojo: '#58b7ee', cola: 'rosca' },
    pastor: { c: '#b97a3e', k: '#e2b273', m: '#3a2a25', o: 'punta', grande: 1, silla: '#3a2a25', cola: 'pluma', morro: '#3a2a25' },
    dalmata: { c: '#fbfaf6', k: '#ffffff', m: '#2d2b33', o: 'caida', p: '#2d2b33', cola: 'fina' },
    beagle: { c: '#c87f3f', k: '#fffaf0', m: '#8d4f24', o: 'larga', lista: 1, silla: '#3b2b27', cola: 'fina' },
    salchicha: { c: '#8f4a27', k: '#cf8a50', m: '#6e351a', o: 'larga', w: .84, h: .82, cola: 'fina', hocico: 1.12 },
    caniche: { c: '#f1e3d3', k: '#fff8ee', m: '#dcc3a8', o: 'rizo', rizos: 1, cola: 'pompon' },
    corgi: { c: '#e79345', k: '#fffaf0', m: '#cd7429', o: 'punta', h: .78, w: 1.06, lista: 1, cola: 'corta' },
    border: { c: '#2f3140', k: '#ffffff', m: '#20212d', o: 'doblada', f: 1, lista: 1, cola: 'pluma' },
    bulldog: { c: '#d9b48d', k: '#fff7ea', m: '#b98a60', o: 'rosa', w: 1.16, h: .86, papada: 1, parche: 1, cola: 'corta' },
    chihuahua: { c: '#dba56c', k: '#fbe6c6', m: '#b87c48', o: 'grande', w: .76, h: .76, cola: 'fina', hocico: .84 },
    labrador: { c: '#3a3743', k: '#56515f', m: '#28252f', o: 'caida', cola: 'fina' },
    galgo: { c: '#a9a6b4', k: '#e9e7ee', m: '#85818f', o: 'rosa', w: .8, h: 1.1, cabeza: .88, cola: 'fina', hocico: 1.1 },
    mestizo: { c: '#c49a74', k: '#f8ead6', m: '#6a4630', o: 'mixta', f: 1, parche: 1, cola: 'pluma' },
    samoyedo: { c: '#fdfcfa', k: '#ffffff', m: '#e7e0e6', o: 'punta', f: 1, w: 1.08, cola: 'rosca' },
    shiba: { c: '#df8a3e', k: '#fff3e0', m: '#c16d27', o: 'punta', mascara: 1, cola: 'rosca' }
  };
  const TELAS = ['#d8434e', '#2f9c95', '#f0a92e', '#7a5bd0', '#3f7fd8', '#e2679a'];

  // Contorno de pelo: una elipse con mechones
  const mechones = (cx, cy, rx, ry, n, a, r) => {
    let d = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n * Math.PI * 2, q = (i - .5) / n * Math.PI * 2, k = 1 + a * (i === n ? 1 : .7 + r() * .6);
      const x = cx + Math.cos(t) * rx, y = cy + Math.sin(t) * ry;
      d += i ? `Q${(cx + Math.cos(q) * rx * k).toFixed(1)} ${(cy + Math.sin(q) * ry * k).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d + 'Z';
  };
  const loma = (W, y, a, n, r, H) => {
    const q = []; for (let i = 0; i <= n; i++) q.push([W * i / n, y - a * (.25 + r() * .75) * (i % 2 ? 1 : .35)]);
    let d = `M0 ${H}L${q[0]}`;
    for (let i = 1; i <= n; i++) { const m = (q[i - 1][0] + q[i][0]) / 2; d += `C${m} ${q[i - 1][1]} ${m} ${q[i][1]} ${q[i]}`; }
    return d + `L${W} ${H}Z`;
  };
  const pico = (W, y, a, n, r, H) => { let d = `M0 ${H}L0 ${y}`; for (let i = 0; i < n; i++) d += `L${W * (i + .5) / n} ${y - a * (.5 + r() * .5)}L${W * (i + 1) / n} ${y - a * r() * .2}`; return d + `L${W} ${H}Z`; };
  const estrellaD = (r, k = .45, n = 5) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * k : r; d += (i ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1); } return d + 'Z'; };

  return function (b, { ancho: W = 600, alto: H = 800, pagina = 0 } = {}) {
    const id = 'il' + (++serie) + '-';
    let sem = 0; for (const c of b.titulo) sem = (sem * 31 + c.charCodeAt(0)) | 0;
    const r = azar(sem + pagina * 977), fijo = azar(sem); // «fijo» no cambia de una página a otra
    const tela = TELAS[Math.floor(fijo() * TELAS.length)], zurdo = (fijo() > .5) !== (pagina % 2 === 1);
    const hora = HORAS[b.hora] || HORAS.d, noche = b.hora === 'n', espacio = b.lugar === 'espacio', agua = b.lugar === 'submarino';
    const T = c => mez(c, hora.tinte, hora.t), D = c => mez(c, hora.tinte, hora.tp);
    const defs = s('defs'); let ng = 0;
    const grad = (tipo, paradas, at = {}) => {
      const i = id + ng++;
      defs.append(s(tipo + 'Gradient', { id: i, ...at }, paradas.map(([o, c, a]) => s('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }))));
      return `url(#${i})`;
    };
    const V = (...c) => grad('linear', c.map((x, i) => [i / (c.length - 1), x]), { x1: 0, y1: 0, x2: 0, y2: 1 });
    const halo = (x, y, q, c, a = .8) => C(x, y, q, grad('radial', [[0, c, a], [.35, c, a * .35], [1, c, 0]]));
    const bola = (c, k = .28) => grad('radial', [[0, mez(c, '#ffffff', k)], [.55, c], [1, mez(c, '#1a1030', .3)]], { cx: .38, cy: .3, r: .8 });
    const ORO = grad('linear', [[0, '#fff0b8'], [.5, '#f2b63c'], [1, '#b8741a']], { x1: 0, y1: 0, x2: 1, y2: 1 });
    const hor = H * .64, capas = [];
    const add = (...x) => capas.push(...x);

    /* ---------- cielo ---------- */
    const estrellas = (n, h) => { const o = []; for (let i = 0; i < n; i++) { const q = .6 + r() * 1.9; o.push(C((r() * W).toFixed(1), (r() * h).toFixed(1), q.toFixed(1), '#fff', { opacity: (.35 + r() * .65).toFixed(2) })); } for (let i = 0; i < 4; i++) o.push(g(r() * W, r() * h * .8, .5 + r() * .5, P(estrellaD(13, .16, 4), '#fff8dc'))); return o; };
    const nube = (x, y, k, c, a) => g(x, y, k, s('g', { opacity: a }, P('M-95 18C-118 18-118-14-90-15C-86-44-46-52-30-30C-12-62 42-54 44-20C74-34 104 18 74 18Z', c), P('M-84 12C-60 4 30 6 82 10C80 18 74 18 74 18L-95 18C-92 18-88 16-84 12Z', hora.cielo[1], { opacity: .45 })));
    const cielo = (w, h) => {
      const o = [R(0, 0, w, h, V(...hora.cielo))];
      if (noche) o.push(estrellas(70, h * .75));
      const x = w * (zurdo ? .2 : .8), y = h * .24, q = W * .075;
      if (b.hora !== 'l') {
        o.push(halo(x, y, q * 5, hora.luz, .75), C(x, y, q, noche ? bola('#f3eed8', .5) : grad('radial', [[0, '#fffdf0'], [1, hora.luz]])));
        if (noche) o.push(C(x - q * .3, y - q * .2, q * .2, '#cfc6b0', { opacity: .5 }), C(x + q * .32, y + q * .25, q * .14, '#cfc6b0', { opacity: .5 }), C(x + q * .1, y - q * .5, q * .1, '#cfc6b0', { opacity: .45 }));
      }
      const nc = noche ? '#5a67b4' : b.hora === 'a' ? '#ffb29a' : '#ffffff';
      for (let i = 0; i < 4; i++) o.push(nube(r() * w, h * (.16 + .15 * i), W / 600 * (.6 + r() * .7), nc, noche ? .35 : .75));
      return o;
    };
    /* ---------- elementos ---------- */
    const pino = (x, y, k, c) => g(x, y, k, R(-5, -20, 10, 22, T('#6b4630')), [[0, 46], [-26, 38], [-50, 29], [-72, 19]].map(([dy, w], i) => [P(`M0 ${-62 + dy}Q${w * .5} ${-24 + dy} ${w} ${-14 + dy}Q0 ${-4 + dy} ${-w} ${-14 + dy}Q${-w * .5} ${-24 + dy} 0 ${-62 + dy}Z`, mez(c, '#ffffff', i * .05)), P(`M0 ${-62 + dy}Q${w * .5} ${-24 + dy} ${w} ${-14 + dy}Q${w * .4} ${-9 + dy} 6 ${-9 + dy}Z`, '#0a1230', { opacity: .16 }), b.lugar === 'nieve' ? P(`M0 ${-62 + dy}Q${w * .4} ${-34 + dy} ${w * .6} ${-26 + dy}Q0 ${-30 + dy} ${-w * .7} ${-24 + dy}Q${-w * .4} ${-36 + dy} 0 ${-62 + dy}Z`, T('#ffffff'), { opacity: .9 }) : 0]));
    const arbol = (x, y, k, c, flor) => g(x, y, k, P('M-11 2C-5-30-7-60-3-84L6-84C5-54 7-28 15 2Z', T('#7a5136')), L('M1-52L-20-78M2-60L22-84', T('#7a5136'), 5), P(mechones(0, -112, 56, 46, 13, .2, r), bola(c)), P(mechones(-16, -124, 26, 18, 9, .2, r), mez(c, hora.luz, .32), { opacity: .6 }), flor ? Array.from({ length: 11 }, () => C(-44 + r() * 88, -146 + r() * 66, 3.6, T(flor))) : 0);
    const hierba = (n, y0, y1, c) => Array.from({ length: n }, () => { const x = r() * W, y = y0 + r() * (y1 - y0), k = .6 + (y - y0) / (y1 - y0 + 1) * .9; return L(`M${x} ${y}q${-5 * k} ${-9 * k} ${-8 * k} ${-13 * k}M${x} ${y}q0 ${-10 * k} ${1 * k} ${-17 * k}M${x} ${y}q${5 * k} ${-8 * k} ${9 * k} ${-12 * k}`, c, 2.2 * k); });
    const florecita = (x, y, k, c) => g(x, y, k, L('M0 0Q3-12 0-24', T('#3e8048'), 2.5), [0, 72, 144, 216, 288].map(a => E(0, -31, 4.4, 7, T(c), { transform: `rotate(${a} 0 -24)` })), C(0, -24, 4, T('#ffd24a')));
    const flores = (n, y0, y1) => Array.from({ length: n }, () => florecita(r() * W, y0 + r() * (y1 - y0), .7 + r() * .8, ['#ff7f9f', '#ffffff', '#ffc94d', '#b08cff'][Math.floor(r() * 4)]));
    const casa = (x, y, k, c, t) => g(x, y, k, R(-36, -58, 72, 60, T(c)), R(8, -58, 28, 60, '#0a1230', 0, { opacity: .12 }), P('M-46-54L0-98L46-54Z', T(t)), R(20, -98, 11, 26, T('#8b5a44')), R(-8, -28, 18, 30, T('#70432d'), 8), [[-28, -44], [16, -44]].map(([a, d]) => [noche || b.hora === 'a' ? halo(a + 7, d + 7, 30, '#ffc95c', .7) : 0, R(a, d, 14, 15, noche || b.hora === 'a' ? '#ffd978' : T('#bfe6f5'), 3)]));
    const luciernagas = n => Array.from({ length: n }, () => { const x = r() * W, y = H * (.35 + r() * .55); return [halo(x, y, 15, '#ffe27a', .8), C(x, y, 2.2, '#fffbd6')]; });
    const marco = () => b.lugar === 'nieve' || b.lugar === 'playa' || b.lugar === 'desierto' ? 0 : [-1, 1].map(q => s('g', { transform: `translate(${q < 0 ? 0 : W} ${H})scale(${q * -1 * W / 600} ${W / 600})`, opacity: .92 }, [[-10, 0, -8], [26, 4, 12], [62, 8, 28], [-4, -40, 4]].map(([x, y, a]) => P('M0 10C-22-40-10-96 4-130C22-92 26-38 10 10Z', mez(T('#2f7d4b'), '#06122b', .5), { transform: `translate(${x} ${y})rotate(${a})` }))));

    /* ---------- exteriores ---------- */
    const suelo = T(SUELO[b.lugar] || '#67b85a');
    const terreno = (y = hor, c = suelo) => [P(loma(W, y + 8, 20, 5, r, H), V(mez(c, hora.luz, .25), c, mez(c, '#0b1236', .45)))];
    const fuera = {
      bosque() { add(cielo(W, H), P(loma(W, hor - 50, 90, 6, r, H), hora.lomas[0]), P(loma(W, hor - 10, 70, 5, r, H), hora.lomas[1])); for (let i = 0; i < 9; i++) add(pino(W * (i + r() * .6) / 8.5, hor + 6, W / 600 * (1 + r() * .7), mez(T('#3d8e62'), hora.lomas[1], .45))); add(R(0, hor - 90, W, 120, grad('linear', [[0, hora.luz, 0], [1, hora.luz, .32]], { x1: 0, y1: 0, x2: 0, y2: 1 })), terreno()); [[.06, 1.9], [.95, 2], [.2, 1.45], [.83, 1.4]].forEach(([x, k]) => add(arbol(W * x, hor + 34 * k, W / 600 * k, T('#3c9657')))); add(hierba(26, hor + 24, H, mez(suelo, '#0b1b2b', .35)), flores(7, hor + 40, H)); },
      jardin() { add(cielo(W, H), P(loma(W, hor - 30, 70, 6, r, H), hora.lomas[0]), P(loma(W, hor, 40, 5, r, H), hora.lomas[2]), casa(W * (zurdo ? .74 : .24), hor + 10, W / 600 * 1.45, '#fbe6c8', '#d5604e'), terreno()); for (let i = 0; i < 14; i++) { const x = W * i / 13; add(P(`M${x - 11} ${hor + 42}v-52l11-12l11 12v52z`, T('#fffaf0')), R(x - W / 26, hor + 4, W / 13, 7, T('#efe5d6'))); } add(arbol(W * (zurdo ? .1 : .91), hor + 54, W / 600 * 2.1, T('#5fb454'), '#ff9fb6'), hierba(22, hor + 40, H, mez(suelo, '#12301f', .3)), flores(15, hor + 50, H)); },
      montaña() { add(cielo(W, H)); const d = pico(W, hor - 30, H * .3, 4, r, H); add(P(d, V(mez(hora.lomas[0], '#ffffff', .45), hora.lomas[0], hora.lomas[1])), P(loma(W, hor - 20, 80, 5, r, H), hora.lomas[1]), P(loma(W, hor + 6, 50, 6, r, H), hora.lomas[2])); for (let i = 0; i < 7; i++) add(pino(W * (r() < .5 ? r() * .28 : .72 + r() * .28), hor + 20 + r() * 14, W / 600 * (.9 + r() * .7), T('#2f7d5e'))); add(terreno(hor + 20), [[.14, 1], [.86, 1.3], [.93, .7]].map(([x, k]) => g(W * x, H * .8, k * W / 600, P('M-46 8C-50-22-22-44 4-38C34-38 48-14 46 8Z', bola(T('#9a97a8'))))), hierba(16, hor + 40, H, mez(suelo, '#0b1b2b', .35)), flores(5, hor + 50, H)); },
      granja() { add(cielo(W, H), P(loma(W, hor - 20, 60, 5, r, H), hora.lomas[1]), P(loma(W, hor, 30, 4, r, H), mez(hora.lomas[2], '#d6c25a', .35)), g(W * (zurdo ? .76 : .24), hor + 16, W / 600 * 1.7, R(-46, -62, 92, 64, T('#c8403c')), P('M-54-60L-36-92L0-108L36-92L54-60Z', T('#7e2b33')), R(-18, -42, 36, 44, T('#8e2c2f')), L('M-18-42L18 2M18-42L-18 2M-18-42H18V2H-18Z', T('#fff3e4'), 3.5), R(-9, -86, 18, 15, noche ? '#ffd978' : T('#fff3e4'), 3)), terreno()); for (let i = 0; i < 6; i++) add(L(`M${W * (.1 + .16 * i)} ${hor + 34}Q${W * (.02 + .19 * i)} ${H * .84} ${W * (-.18 + .27 * i)} ${H}`, mez(suelo, '#5b3a1c', .4), 9, { opacity: .5 })); add(hierba(26, hor + 30, H, T('#d9a93c')), arbol(W * (zurdo ? .07 : .95), hor + 30, W / 600 * 1.7, T('#7fae47'), '#e3473f')); },
      castillo() { add(cielo(W, H), P(loma(W, hor - 30, 80, 5, r, H), hora.lomas[0])); const p = T('#cfc3dc'), q = T('#a796bd'), t = T('#5b6fd0'), v = noche || b.hora === 'a' ? '#ffd978' : T('#5b4a78'); const torre = (x, h, w) => [R(x - w / 2, -h, w, h, p), R(x + w * .12, -h, w * .38, h, q, 0, { opacity: .6 }), P(`M${x - w * .68} ${-h}L${x} ${-h - w * 1.7}L${x + w * .68} ${-h}Z`, t), L(`M${x} ${-h - w * 1.7}v-16`, ORO, 2.5), P(`M${x} ${-h - w * 1.7 - 16}l16 5l-16 6z`, T(tela)), R(x - 5, -h + 18, 10, 18, v, 5)]; add(g(W * .5, hor + 14, W / 600 * 1.25, halo(0, -110, 240, hora.luz, .45), torre(-62, 150, 40), torre(62, 170, 40), torre(0, 205, 46), R(-120, -84, 240, 86, p), R(-120, -84, 240, 86, V('#ffffff00', '#4d3a70'), 0, { opacity: .3 }), Array.from({ length: 9 }, (_, i) => R(-122 + i * 28.6, -97, 15, 15, p)), torre(-122, 118, 44), torre(122, 124, 44), P('M-22 2V-34A22 22 0 0 1 22-34V2Z', T('#5b3a33'))), terreno(hor + 10), arbol(W * .05, hor + 50, W / 600 * 1.5, T('#4d9b60')), arbol(W * .96, hor + 54, W / 600 * 1.6, T('#4d9b60')), hierba(18, hor + 40, H, mez(suelo, '#12301f', .3)), flores(10, hor + 50, H)); },
      ciudad() { add(cielo(W, H)); for (const [n, al, c] of [[11, .34, hora.lomas[0]], [8, .25, hora.lomas[1]]]) for (let i = 0; i < n; i++) { const w = W / n * 1.06, x = W * i / n, h = H * al * (.5 + r() * .6); add(R(x, hor - h, w, h + 40, c)); for (let a = 0; a < 3; a++) for (let k = 0; k < h / 26 - 1; k++) if (r() > .42) add(R(x + w * (.18 + a * .26), hor - h + 12 + k * 26, w * .13, 12, noche || b.hora !== 'd' ? '#ffd978' : '#ffffff', 1.5, { opacity: noche ? .85 : .5 })); } const cs = ['#f2a65e', '#e77470', '#79b7a8', '#f4d48c', '#9b8fd0']; for (let i = 0; i < 5; i++) { const w = W / 5, x = w * i, h = H * (.17 + r() * .07), c = T(cs[(i + Math.floor(fijo() * 5)) % 5]); add(R(x, hor - h + 26, w, h + 20, V(mez(c, '#ffffff', .15), c)), P(`M${x - 5} ${hor - h + 28}L${x + w * .18} ${hor - h - 8}H${x + w * .82}L${x + w + 5} ${hor - h + 28}Z`, T('#6a4358'))); for (let k = 0; k < 2; k++) add(noche ? halo(x + w * (.3 + k * .42), hor - h + 62, 42, '#ffc95c', .5) : 0, R(x + w * (.17 + k * .42), hor - h + 44, w * .24, 34, noche || b.hora === 'a' ? '#ffe08a' : T('#d9f1fa'), 3)); add(R(x + 4, hor - 10, w - 8, 13, T(i % 2 ? '#fffaf0' : tela))); } add(P(`M0 ${hor + 26}H${W}V${H}H0Z`, V(mez(suelo, hora.luz, .2), suelo, mez(suelo, '#0b1236', .5)))); for (let y = hor + 44, k = 0; y < H; y += 24 + k * 5, k++) for (let x = -30 + (k % 2) * 34; x < W; x += 68) add(R(x, y, 60, 17 + k * 4, '#ffffff', 7, { opacity: .07 })); const fx = W * (zurdo ? .9 : .1); add(L(`M${fx} ${H * .84}V${hor - 120}`, T('#37304a'), 8), P(`M${fx - 15} ${hor - 120}l5-34h20l5 34z`, '#ffe08a'), P(`M${fx - 15} ${hor - 153}l15-16l15 16z`, T('#37304a')), noche || b.hora !== 'd' ? halo(fx, hor - 136, 130, '#ffc95c', .8) : 0); if (b.hora === 'l') add(E(W * .5, H * .93, W * .36, 20, hora.cielo[2], { opacity: .4 })); },
      playa() { add(cielo(W, H), R(0, hor - 60, W, 130, V(T('#1f7fb0'), T('#58c2cc')))); for (let i = 0; i < 16; i++) { const y = hor - 54 + i * 6; add(L(`M${r() * W} ${y}h${20 + r() * 60}`, hora.luz, 2, { opacity: .55 })); } add(L(`M0 ${hor + 44}Q${W * .25} ${hor + 20} ${W * .5} ${hor + 42}T${W} ${hor + 34}`, '#ffffff', 11, { opacity: .85 }), P(`M0 ${hor + 50}Q${W * .25} ${hor + 26} ${W * .5} ${hor + 48}T${W} ${hor + 40}V${H}H0Z`, V(mez(suelo, hora.luz, .3), suelo, mez(suelo, '#3b2145', .4)))); const q = zurdo ? .94 : .07; add(g(W * q, hor + 90, [(zurdo ? -1 : 1) * W / 600, W / 600], P('M-16 6C-8-90 4-150 34-206L44-200C22-146 14-88 12 6Z', T('#94643f')), [[-150, 30], [-190, 22], [-20, 30], [25, 30], [-105, 24]].map(([a, w]) => P(`M0 0Q55-${w} 112 12Q56-${w - 18} 0 0Z`, T('#3f9d58'), { transform: `translate(38 -204)rotate(${a})` })))); for (let i = 0; i < 22; i++) add(C(r() * W, hor + 80 + r() * (H - hor - 80), 1.5 + r() * 2, T('#b98a55'), { opacity: .5 })); add(g(W * .2, H * .93, .8, P(estrellaD(24, .5), T('#ff8b5e'))), g(W * .82, H * .9, .7, P('M-22 0A22 20 0 0 1 22 0L0 14Z', T('#ffd9cf')), L('M0 12V-18M0 12L-13-14M0 12L13-14', T('#e39a93'), 2))); },
      mar() { add(cielo(W, H), P(loma(W, hor - 66, 40, 7, r, H), hora.lomas[0])); [[-64, '#2a86b6'], [-30, '#2277a8'], [10, '#1b6596']].forEach(([y, c], i) => { let d = `M0 ${H}V${hor + y}`; const n = 8 - i; for (let k = 0; k < n; k++) d += `q${W / n / 2} ${-18 - i * 5} ${W / n} 0`; add(P(d + `V${H}Z`, V(mez(T(c), hora.luz, .25), T(c), mez(T(c), '#041029', .5)))); }); for (let i = 0; i < 26; i++) add(L(`M${r() * W} ${hor - 50 + r() * (H - hor + 40)}q12-8 26 0`, hora.luz, 2.4, { opacity: .45 })); },
      desierto() { add(cielo(W, H), P(loma(W, hor - 40, 70, 4, r, H), mez(hora.lomas[0], T('#e8a860'), .6)), P(loma(W, hor, 60, 3, r, H), T('#df9f58')), terreno(hor + 20)); [[.1, 1.4], [.9, 1.1], [.74, .6]].forEach(([x, k]) => add(g(W * x, hor + 40 * k, k * W / 600, P('M-12 4V-96A12 12 0 0 1 12-96V4Z', bola(T('#4f9a62'))), L('M-10-40H-32V-66M10-54H32V-82', T('#4f9a62'), 15), L('M-4-94V0M4-94V0', '#0a2a1a', 1.5, { opacity: .25 }), C(0, -108, 6, T('#ff7f9f'))))); for (let i = 0; i < 6; i++) add(L(`M${-20} ${hor + 60 + i * 34}q${W * .25}-22 ${W * .5} 0t${W * .55} 0`, mez(suelo, '#8a4a2a', .4), 3, { opacity: .3 })); },
      nieve() { add(cielo(W, H), P(pico(W, hor - 30, H * .24, 4, r, H), V('#ffffff', T('#b6c8ec'), T('#93aadb'))), P(loma(W, hor, 60, 5, r, H), T('#d6e3fa'))); for (let i = 0; i < 8; i++) add(pino(W * (r() < .5 ? r() * .3 : .7 + r() * .3), hor + 12 + r() * 26, W / 600 * (1 + r() * .9), T('#2f7a6b'))); add(casa(W * (zurdo ? .7 : .3), hor + 14, W / 600 * .95, '#a86a45', '#f6f9ff'), P(loma(W, hor + 14, 22, 4, r, H), V(mez(T('#ffffff'), hora.luz, .3), T('#eaf1ff'), T('#a9bde6')))); for (let i = 0; i < 70; i++) add(C(r() * W, r() * H, 1 + r() * 3.2, '#ffffff', { opacity: .4 + r() * .5 })); },
      espacio() { add(R(0, 0, W, H, V('#050418', '#1b1152', '#5a2a86')), halo(W * .25, H * .3, W * .6, '#b84fd0', .4), halo(W * .85, H * .5, W * .55, '#2f9be0', .4), estrellas(150, H)); const px = W * (zurdo ? .2 : .8); add(halo(px, H * .3, W * .26, '#ffcf8a', .35), g(px, H * .3, W / 600, C(0, 0, 54, bola('#e99a5b')), P('M-52-12Q0 6 52-14M-50 14Q0 32 50 12', 'none', { stroke: '#ffd9a6', 'stroke-width': 7, opacity: .4 }), E(0, 0, 92, 20, 'none', { stroke: ORO, 'stroke-width': 8, transform: 'rotate(-18)', opacity: .9 }), P('M-54-4A54 54 0 0 1 54-4Z', bola('#e99a5b'))), g(W * (zurdo ? .82 : .18), H * .45, W / 600 * .55, C(0, 0, 44, bola('#3f9be8')), P('M-30-14C-14-34 10-26 4-8C-4 8-24 6-30-14ZM10 14C24 2 38 10 28 26C18 34 6 28 10 14Z', '#67cf85'))); add(P(`M0 ${H}V${hor + 40}Q${W / 2} ${hor - 40} ${W} ${hor + 40}V${H}Z`, V('#e9e4f6', '#a49bc4', '#4b4176'))); for (let i = 0; i < 9; i++) { const x = r() * W, y = hor + 50 + r() * (H - hor - 60), q = 14 + r() * 28; add(E(x, y, q, q * .36, '#5d5388', { opacity: .55 }), E(x, y + q * .09, q * .86, q * .26, '#8b81b1', { opacity: .8 })); } },
      submarino() { add(R(0, 0, W, H, V('#7fe0e6', '#1f8fc0', '#0a2f6b'))); for (let i = 0; i < 6; i++) add(P(`M${W * (.1 + i * .16)} 0l${W * .07} 0l${W * (.1 - i * .03)} ${H}l${-W * .2} 0z`, '#ffffff', { opacity: .09 })); add(P(loma(W, hor, 70, 5, r, H), '#1d6f9f'), P(loma(W, hor + 30, 26, 4, r, H), V('#f0dca6', '#c2a874', '#4d5f86'))); for (let i = 0; i < 9; i++) { const x = W * (r() < .5 ? r() * .25 : .75 + r() * .25), y = hor + 50 + r() * 60; add(L(`M${x} ${y}q-18-34 0-62t0-${40 + r() * 50}`, ['#39b58c', '#ff7f8f', '#c77fe0'][i % 3], 11)); } for (let i = 0; i < 22; i++) add(C(r() * W, r() * H, 3 + r() * 8, 'none', { stroke: '#ffffff', 'stroke-width': 2, opacity: .55 })); }
    };
    /* ---------- interiores ---------- */
    const ventana = (x, y, w, h) => { const c = id + 'v' + ng++; defs.append(s('clipPath', { id: c }, R(x, y, w, h, '#000', w * .5))); const o = hora.cielo; return [halo(x + w / 2, y + h / 2, w * 1.5, hora.luz, .45), R(x - 9, y - 9, w + 18, h + 18, T('#fff6e6'), w * .55), s('g', { 'clip-path': `url(#${c})` }, R(x, y, w, h, V(...o)), noche ? Array.from({ length: 24 }, () => C(x + r() * w, y + r() * h, 1 + r() * 1.5, '#fff')) : 0, b.hora === 'l' ? Array.from({ length: 20 }, () => { const a = x + r() * w, d = y + r() * h; return L(`M${a} ${d}l-5 17`, '#e6f1f2', 2, { opacity: .7 }); }) : C(x + w * .68, y + h * .3, w * .15, noche ? '#f6f0d6' : hora.luz), P(`M${x} ${y + h}V${y + h * .74}q${w * .25}-${h * .16} ${w * .5} 0t${w * .5}-${h * .04}V${y + h}Z`, hora.lomas[1])), L(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h * .5}H${x + w}`, T('#fff6e6'), 6)]; };
    const LIB = ['#c8464b', '#2f8f86', '#e2a63a', '#5566b8', '#8a4f8f', '#d9774a', '#f0e2c4'];
    const estante = (x, y, w, n, h = 62) => { const o = []; for (let k = 0; k < n; k++) { const b0 = y + k * (h + 12); o.push(R(x, b0, w, h, T('#2a1710'))); let a = x + 4; while (a < x + w - 16) { const q = 9 + r() * 11, al = h * (.62 + r() * .3); o.push(R(a, b0 + h - al, q, al, T(LIB[Math.floor(r() * 7)]), 2), R(a + 2, b0 + h - al + 8, q - 4, 3, '#f5d27a', 0, { opacity: .7 })); a += q + 1.5; } o.push(R(x - 5, b0 + h, w + 10, 11, T('#9a5f38'))); } return [R(x - 9, y - 12, w + 18, n * (h + 12) + 14, T('#6b3d22'), 5), o]; };
    const lampara = (x, y, k) => [halo(x, y - 20, 190 * k, '#ffcf7a', noche ? .75 : .35), g(x, y, k, L('M0 0V-300', T('#4a3a52'), 3), P('M-34 0Q-28-40 0-42Q28-40 34 0Z', T(tela)), E(0, 0, 34, 7, '#fff0b8'))];
    const dentro = {
      base(a, c) { add(R(0, 0, W, hor + 20, V(mez(T(a), '#ffffff', .1), T(a), mez(T(a), '#170c26', .25)))); return () => { add(R(0, hor + 10, W, H - hor, V(mez(T(c), hora.luz, .15), T(c), mez(T(c), '#1b0d1f', .5)))); for (let i = -2; i < 10; i++) add(L(`M${W * i / 7} ${H}L${W * (.3 + i / 7 * .4)} ${hor + 10}`, '#1b0d1f', 2, { opacity: .25 })); add(R(0, hor + 2, W, 12, mez(T(a), '#ffffff', .5)), E(W / 2, H * .88, W * .43, H * .075, T(tela)), E(W / 2, H * .88, W * .37, H * .06, 'none', { stroke: '#ffe9bb', 'stroke-width': 3, 'stroke-dasharray': '9 7', opacity: .8 })); }; },
      cuarto(f) { for (let i = 0; i < 40; i++) add(g(W * ((i % 8) + .5 + (Math.floor(i / 8) % 2) * .5) / 8, hor * (Math.floor(i / 8) + .5) / 5, .5, P(estrellaD(12), '#ffffff', { opacity: .13 }))); add(ventana(W * (zurdo ? .62 : .12), hor * .36, W * .25, hor * .44)); const x = W * (zurdo ? .05 : .52); f(); add(g(x, hor + 46, W / 600, R(0, -98, 16, 104, T('#9a5f38'), 6), R(0, -56, 255, 50, T('#a96a3f'), 8), P('M10-62Q60-92 120-70Q190-88 250-58V-26Q130-12 10-26Z', bola(T(tela))), P(mechones(52, -78, 40, 19, 9, .1, r), T('#fff8ec'))), lampara(W * (zurdo ? .3 : .78), hor * .42, W / 600 * .8)); },
      cocina(f) { for (let y = 0, k = 0; y < hor; y += 46, k++) for (let x = (k % 2) * 23; x < W; x += 46) if (((x / 23) | 0) % 4 === (k % 2 ? 1 : 0)) add(R(x, y, 44, 44, '#ffffff', 5, { opacity: .09 })); add(ventana(W * .37, hor * .37, W * .26, hor * .36)); f(); add(R(0, hor - 46, W * .32, 84, T('#d9785a'), 6), R(0, hor - 56, W * .34, 14, T('#fff3e0'), 4), R(W * .7, hor - 46, W * .3, 84, T('#3f8f8a'), 6), R(W * .68, hor - 56, W * .32, 14, T('#fff3e0'), 4), halo(W * .85, hor - 6, 70, '#ff9a3c', .8), R(W * .77, hor - 30, W * .16, 48, '#3a2230', 7), R(W * .785, hor - 20, W * .13, 30, '#ffb04a', 5), g(W * .15, hor - 56, W / 600, P('M-30-42H30V-6Q30 0 22 0H-22Q-30 0-30-6Z', bola(T('#c9ced8'))), L('M-38-34H38', T('#a8aebc'), 5), C(0, -48, 5, T('#a8aebc')))); [0, 1, 2, 3].forEach(i => add(g(W * (.09 + i * .065), hor * .5, .8, L('M0-20V6', T('#70432d'), 4), C(0, 18, 13 + i * 2, bola(T('#c9843f')))))); add(lampara(W * .5, hor * .26, W / 600 * .75)); },
      biblioteca(f) { add(estante(W * .02, hor * .12, W * .29, 6, (hor * .84) / 6 - 12), estante(W * .69, hor * .12, W * .29, 6, (hor * .84) / 6 - 12), ventana(W * .38, hor * .34, W * .24, hor * .48)); f(); const x = W * (zurdo ? .87 : .13); add(g(x, H * .8, W / 600 * 1.2, [['#c8464b', 0], ['#2f8f86', -17], ['#e2a63a', -34]].map(([c, y], i) => [R(-36 + i * 4, y - 15, 66, 15, T(c), 3), R(-32 + i * 4, y - 12, 62, 9, '#fff3d9', 1)])), lampara(W * .5, hor * .24, W / 600 * .8)); },
      escuela(f) { add(ventana(W * .74, hor * .38, W * .2, hor * .36), R(W * .07, hor * .36, W * .56, hor * .42, T('#9a5f38'), 7), R(W * .085, hor * .378, W * .53, hor * .385, T('#2b5b4c'), 3), s('g', { opacity: .75 }, L(`M${W * .13} ${hor * .66}l22-46l22 46M${W * .13 + 8} ${hor * .62}h28`, '#ffffff', 4), L(`M${W * .28} ${hor * .5}v40h15a10 10 0 0 0 0-20h-15h12a10 10 0 0 0 0-20z`, '#ffe08a', 4), g(W * .5, hor * .57, 1.3, P(estrellaD(22), 'none', { stroke: '#ffb3c4', 'stroke-width': 3 })))); f(); add([.1, .9].map(x => g(W * x, H * .8, W / 600 * 1.1, R(-50, -64, 100, 13, T('#e3b06c'), 4), L('M-38-52V4M38-52V4', T('#7d5a48'), 7)))); },
      teatro(f) { add(halo(W * .5, hor * .7, W * .7, '#ffd27a', .7)); for (let i = 0; i < 12; i++) add(R(W * i / 12, 0, W / 24, hor + 20, '#000000', 0, { opacity: .15 })); f(); add(P(`M${W * .5} 0L${W * .12} ${H}H${W * .88}Z`, '#fff3c0', { opacity: .2 })); const c = T('#b3243c'); add([0, 1].map(q => s('g', { transform: q ? `translate(${W} 0)scale(-1 1)` : undefined }, P(`M0 0H${W * .3}Q${W * .25} ${H * .35} ${W * .1} ${H * .5}Q${W * .17} ${H * .7} ${W * .15} ${H * .82}H0Z`, V(mez(c, '#ff8a8a', .15), c, '#4b0d20')), [.05, .12, .19].map(a => L(`M${W * a} 0Q${W * a * .9} ${H * .3} ${W * a * .45} ${H * .5}`, '#3a0614', 5, { opacity: .35 })), L(`M${W * .11} ${H * .49}L0 ${H * .515}`, ORO, 9))), P(`M0 0H${W}V${H * .05}${Array.from({ length: 6 }, () => `q${-W / 12} ${H * .07} ${-W / 6} 0`).join('')}Z`, V('#e0455a', '#8a1730'))); }
    };
    if (fuera[b.lugar]) fuera[b.lugar](); else { const [a, c] = DENTRO[b.lugar] || DENTRO.cuarto; (dentro[b.lugar] || dentro.cuarto)(dentro.base(a, c)); }

    /* ---------- objetos (origen: centro de la base, unos 100 de alto) ---------- */
    const pelote = c => bola(D(c));
    const ojos = (x, y, d = 10, q = 3.6) => [C(x - d, y, q, '#1c1526'), C(x + d, y, q, '#1c1526'), C(x - d + 1.2, y - 1.4, q * .36, '#fff'), C(x + d + 1.2, y - 1.4, q * .36, '#fff')];
    const caraMini = (x, y, c = '#e98a8a') => [ojos(x, y), E(x, y + 8, 3.6, 2.6, '#3a2230'), L(`M${x - 6} ${y + 13}q6 5 12 0`, '#3a2230', 2), C(x - 17, y + 8, 4.5, c, { opacity: .5 }), C(x + 17, y + 8, 4.5, c, { opacity: .5 })];
    const COSAS = {
      gato: () => [L('M30-8Q62-14 52-48', D('#e08a3f'), 11), P('M-28 0C-34-44-16-58 0-58C16-58 34-44 28 0Z', pelote('#e99a4f')), P('M-29-96L-25-66L-4-80ZM29-96L25-66L4-80Z', D('#e08a3f')), E(0, -66, 31, 26, pelote('#f0a65c')), L('M-4-90v9M4-90v9M-27-62h9M27-62h-9', D('#b9652a'), 3), caraMini(0, -66), L('M-20-56l-18-4M-20-52l-18 3M20-56l18-4M20-52l18 3', '#fff', 1.5), E(0, -18, 14, 18, D('#fbe0bb'))],
      pajaro: () => [P('M-20-20L-46-12L-24-6Z', D('#2f6fb8')), E(0, -24, 25, 22, pelote('#4f9fe6')), E(6, -16, 15, 13, D('#fbe3b8')), P('M-8-28Q-28-14-22-2Q-2-6 2-20Z', D('#2f6fb8')), P('M22-30L39-25L22-20Z', '#f5a623'), C(12, -32, 3.6, '#1c1526'), C(13, -33, 1.2, '#fff'), L('M-3-3v6M6-3v6', '#d98a2a', 2.5)],
      buho: () => [P('M-32-4C-38-54-26-78 0-78C26-78 38-54 32-4Z', pelote('#9a6b48')), P('M-28-88L-18-66L0-74ZM28-88L18-66L0-74Z', D('#7a5136')), E(0, -24, 20, 24, D('#e9cfa6')), L('M-10-34q5 5 10 0q5 5 10 0M-10-22q5 5 10 0q5 5 10 0', D('#9a6b48'), 2.4), C(-13, -56, 14, '#fff6e0'), C(13, -56, 14, '#fff6e0'), C(-12, -56, 7, '#1c1526'), C(12, -56, 7, '#1c1526'), C(-10, -59, 2.4, '#fff'), C(14, -59, 2.4, '#fff'), P('M-5-50H5L0-40Z', '#f5a623')],
      erizo: () => [P(mechones(8, -28, 42, 30, 17, .3, r), pelote('#7a5a4a')), P('M-16-8C-46-6-58-20-52-26C-42-44-14-44-8-22Z', D('#f2d3ac')), C(-54, -25, 5, '#1c1526'), C(-32, -28, 3.6, '#1c1526'), C(-31, -29, 1.2, '#fff'), C(-24, -17, 5, '#f2a29a', { opacity: .6 }), E(-14, -3, 8, 4, D('#e0b78c')), E(20, -3, 8, 4, D('#e0b78c'))],
      conejo: () => [E(-11, -96, 8, 25, D('#efe6e6'), { transform: 'rotate(-8 -11 -96)' }), E(11, -96, 8, 25, D('#efe6e6'), { transform: 'rotate(12 11 -96)' }), E(-11, -94, 4, 17, '#f5b5b9', { transform: 'rotate(-8 -11 -96)' }), E(11, -94, 4, 17, '#f5b5b9', { transform: 'rotate(12 11 -96)' }), E(0, -22, 26, 24, pelote('#f5efee')), E(0, -56, 25, 22, pelote('#fbf6f5')), caraMini(0, -58), E(-12, -2, 12, 5, D('#fff')), E(12, -2, 12, 5, D('#fff'))],
      raton: () => [L('M22-6Q52 0 50-26', '#e8a0a0', 4), C(-18, -62, 14, pelote('#a7a3b3')), C(18, -62, 14, pelote('#a7a3b3')), C(-18, -62, 8, '#f2b0b4'), C(18, -62, 8, '#f2b0b4'), E(0, -18, 22, 20, pelote('#b5b1c0')), E(0, -44, 21, 18, pelote('#c2becb')), caraMini(0, -46)],
      tortuga: () => [E(-38, -24, 14, 12, pelote('#8fc46a')), C(-43, -27, 3, '#1c1526'), L('M-49-19q5 4 9 1', '#3a5a2a', 2), E(-20, -5, 10, 7, D('#7db25a')), E(22, -5, 10, 7, D('#7db25a')), P('M-34-10A36 38 0 0 1 38-10Z', pelote('#4f9a62')), P('M-14-24l12-12h14l8 12l-10 10h-14z', D('#9fd07f'), { opacity: .65 }), L('M-34-10H38', D('#e9d08a'), 5)],
      caracol: () => [P('M-44 0C-52-20-44-38-36-36C-26-34-30-14-16-12L40-4Q42 0 36 0Z', D('#f0c79a')), L('M-40-34l-6-16M-34-35l3-16', D('#f0c79a'), 4), C(-46, -52, 4, '#1c1526'), C(-31, -53, 4, '#1c1526'), C(8, -32, 28, pelote('#e2679a')), L('M8-32a7 7 0 1 1-7 7a14 14 0 1 1 17 12', '#fff0d8', 4, { transform: 'translate(0 -6)' }), L('M-45-22q5 4 9 0', '#8a5a3a', 2)],
      mariposa: () => [[-1, 1].map(q => s('g', { transform: `scale(${q} 1)` }, P('M2-34C14-74 56-72 46-42C42-30 20-28 2-32Z', pelote('#8f6be0')), P('M2-30C26-32 42-14 26-2C14 4 4-12 2-26Z', pelote('#ff8fb0')), C(33, -52, 6, '#ffe08a'), C(22, -14, 4, '#fff3cf'))), E(0, -30, 4, 16, '#2b2036'), L('M-1-45q-5-12-12-13M1-45q5-12 12-13', '#2b2036', 2)],
      pez: () => [g(0, -34, 1, P('M28 0L58-22Q50 0 58 22Z', D('#f0802e')), E(0, 0, 36, 25, pelote('#ff9f43')), P('M-4-24Q12-42 20-18Z', D('#f0802e')), L('M4-20Q-6 0 4 20', '#fff3e0', 5, { opacity: .8 }), C(-19, -6, 6, '#fff'), C(-20, -6, 3.5, '#1c1526'), L('M-33 7q6 4 10 0', '#8a3f1a', 2.4)), C(-50, -62, 5, 'none', { stroke: '#fff', 'stroke-width': 2 }), C(-42, -80, 3.5, 'none', { stroke: '#fff', 'stroke-width': 2 })],
      ballena: () => [P('M50-26C78-30 76-56 66-64C90-66 98-50 92-38C104-48 116-38 108-24C96-4 66 0 50-4Z', D('#3f74bd')), P('M-72-20C-72-66 0-78 40-48C64-32 72-16 58-6C30 8-72 10-72-20Z', pelote('#4f8fdc')), P('M-70-16C-50 2 20 4 54-6C30 8-66 10-70-16Z', D('#e7f2fb')), C(-44, -30, 4.6, '#1c1526'), C(-43, -32, 1.5, '#fff'), L('M-64-20q12 9 24 2', '#1d3f78', 2.5), L('M-10-66q-3-22-20-24M-10-66q3-22 20-24', '#bfe9fa', 5)],
      dragon: () => [P('M24-10Q66-4 60-34L70-32L58-48L48-32L54-33Q52-20 26-28Z', D('#3f9d6f')), P('M12-52C34-88 62-80 66-56C50-60 40-52 30-40Z', D('#ffb34a')), P('M-28 0C-34-44-18-58 2-56C24-54 34-30 28 0Z', pelote('#59bd84')), E(-3, -20, 15, 20, D('#ffe6a6')), L('M-16-28h26M-17-18h28M-16-8h26', D('#e5bd68'), 2), P('M-22-98L-18-76L-6-82ZM14-98L12-76L0-82Z', '#ffe6a6'), P('M-36-64C-36-86 24-90 26-66C28-46 8-40-8-42C-26-42-38-48-36-64Z', pelote('#6bcf95')), ojos(-5, -70, 12, 4.4), C(-26, -58, 2, '#1d5a3d'), C(-18, -57, 2, '#1d5a3d'), L('M-24-50q14 6 28-1', '#1d5a3d', 2.5)],
      robot: () => [L('M0-92v-14', '#8f97ab', 4), C(0, -109, 6, '#ff6b6b'), halo(0, -109, 20, '#ff6b6b', .6), R(-28, -92, 56, 42, pelote('#c4cbdb'), 11), R(-21, -84, 42, 26, '#1d2744', 8), C(-9, -72, 5, '#6ff0e0'), C(9, -72, 5, '#6ff0e0'), L('M-6-64q6 4 12 0', '#6ff0e0', 2), R(-24, -46, 48, 34, pelote('#aab3c8'), 8), C(-9, -30, 5, '#ffcf4a'), C(8, -30, 5, tela), L('M-25-38L-40-20M25-38L40-20', '#8f97ab', 7), R(-20, -12, 14, 12, D('#7c849a'), 4), R(6, -12, 14, 12, D('#7c849a'), 4)],
      muñeco: () => [C(0, -24, 28, pelote('#ffffff')), C(0, -66, 20, pelote('#ffffff')), R(-17, -92, 34, 8, '#2b2540', 3), R(-11, -112, 22, 22, '#2b2540', 3), ojos(0, -70, 7, 2.8), P('M0-64L22-60L0-58Z', '#f5882e'), L('M-17-50Q0-42 17-50', tela, 8), C(0, -32, 2.6, '#2b2540'), C(0, -20, 2.6, '#2b2540'), L('M-26-32L-48-48M26-32L48-48', D('#7a5136'), 4)],
      pelota: () => [C(0, -27, 27, pelote(tela)), L('M-25-36Q0-22 25-36M-25-18Q0-32 25-18', '#fff6e0', 4.5)],
      farol: () => [halo(0, -42, 125, '#ffc14a', .95), L('M-15-78A15 16 0 0 1 15-78', D('#5a4630'), 4), P('M-20-70L0-84L20-70Z', D('#5a4630')), R(-17, -70, 34, 54, '#ffe9a6', 3), P('M0-58C12-42 9-26 0-26C-9-26-12-42 0-58Z', '#ff9a2e'), P('M0-46C6-38 5-29 0-29C-5-29-6-38 0-46Z', '#fff6c9'), L('M-17-70V-16M17-70V-16M0-70V-62', D('#5a4630'), 3.5), R(-22, -17, 44, 11, D('#5a4630'), 3), R(-16, -7, 32, 7, D('#5a4630'), 2)],
      globo: () => [L('M0-62Q-12-34 2 0', '#fff', 2), P('M0-62C-36-84-36-136 0-138C36-136 36-84 0-62Z', pelote(tela)), P('M-6-58L0-66L6-58Z', D(tela)), E(-12, -116, 6, 12, '#fff', { opacity: .55, transform: 'rotate(18 -12 -116)' })],
      libro: () => [halo(0, -30, 95, '#ffe08a', .7), P('M0-8C-16-20-42-22-58-14V-54C-42-62-16-60 0-46C16-60 42-62 58-54V-14C42-22 16-20 0-8Z', '#fffaf0'), P('M0-8C-16-20-42-22-58-14V-7C-42-14-16-12 0 0C16-12 42-14 58-7V-14C42-22 16-20 0-8Z', D(tela)), L('M0-46V-8M-46-46q20-4 34 6M-46-34q20-4 34 6M46-46q-20-4-34 6M46-34q-20-4-34 6', '#c9ae86', 2), g(0, -78, .6, P(estrellaD(16), ORO)), g(-28, -84, .4, P(estrellaD(14), ORO)), g(30, -90, .35, P(estrellaD(14), ORO))],
      barco: () => [P('M-58-24H58L42 0H-40Z', pelote('#b5673a')), L('M-52-16H52', '#ffe9bb', 3), L('M0-24V-112', D('#6b4630'), 5), P('M5-108Q46-72 42-34H5Z', '#fff8ea'), P('M-5-96Q-36-66-36-34H-5Z', D(tela)), P('M0-124l22 7l-22 8z', ORO)],
      cohete: () => [P('M-13-12Q0 36 13-12Z', '#ff9a2e'), P('M-7-12Q0 18 7-12Z', '#fff0a0'), P('M-20-44L-40-6L-18-16ZM20-44L40-6L18-16Z', D(tela)), P('M0-122C28-92 26-44 17-10H-17C-26-44-28-92 0-122Z', pelote('#eef1f8')), P('M0-122C13-108 19-94 21-84H-21C-19-94-13-108 0-122Z', D(tela)), C(0, -60, 12, ORO), C(0, -60, 8.5, '#56b8ea'), C(-3, -63, 2.6, '#fff')],
      cometa: () => [g(0, -66, 1, L('M0 42Q22 62-4 84T6 120', '#fff', 2), P('M0-46L32 0L0 42L-32 0Z', D(tela)), P('M0-46L32 0H0Z', '#ffd24a'), P('M0 42L-32 0H0Z', '#56b8ea'), L('M0-46V42M-32 0H32', '#fff6e0', 2.4), [[8, 66], [-1, 88]].map(([x, y]) => P(`M${x} ${y}l-10-6v12zM${x} ${y}l10-6v12z`, '#ff8fb0')))],
      paraguas: () => [L('M0-104V-10A9 9 0 0 1-18-10', D('#6b4630'), 5), P('M-60-54C-58-122 58-122 60-54Q46-66 30-54Q16-66 0-54Q-16-66-30-54Q-46-66-60-54Z', pelote(tela)), L('M0-104Q-30-90-30-54M0-104Q30-90 30-54', '#fff', 2, { opacity: .5 })],
      estrella: () => [halo(0, -44, 120, '#ffe27a', .9), g(0, -44, 1, P(estrellaD(46, .55), ORO, { stroke: '#ffd65c', 'stroke-width': 9, 'stroke-linejoin': 'round' }), caraMini(0, -2))],
      luna: () => [halo(0, -50, 130, '#fff0b8', .85), P('M18-98A49 49 0 1 0 44-26A42 42 0 0 1 18-98Z', ORO), L('M-22-52q5 5 10 0', '#8a5a1a', 2.6), L('M-18-36q7 6 14 1', '#8a5a1a', 2.6), C(-28, -42, 5, '#ff9a7a', { opacity: .55 })],
      nube: () => [P('M-54-10C-72-10-72-38-50-40C-48-68-14-74-2-54C14-74 46-62 44-40C68-42 70-10 50-10Z', grad('linear', [[0, '#ffffff'], [1, '#c6d8f2']], { x1: 0, y1: 0, x2: 0, y2: 1 })), caraMini(0, -34)],
      tarta: () => [E(0, -3, 50, 7, '#fff3e0'), R(-38, -36, 76, 33, pelote('#f6c98f'), 6), P('M-38-28V-36Q0-46 38-36V-28q-9 11-18 0q-9 13-19 0q-9 11-19 0q-9 11-20 0z', '#ff9fb6'), R(-24, -62, 48, 24, pelote('#fbe0b4'), 5), P('M-24-54V-62Q0-69 24-62V-54q-8 9-16 0q-8 10-16 0q-8 9-16 0z', '#fffaf0'), C(0, -70, 7, '#e2374a'), L('M0-76q2-9 9-10', '#4f8a3a', 2.4)],
      tambor: () => [R(-34, -46, 68, 44, pelote(tela), 5), L('M-34-42L-20-6L-6-42L8-6L22-42L34-8', '#ffe9bb', 3), E(0, -2, 34, 8, D('#e2a63a')), E(0, -46, 35, 10, '#fff8ea', { stroke: '#e2a63a', 'stroke-width': 4 }), L('M-26-88L-4-52M30-90L10-52', D('#a8703f'), 5), C(-4, -52, 5, '#fff'), C(10, -52, 5, '#fff')],
      pincel: () => [g(0, -6, 1, P('M-52-16C-56-46-20-60 14-52C44-46 54-22 36-16C24-12 26-2 12 2C-18 8-50 6-52-16Z', pelote('#d9a468')), [['#e2374a', -34, -22], ['#3f9be8', -20, -40], ['#ffcf4a', 2, -42], ['#59bd84', 22, -32]].map(([c, x, y]) => C(x, y, 7.5, c)), L('M20-8L54-92', D('#7a5136'), 7), P('M50-84L60-80L66-110Z', '#3f9be8'))],
      tren: () => [R(-14, -44, 56, 34, pelote(tela), 9), R(-54, -66, 42, 56, D('#2f8f86'), 6), R(-47, -58, 28, 21, '#ffe9a6', 4), R(-60, -72, 54, 9, ORO, 4), P('M22-44L18-66H38L34-44Z', D('#3a3550')), C(34, -82, 9, '#fff', { opacity: .9 }), C(46, -98, 13, '#fff', { opacity: .7 }), C(64, -116, 16, '#fff', { opacity: .45 }), [-40, -12, 10, 32].map(x => [C(x, -9, 11, D('#3a3550')), C(x, -9, 4.5, ORO)])],
      regalo: () => [R(-32, -46, 64, 46, pelote(tela), 5), R(-37, -58, 74, 16, D(mez(tela, '#ffffff', .2)), 4), R(-6, -58, 12, 58, ORO), P('M0-58C-32-86-36-52 0-58C36-52 32-86 0-58Z', 'none', { stroke: '#f2b63c', 'stroke-width': 7 })],
      hueso: () => [g(0, -26, 1, s('g', { transform: 'rotate(-18)' }, P('M-26-9H26C20-28 46-32 48-14C62-12 62 12 48 14C46 32 20 28 26 9H-26C-20 28-46 32-48 14C-62 12-62-12-48-14C-46-32-20-28-26-9Z', pelote('#fff6e2')))) ],
      flor: () => [L('M0 0Q7-34 0-62', D('#3f8f4f'), 6), P('M2-22Q26-42 34-20Q16-10 2-22ZM1-14Q-22-34-30-12Q-14-2 1-14Z', D('#59b064')), [0, 45, 90, 135, 180, 225, 270, 315].map(a => E(0, -87, 9, 17, D(mez(tela, '#ffffff', .25)), { transform: `rotate(${a} 0 -68)` })), C(0, -68, 14, ORO), ojos(0, -70, 5, 2.2), L('M-4-63q4 3 8 0', '#7a4a12', 1.8)],
      arbol: () => [P('M-28-22H28L21 0H-21Z', pelote('#c56a42')), L('M0-22V-58', D('#7a5136'), 6), P(mechones(0, -76, 32, 29, 11, .2, r), pelote('#5fb454')), [[-12, -82], [12, -72], [2, -94]].map(([x, y]) => C(x, y, 5, '#ff6b5e'))],
      llave: () => [halo(0, -50, 90, '#ffe08a', .75), g(0, -50, 1, s('g', { transform: 'rotate(38)' }, C(0, -26, 18, 'none', { stroke: ORO, 'stroke-width': 9 }), R(-4.5, -8, 9, 54, ORO, 3), R(2, 30, 18, 8, ORO, 2), R(2, 16, 13, 8, ORO, 2)))],
      mapa: () => [g(0, -34, 1, s('g', { transform: 'rotate(-7)' }, P('M-52-30L-18-38L18-28L52-36V28L18 36L-18 26L-52 34Z', '#f7e2b0'), P('M-18-38L18-28V36L-18 26Z', '#e2c184'), L('M-42 18Q-30-8-12 6T18-8', '#b5673a', 3.5, { 'stroke-dasharray': '7 6' }), L('M28-20l13 13M41-20l-13 13', '#e2374a', 5), P('M-40-14l7-11l7 11z', '#59b064')))],
      telescopio: () => [L('M0-46L-26 0M0-46L26 0M0-46V2', D('#7a5136'), 5), g(0, -58, 1, s('g', { transform: 'rotate(-30)' }, R(-38, -10, 48, 20, pelote('#3f6fb8'), 4), R(8, -14, 34, 28, pelote('#4f8fdc'), 4), R(40, -16, 8, 32, ORO, 3), R(-46, -7, 10, 14, ORO, 3)))],
      seta: () => [P('M-12 0C-16-22-10-36-10-44H12C12-34 18-20 14 0Z', D('#fff3e0')), P('M-46-38C-44-88 44-88 46-38C30-30-30-30-46-38Z', pelote('#e2374a')), [[-22, -56, 7], [4, -68, 8], [26, -52, 6], [2, -46, 5]].map(([x, y, q]) => E(x, y, q, q * .8, '#fff8ea')), ojos(1, -22, 5, 2.4)],
      reloj: () => [C(-20, -72, 11, ORO), C(20, -72, 11, ORO), L('M-20-8L-28 0M20-8L28 0', D('#6b4630'), 6), C(0, -38, 34, ORO), C(0, -38, 27, '#fffaf0'), L('M0-38V-57M0-38L13-31', '#2b2036', 4), [0, 90, 180, 270].map(a => R(-1.5, -63, 3, 6, '#2b2036', 1, { transform: `rotate(${a} 0 -38)` })), C(0, -38, 3, '#e2374a')],
      campana: () => [halo(0, -40, 90, '#ffe08a', .6), C(0, -8, 9, D('#8a5a1a')), P('M-38-12C-26-22-28-44-22-60C-16-82 16-82 22-60C28-44 26-22 38-12Z', ORO), L('M-37-12H37', '#8a5a1a', 5), C(0, -82, 6, ORO), L('M-52-50q-8 14 0 28M52-50q8 14 0 28', '#fff3c0', 3)],
      casa: () => [halo(0, -40, 110, '#ffc95c', .5), R(-34, -50, 68, 50, pelote('#fbe0b4')), P('M-46-46L0-92L46-46Z', D(tela)), R(18, -92, 10, 26, D('#8b5a44')), R(-8, -28, 17, 28, D('#8b5a44'), 8), R(-27, -40, 14, 14, '#ffd978', 3), R(15, -40, 14, 14, '#ffd978', 3)],
      carta: () => [g(0, -32, 1, s('g', { transform: 'rotate(-8)' }, R(-42, -27, 84, 54, '#fff8ea', 5), L('M-40-25L0 8L40-25', '#d9b98a', 4), L('M-40 25L-12-2M40 25L12-2', '#ead5b0', 3), P('M0 16C-18 2-10-12 0-3C10-12 18 2 0 16Z', '#e2374a')))],
      zapatilla: () => [P('M-44-4C-48-26-42-50-34-52C-16-58-16-34 6-32C30-30 50-24 48-4Z', pelote(tela)), R(-46, -9, 96, 10, '#fff8ea', 5), L('M-12-40l9 9M-1-37l7 9M10-34l5 8', '#fff8ea', 4), g(-27, -22, .55, P(estrellaD(16), '#ffe08a'))],
      planeta: () => [halo(0, -50, 100, '#9ad8ff', .6), g(0, -50, 1, C(0, 0, 36, pelote('#7f8fe8')), P('M-33-10Q0 4 33-12M-32 14Q0 28 32 10', 'none', { stroke: '#c8d2ff', 'stroke-width': 6, opacity: .5 }), caraMini(0, -2), P('M-35 6Q-66 24-58 26Q0 34 58-12Q66-26 35-9', 'none', { stroke: '#ffd978', 'stroke-width': 7, 'stroke-linecap': 'round' }))],
      ovillo: () => [C(0, -28, 28, pelote(tela)), L('M-24-36Q0-58 22-42M-27-24Q0-50 27-28M-22-12Q4-36 26-18M-14-4Q-10-34 8-55', '#ffffff', 2.4, { opacity: .6 }), L('M20-8Q50 6 62-8T92-4', D(tela), 5)]
    };
    /* ---------- perro (origen: entre las patas; unos 400 de alto) ---------- */
    const z = RAZAS[b.perro] || RAZAS.dorado, duerme = pagina === 4 && b.cat === 'dormir', w = z.w || 1, h = z.h || 1, kc = z.cabeza || 1;
    const c1 = D(z.c), ck = D(z.k), cm = D(z.m), osc = mez(c1, '#1a0f2e', .34), linea = mez(c1, '#1a0f2e', .5);
    const luz = noche || b.hora === 'a' || espacio ? hora.luz : '#ffffff';
    const pelaje = grad('radial', [[0, mez(c1, luz, .38)], [.5, c1], [1, osc]], { cx: zurdo ? .3 : .7, cy: .2, r: .9 });
    const blanco = grad('radial', [[0, mez(ck, '#ffffff', .4)], [.6, ck], [1, mez(ck, '#57406e', .22)]], { cx: .5, cy: .25, r: .8 });
    const orejaG = V(mez(cm, luz, .22), cm, mez(cm, '#1a0f2e', .25));
    const mirar = pagina ? (r() - .5) * 8 : (zurdo ? -3 : 3), ladeo = pagina ? (r() - .5) * 16 : (zurdo ? -4 : 4);
    const cola = { pluma: () => P('M62-52C128-44 158-96 136-146C130-112 96-104 54-96Z', pelaje), fina: () => L('M56-46C106-40 126-82 118-124', c1, 17), rosca: () => [P(mechones(94, -128, 42, 40, 12, .16, r), pelaje), L('M78-120a17 17 0 1 1 17 17', mez(ck, '#8a7a9a', .15), 11)], pompon: () => [L('M54-54L98-104', c1, 15), P(mechones(104, -122, 27, 26, 9, .25, r), pelaje)], corta: () => E(70, -58, 20, 15, pelaje) }[z.cola || 'fina']();
    const pelitos = (q, c, a = .4) => q.map(([x, y, dx, dy]) => L(`M${x} ${y}q${dx * .2} ${dy * .7} ${dx} ${dy}`, c, 2.6, { opacity: a }));
    const cuerpo = () => [
      cola,
      P('M-78 0C-112-18-104-92-62-116H62C104-92 112-18 78 0Z', pelaje),
      P('M-58-4C-72-84-64-168-34-204H34C64-168 72-84 58-4Z', pelaje),
      z.silla ? P('M-60-60C-66-120-58-176-34-204L-22-204C-42-160-48-100-46-40ZM60-60C66-120 58-176 34-204L22-204C42-160 48-100 46-40Z', D(z.silla), { opacity: .85 }) : 0,
      P(z.f || z.rizos ? mechones(0, -138, 41, 64, 15, .17, r) : 'M0-206C34-204 42-150 32-104C22-74-22-74-32-104C-42-150-34-204 0-206Z', blanco),
      z.f ? pelitos([[-16, -158, 4, 20], [0, -148, 0, 24], [16, -158, -4, 20], [-22, -122, 6, 20], [8, -116, -2, 22], [22, -126, -5, 18]], mez(ck, '#57406e', .35)) : 0,
      P('M-44-106C-52-60-50-26-48-10H-8C-8-40-10-80-10-106Z', pelaje), P('M44-106C52-60 50-26 48-10H8C8-40 10-80 10-106Z', pelaje),
      L('M0-92V-16', linea, 3, { opacity: .35 }),
      [-28, 28].map(x => [E(x, -8, 26, 15, blanco), L(`M${x - 8}-4v8M${x + 8}-4v8`, linea, 2.6, { opacity: .5 })]),
      [-78, 78].map(x => [E(x, -7, 27, 14, z.lista || z.f ? blanco : pelaje), L(`M${x - 8}-3v7M${x + 8}-3v7`, linea, 2.6, { opacity: .45 })]),
      z.p ? [[-54, -52, 9], [52, -78, 8], [-36, -116, 7], [66, -32, 9], [34, -44, 6], [-76, -36, 7], [-26, -62, 6], [44, -140, 7], [-46, -160, 6]].map(([x, y, q]) => E(x, y, q, q * .82, D(z.p))) : 0
    ];
    const tumbado = () => [s('g', { transform: 'translate(36 24)' }, cola), P('M-112 0C-128-76-60-108 8-106C82-106 132-70 116 0Z', pelaje), P('M62 0C56-52 118-66 120-22C122 0 106 2 62 0Z', pelaje), L('M64-6C60-42 92-60 112-42', linea, 3, { opacity: .35 }), E(-66, -6, 34, 15, blanco), E(-4, -6, 34, 15, blanco)];
    const orejas = {
      caida: () => [-1, 1].map(q => P('M-56-62C-104-66-112-6-88 30C-62 28-54-8-48-36Z', orejaG, { transform: `scale(${q} 1)` })),
      larga: () => [-1, 1].map(q => P('M-54-64C-108-62-118 10-98 58C-66 62-56 6-46-32Z', orejaG, { transform: `scale(${q} 1)` })),
      punta: () => [-1, 1].map(q => s('g', { transform: `scale(${q} 1)` }, P('M-76-30C-84-84-80-120-68-134C-44-118-20-88-12-66Z', orejaG), P('M-65-46C-70-82-68-102-64-112C-48-98-34-82-28-68Z', D('#f0b3ab')))),
      grande: () => [-1, 1].map(q => s('g', { transform: `scale(${q} 1)` }, P('M-62-16C-110-62-126-112-112-142C-72-136-30-100-14-64Z', orejaG), P('M-64-36C-94-70-104-102-98-120C-70-112-42-88-32-68Z', D('#f5bcb0')))),
      rosa: () => [-1, 1].map(q => P('M-46-70C-88-92-112-64-98-38C-84-44-72-40-62-28Z', orejaG, { transform: `scale(${q} 1)` })),
      doblada: () => [-1, 1].map(q => s('g', { transform: `scale(${q} 1)` }, P('M-72-28C-88-84-76-116-60-122C-36-108-18-84-12-66Z', orejaG), P('M-60-122C-90-112-100-76-90-58C-76-70-60-86-46-106Z', mez(cm, '#000000', .2)))),
      mixta: () => [P('M-76-30C-84-84-80-120-68-134C-44-118-20-88-12-66Z', orejaG), P('M-65-46C-70-82-68-102-64-112C-48-98-34-82-28-68Z', D('#f0b3ab')), P('M56-62C104-66 112-6 88 30C62 28 54-8 48-36Z', pelaje)],
      rizo: () => [-1, 1].map(q => P(mechones(q * 76, -4, 30, 48, 12, .2, r), orejaG))
    };
    const delante = ['caida', 'larga', 'rosa', 'rizo', 'mixta'].includes(z.o);
    const hz = z.hocico || 1, iris = D(z.ojo || '#6b3d1f');
    const cara = () => [
      delante ? 0 : orejas[z.o](),
      P(z.f || z.rizos ? mechones(0, -6, 80, 70, 22, z.rizos ? .12 : .1, r) : 'M0-76C52-78 84-46 82-4C80 42 48 66 0 66C-48 66-80 42-82-4C-84-46-52-78 0-76Z', pelaje),
      z.rizos ? P(mechones(0, -72, 46, 36, 12, .2, r), pelaje) : 0,
      z.mascara ? P('M0-10C-10-44-52-50-62-22C-78 14-54 62 0 64C54 62 78 14 62-22C52-50 10-44 0-10Z', blanco) : 0,
      z.lista ? P('M-9-76C-5-50-9-26-22-8C-54 6-50 60 0 64C50 60 54 6 22-8C9-26 5-50 9-76Z', blanco) : 0,
      z.parche ? P('M14-44C44-60 74-36 70-6C64 18 26 16 16-4C10-18 8-34 14-44Z', cm, { opacity: .75 }) : 0,
      z.p ? [[-46, -50, 9], [22, -62, 7], [60, 18, 7], [-62, 16, 6]].map(([x, y, q]) => E(x, y, q, q * .85, D(z.p))) : 0,
      delante ? orejas[z.o]() : 0,
      z.papada ? [-1, 1].map(q => E(q * 27, 38, 32, 25, blanco)) : E(0, 30, 41 * hz, 31, z.morro ? D(z.morro) : blanco),
      L('M0 22V38M0 38Q-14 50-27 39M0 38Q14 50 27 39', mez(z.morro || z.k, '#1a0f2e', .72), 3.4),
      duerme ? 0 : P('M-11 43Q0 49 11 43Q12 64 0 65Q-12 64-11 43Z', '#f0747f'),
      P('M-17 9C-15-3 15-3 17 9C17 20 6 26 0 26C-6 26-17 20-17 9Z', '#211a2b'), E(-5, 7, 6, 3.4, '#ffffff', { opacity: .55 }),
      s('g', { class: duerme ? undefined : 'il-ojos' }, [-1, 1].map(q => duerme ? L(`M${q * 33 - 13}-12q13 11 26 0`, mez(linea, z.c === '#3a3743' || z.c === '#2f3140' ? '#ffffff' : '#1a0f2e', .6), 4.5) : [E(q * 33, -14, 15.5, 17.5, '#fffdf8'), C(q * 33 + mirar * .6, -12, 13, iris), C(q * 33 + mirar * .7, -12, 8.5, '#120c1c'), C(q * 33 + mirar * .6 - 4, -18, 4.6, '#ffffff'), C(q * 33 + mirar * .6 + 5, -7, 2.2, '#ffffff', { opacity: .8 }), L(`M${q * 33 - 15}-20Q${q * 33}-38 ${q * 33 + 15}-20`, mez(linea, '#1a0f2e', .4), 3.6), L(`M${q * 33 - 11}-${41 - q * 1}q11-8 22-1`, linea, 4.5, { opacity: .55 })])),
      C(-52, 20, 12, '#ff8f8f', { opacity: .3 }), C(52, 20, 12, '#ff8f8f', { opacity: .3 })
    ];
    const LLEVA = {
      bufanda: [() => [P('M-62-206C-40-178 40-178 62-206C70-188 62-172 46-166C16-156-16-156-46-166C-62-172-70-188-62-206Z', pelote(tela)), P('M22-168L50-172L62-96L30-92Z', pelote(tela)), L('M26-146L54-150M29-124L57-128', '#fff3d6', 6), L('M34-92v10M44-93v10M54-95v10', D(tela), 4)]],
      capa: [() => 0, 0, () => P('M-46-196C-110-130-134-50-128 2H128C134-50 110-130 46-196Z', V(mez(D(tela), '#ffffff', .15), D(tela), mez(D(tela), '#14082a', .5)))],
      lazo: [() => [C(0, -186, 9, ORO)], () => s('g', { transform: 'translate(46 -72)rotate(18)' }, P('M0 0C-16-26-44-26-40 0C-44 24-16 24 0 0ZM0 0C16-26 44-26 40 0C44 24 16 24 0 0Z', pelote(tela)), C(0, 0, 9, D(mez(tela, '#ffffff', .25))))],
      gafas: [() => 0, () => [[-33, 33].map(x => C(x, -13, 24, '#ffffff', { 'fill-opacity': .14, stroke: D(tela), 'stroke-width': 6 })), L('M-9-15Q0-21 9-15M-57-16L-76-22M57-16L76-22', D(tela), 6)]],
      gorro: [() => 0, () => [P('M-66-42C-62-112 62-112 66-42Z', pelote(tela)), L('M-34-90Q-40-66-40-48M0-98V-48M34-90Q40-66 40-48', '#fff', 3, { opacity: .35 }), R(-72, -58, 144, 23, D('#fff3e0'), 11), P(mechones(0, -106, 18, 17, 10, .25, r), '#fffaf0')]],
      boina: [() => 0, () => [P('M-64-50C-88-88-34-112 14-104C76-98 86-58 60-48C20-62-26-62-64-50Z', pelote(tela)), L('M6-104q2-10 9-12', D(tela), 6)]],
      corona: [() => 0, () => [P('M-44-60L-54-112L-24-88L0-122L24-88L54-112L44-60Q0-72-44-60Z', ORO), [[-54, -114], [0, -125], [54, -114]].map(([x, y]) => C(x, y, 6, '#fff3c0')), C(0, -82, 7, '#e2374a'), C(-25, -77, 5, '#3f9be8'), C(25, -77, 5, '#59bd84')]],
      mago: [() => 0, () => [E(0, -56, 82, 17, D('#4a3a9c')), P('M-50-60C-30-110-14-156 26-186C22-150 36-104 50-60Q0-46-50-60Z', pelote('#5f4cc0')), P('M-49-64Q0-50 49-64L46-78Q0-64-45-78Z', ORO), g(-8, -106, .7, P(estrellaD(15), '#ffe08a')), g(16, -140, .5, P(estrellaD(14), '#ffe08a'))]],
      pirata: [() => 0, () => [P('M-90-50C-72-112-30-122 0-122C30-122 72-112 90-50C50-74-50-74-90-50Z', pelote('#2c2540')), L('M-88-52C-50-76 50-76 88-52', ORO, 5), C(0, -98, 10, '#fff8ea'), L('M-14-82L14-90M14-82L-14-90', '#fff8ea', 4), C(33, -13, 21, '#231a30'), L('M14-22L-58-54M50-24L72-36', '#231a30', 4)]],
      explorador: [() => [P('M-50-192Q0-158 50-192L42-172Q0-144-42-172Z', D(tela))], () => [E(0, -52, 92, 19, D('#b58a52')), P('M-54-56C-52-116 52-116 54-56Q0-42-54-56Z', pelote('#cfa568')), P('M-55-60Q0-44 55-60L53-76Q0-60-53-76Z', D('#6b3d22'))]],
      chef: [() => [P('M-44-176Q0-154 44-176L50-42Q0-26-50-42Z', '#fffdf6', { opacity: .96 }), R(-20, -98, 40, 24, D(tela), 6)], () => [P('M-44-54V-86C-84-94-70-142-34-130C-22-160 24-160 34-130C72-142 84-94 44-86V-54Q0-66-44-54Z', grad('linear', [[0, '#ffffff'], [1, '#cfd6ea']], { x1: 0, y1: 0, x2: 1, y2: 1 })), L('M-44-70Q0-82 44-70', '#aab3cf', 3)]],
      mochila: [() => [L('M-40-198C-50-160-50-130-46-104M40-198C50-160 50-130 46-104', D(tela), 13), R(-52, -138, 12, 12, '#f2b63c', 2), R(40, -138, 12, 12, '#f2b63c', 2)], 0, () => R(-84, -196, 168, 128, pelote(tela), 32)],
      casco: [() => 0, () => b.lugar === 'ciudad' ? [P('M-76-44C-74-122 74-122 76-44C96-40 96-30 76-30H-76C-96-30-96-40-76-44Z', pelote('#e2374a')), P('M-10-104H10V-46H-10Z', ORO)] : [C(0, -18, 128, grad('radial', [[0, '#ffffff', 0], [.78, '#bfe8ff', .1], [1, '#e9f8ff', .55]]), { stroke: '#eef3fb', 'stroke-width': 7 }), L('M-88-76Q-64-110-26-118', '#ffffff', 10, { opacity: .8 }), P('M-62 94Q0 124 62 94L72 112Q0 142-72 112Z', pelote('#dfe5f2')), C(0, 122, 7, '#ff6b6b')]]
    };
    const lleva = LLEVA[b.lleva] || [];
    const perro = duerme
      ? [tumbado(), s('g', { transform: `translate(-34 -72)rotate(-5)scale(${kc * .95})` }, cara(), b.lleva !== 'casco' && lleva[1] ? lleva[1]() : 0)]
      : [lleva[2] ? lleva[2]() : 0, s('g', { transform: `scale(${w} ${h})` }, cuerpo(), P('M-50-196Q0-164 50-196L46-180Q0-148-46-180Z', D('#c43b4a')), C(0, -163, 10, ORO), lleva[0] ? lleva[0]() : 0), s('g', { transform: `translate(0 ${-252 * h + (h < 1 ? -14 * (1 - h) * 4 : 0)})rotate(${ladeo})scale(${kc * 1.12})` }, cara(), lleva[1] ? lleva[1]() : 0)];

    /* ---------- composición ---------- */
    const AIRE = ['estrella', 'luna', 'nube', 'globo', 'cometa', 'cohete', 'planeta', 'mariposa', 'pez', 'buho', 'pajaro'];
    const ap = W > H, cerca = pagina === 3 && b.lugar !== 'mar', k = ap ? H / 700 * (cerca ? 1.5 : pagina === 2 ? 1 : 1.2) : W / 600 * 1.2, pie = H * (ap ? (cerca ? 1.1 : .93) : .94), lado = zurdo ? -1 : 1;
    const cx = W / 2 - lado * W * (ap ? .13 : .1) + (pagina ? (r() - .5) * W * .05 : 0);
    const cosa = (COSAS[b.cosa] || COSAS.estrella)();
    const grande = ['ballena', 'dragon', 'tren', 'barco', 'muñeco', 'casa', 'cohete'].includes(b.cosa) ? 1.35 : 1.15;
    const aire = AIRE.includes(b.cosa) && !(b.cosa === 'pez' && !agua);
    const ox = cx + lado * W * (ap ? .29 : .335), oy = aire ? H * (ap ? .5 : .6) : (cerca ? H * .95 : pie + 6);
    const sombra = (x, y, rx) => E(x, y, rx, rx * .17, '#0a0620', { opacity: .34 });
    if (b.lugar === 'mar') add(g(cx, pie - 22 * k, k * 1.25, P('M-142-34H142C132 16 104 42 60 44H-60C-104 42-132 16-142-34Z', pelote('#a8623a')), L('M-138-18H138M-126 6H126', '#ffe9bb', 4, { opacity: .7 })));
    add(b.lugar === 'mar' ? 0 : sombra(cx, pie, 132 * k * w), s('g', { class: 'il-perro' }, g(cx, b.lugar === 'mar' ? pie - 58 * k : pie, k, perro)));
    if (b.lugar === 'mar') add(g(cx, pie - 22 * k, k * 1.25, P('M-142-34Q0-20 142-34C132 16 104 42 60 44H-60C-104 42-132 16-142-34Z', pelote('#a8623a')), L('M-140-24Q0-10 140-24M-126 8Q0 20 126 8', '#ffe9bb', 4, { opacity: .7 })), L(`M0 ${pie + 30 * k}q${W * .12}-20 ${W * .25} 0t${W * .25} 0t${W * .25} 0t${W * .26} 0`, '#ffffff', 7, { opacity: .55 }), R(0, pie + 32 * k, W, H, T('#1b6596')));
    add(aire ? 0 : sombra(ox, oy - 4, 54 * k * grande), s('g', { class: aire ? 'il-aire' : 'il-cosa' }, g(ox, oy, k * grande * (ap ? 1.1 : .95), cosa)));
    if (b.hora === 'l' && fuera[b.lugar]) for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * H; add(L(`M${x} ${y}l-6 24`, '#e6f1f2', 1.8, { opacity: .42 })); }
    if (noche && ['bosque', 'jardin', 'granja', 'montaña'].includes(b.lugar)) add(luciernagas(14));
    if (['bosque', 'jardin'].includes(b.lugar)) add(marco());
    // Luz general y viñeta
    add(R(0, 0, W, H, grad('radial', [[0, hora.luz, .2], [.6, hora.luz, 0]], { cx: zurdo ? .2 : .8, cy: .16, r: .8 })), R(0, 0, W, H, grad('radial', [[.55, '#0a0620', 0], [1, '#0a0620', .5]], { cx: .5, cy: .5, r: .78 })));
    return s('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true', focusable: 'false' }, defs, capas);
  };
})();
