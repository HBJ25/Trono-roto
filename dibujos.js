/* Ilustraciones SVG originales: vidrieras de los guardianes, emblemas y personajes. */
(function () {
  'use strict';
  let serie = 0;
  const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
  const c = (x, y, r, f, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
  const e = (x, y, rx, ry, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${o}/>`;
  const l = (d, w = 4, col = '#10151c') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;

  const COLOR = ['#d8483d', '#3b93d4', '#45a862', '#dfa32b'];
  const PLOMO = '#10151c';

  /* ---------- Emblemas de los cuatro tipos (24x24) ---------- */
  const EMBLEMA = [
    'M12 1l3 4v9h4v3h-5v5h-4v-5H5v-3h4V5z',
    'M2 8c4-5 7-5 10-2s6 3 10-1v5c-4 4-7 4-10 1S6 9 2 13zM2 16c4-5 7-5 10-2s6 3 10-1v5c-4 4-7 4-10 1s-6-2-10 2z',
    'M12 22C3 17 2 9 4 3c5 0 8 3 8 8 0-5 3-8 8-8 2 6 1 14-8 19z',
    'M12 1l9 3v8c0 5-4 9-9 11-5-2-9-6-9-11V4z'
  ];
  const emblema = t => `<svg class="emblema" viewBox="0 0 24 24" aria-hidden="true"><path d="${EMBLEMA[t]}" fill="currentColor"/></svg>`;

  /* ---------- Mascotas: una por tipo, para los ases (60x60) ---------- */
  const ojo = (x, y) => c(x, y, 2.6, PLOMO, 'stroke="none"');
  const MASCOTA = [
    /* zorro */ p('M8 8l14 10h16L52 8l-3 26-19 20L11 34z', '#e0633f') + p('M11 34l12-2 7 22zM49 34l-12-2-7 22z', '#f3e6d3') + ojo(22, 28) + ojo(38, 28) + c(30, 49, 3, PLOMO),
    /* pez */ p('M40 30L56 16v28z', '#2a6ea8') + e(27, 30, 21, 15, '#5fb2e6') + p('M22 16l10-9 6 12z', '#2a6ea8') + l('M30 20c5 6 5 14 0 20', 3) + ojo(16, 27),
    /* liebre */ p('M20 30C10 10 16 2 20 3s8 14 8 24zM40 30C50 10 44 2 40 3s-8 14-8 24z', '#8ccf9c') + c(30, 38, 17, '#b9e3c2') + ojo(23, 36) + ojo(37, 36) + p('M27 43h6l-3 4z', '#d8483d'),
    /* tortuga */ c(50, 35, 8, '#b7c77a') + p('M12 42h8v10h-8zM34 42h8v10h-8z', '#b7c77a') + p('M4 42C4 8 46 8 46 42z', '#dfa32b') + p('M16 42l3-14h12l3 14z', '#f0c766') + ojo(52, 33)
  ];
  const mascota = t => `<svg class="mascota" viewBox="0 0 60 60" aria-hidden="true"><g stroke="${PLOMO}" stroke-width="2.5" stroke-linejoin="round">${MASCOTA[t]}</g></svg>`;

  /* ---------- Guardianes (200x260) ---------- */
  const busto = (f, f2) => p('M18 260c2-52 32-72 82-72s80 20 82 72z', f) + p('M78 190l22 70 22-70z', f2);
  const cara = f => p('M66 92c0-30 68-30 68 0v36c0 26-18 44-34 44s-34-18-34-44z', f);
  const ojos = (y = 122, col = PLOMO) => e(86, y, 5, 4, col, 'stroke="none"') + e(114, y, 5, 4, col, 'stroke="none"');
  const nariz = l('M100 124l-5 16h8', 3);
  const GUARDIANES = [
    { tonos: ['#33576b', '#46758a'], d: () => /* Orlo: parche, barba y llaves */
      busto('#7b4a35', '#a86d48') + cara('#d9a27c') + p('M66 132c0 60 20 78 34 78s34-18 34-78c-12 18-56 18-68 0z', '#8c3f26') + l('M88 154h24') +
      p('M60 96c4-44 76-44 80 0z', '#5b6672') + e(86, 120, 13, 11, PLOMO) + l('M66 104l70 22') + e(114, 122, 5, 4, PLOMO) + l('M106 110l18-3') + nariz +
      c(158, 206, 17, 'none', 'stroke="#e7c15a" stroke-width="6"') + p('M152 222h8v28h-8zM160 234h9v6h-9zM160 244h12v6h-12z', '#e7c15a') },
    { tonos: ['#3f6b45', '#5c8d52'], d: () => /* Vesna: capucha y arco */
      busto('#2e5139', '#8a6a3c') + p('M100 34C50 50 46 120 58 196h84c12-76 8-146-42-162z', '#3f7550') + p('M70 112c4-38 56-38 60 0v22c0 24-16 40-30 40s-30-16-30-40z', '#c98d66') +
      p('M70 112c10-4 18-16 22-28 10 14 24 22 38 28-4-38-56-38-60 0z', '#4b2c20') + ojos(128) + l('M78 118l14 3M122 118l-14 3', 3) + l('M90 154q10 5 20 0', 3) +
      l('M168 60c34 50 34 120 0 176', 8, '#9c6a36') + l('M168 60v176', 2, '#eee3c8') + p('M112 144h62v5h-62z', '#eee3c8') + p('M112 138l-16 8 16 9z', '#b8c4cc') },
    { tonos: ['#7a5f2e', '#9b7d3d'], d: () => /* Brum: campana como casco */
      busto('#5a4a66', '#7d6a8c') + cara('#b87c58') + p('M70 138c10 12 50 12 60 0 4 30-10 44-30 44s-34-14-30-44z', '#d8d3c4') +
      p('M48 112c14-12 10-64 34-74 4-14 32-14 36 0 24 10 20 62 34 74z', '#d9a136') + p('M44 108h112v14H44z', '#f0c45c') + l('M72 92c4-20 6-34 14-42', 5, '#f8e2a0') +
      e(86, 134, 5, 4, PLOMO) + e(114, 134, 5, 4, PLOMO) + l('M92 160h16', 3) + l('M30 70q-14 16 0 34M170 70q14 16 0 34M18 60q-20 26 0 54M182 60q20 26 0 54', 4, '#f0c45c') },
    { tonos: ['#4d3f74', '#6a5896'], d: () => /* Sira: anteojos y matraz */
      p('M54 180C30 60 70 42 100 42s70 18 46 138z', '#c14f7a') + busto('#2f6d72', '#e5dcc6') + cara('#e8b995') + p('M64 104c4-44 68-44 72 0-24-2-40-10-48-22-4 12-12 20-24 22z', '#c14f7a') +
      c(84, 122, 14, '#8fe0d0') + c(116, 122, 14, '#8fe0d0') + l('M66 116h4M130 116h4') + c(84, 122, 4, PLOMO) + c(116, 122, 4, PLOMO) + l('M90 154q12 8 20-2', 3) +
      p('M150 176h20v24l18 38c3 8-2 14-10 14h-36c-8 0-13-6-10-14l18-38z', '#d9ece8') + p('M144 220h32l10 20c2 5-1 9-7 9h-38c-6 0-9-4-7-9z', '#78d35d') + c(160, 164, 5, '#78d35d') + c(168, 148, 4, '#78d35d') },
    { tonos: ['#56798a', '#86a9b5'], d: () => /* Gemelos de Sal: dos rostros de cristal */
      p('M6 260c0-50 22-66 56-66s48 16 48 66z', '#a9c9d2') + p('M90 260c0-50 14-66 48-66s56 16 56 66z', '#d7e6e6') +
      p('M30 116l12-40 24-18 24 20 8 40-12 48-22 20-24-22z', '#eef3ef') + p('M102 118l8-40 24-20 24 18 12 40-10 48-24 22-22-20z', '#bcd8de') +
      l('M42 76l24 22 24-20M66 98v30M110 78l24 20 24-22M134 98v30', 3) + p('M46 122l14 4-12 6zM84 122l-12 4 10 6zM116 122l12 4-10 6zM154 122l-14 4 12 6z', '#c3455a') + l('M54 154h22M124 154h22', 3) +
      p('M42 76l-6-26 18 16 12-32 10 30 16-14-2 28-24-20zM110 78l-2-28 16 14 10-30 12 32 18-16-6 26-24-18z', '#f7fbf8') },
    { tonos: ['#6b2f33', '#8f4340'], d: () => /* Dorvan: capucha cerrada y hacha */
      busto('#3a2b30', '#8f2f30') + p('M100 30c-40 24-50 80-46 160l46 22 46-22c4-80-6-136-46-160z', '#4a363d') + l('M100 30v60M72 178l28 12 28-12', 3) +
      p('M70 116l24 6-4 12-18-4zM130 116l-24 6 4 12 18-4z', '#f2b84b') + l('M86 160h28M90 154v12M100 154v12M110 154v12', 3) +
      p('M160 70h9v190h-9z', '#80562f') + p('M160 76c-22-4-34 4-38 26 10 18 22 24 38 22zM169 76c14-2 22 6 24 24-4 16-12 22-24 24z', '#b9c4cb') },
    { tonos: ['#2d5f63', '#3f8480'], d: () => /* Ixel: cuello alto y pergamino */
      p('M40 206L22 92l48 40h60l48-40-18 114z', '#d9b24c') + busto('#6d2f5c', '#e8dcc0') + cara('#8a5a3e') + p('M62 104c0-50 76-50 76 0-20-16-56-16-76 0z', '#1f2430') + c(100, 46, 22, '#1f2430') +
      l('M70 40l60 14M128 34L74 58', 4, '#e7c15a') + ojos(122) + l('M78 112q8-6 16 0M106 112q8-6 16 0', 3) + nariz + p('M90 152h20l-10 7z', '#c3455a') + c(66, 142, 5, '#5fd0c5') + c(134, 142, 5, '#5fd0c5') +
      p('M44 216h74v34H44z', '#f1e4c3') + e(44, 233, 7, 19, '#d6bf8d') + e(118, 233, 7, 19, '#d6bf8d') + l('M58 226h46M58 234h38M58 242h42', 2.5) },
    { tonos: ['#3c4668', '#58638c'], d: () => /* Maese Cuervo */
      busto('#20253a', '#343c5c') + p('M34 196l14-14 4 18 14-20 8 20 14-20 12 20 12-20 14 20 8-20 14 20 4-18 14 14-18 26H52z', '#e8e6da') +
      p('M58 178C44 84 66 46 108 48c34 2 46 34 40 64-4 24-12 48-14 66z', '#2a3150') + p('M66 66L48 44l26 6 4-22 18 22 14-20 6 24z', '#3d4772') +
      p('M112 92l74 34-72 14c-10-12-12-34-2-48z', '#d9a136') + l('M110 120l76 6', 3) + c(98, 98, 13, '#f1ead2') + c(101, 98, 6, '#b3261e') + l('M70 130q8 8 16 0M68 150q8 8 16 0M90 152q8 8 16 0', 3) },
    { tonos: ['#7d4a2a', '#a5683a'], d: () => /* Tarn: melena, bigote y aro */
      c(100, 112, 70, '#b5652b') + l('M100 42v20M50 62l16 16M150 62l-16 16M30 112h22M170 112h-22M50 162l16-14M150 162l-16-14', 4) + busto('#8d2e3b', '#e2c069') + cara('#c98d66') +
      p('M64 94l10-34 12 16 14-26 14 26 12-16 10 34z', '#e2c069') + ojos(120) + l('M76 110l18 4M124 110l-18 4') + nariz + p('M100 144c-10-8-30-4-40 12 14 2 30 4 40-4 10 8 26 6 40 4-10-16-30-20-40-12z', '#3b2118') + l('M92 162h16', 3) +
      c(44, 214, 26, 'none', 'stroke="#f08a35" stroke-width="7"') + p('M18 196l-4-18 12 10 4-18 10 16 8-16 6 18 12-8-4 18z', '#f5b942') },
    { tonos: ['#4b4f57', '#6c7078'], d: () => /* Dama de Ceniza: cabellera de brasas */
      p('M46 204C14 150 40 108 34 62c16 8 22 18 26 30 0-30 14-48 30-70 2 18 12 22 18 34 4-12 12-18 24-24-2 18 10 30 10 52 6-8 12-14 24-18-8 40 22 84-12 138z', '#d9542b') + p('M60 196c-20-36-4-70-2-96 10 4 12 10 16 18 2-26 12-36 22-50 6 14 14 18 18 30 6-6 10-8 16-10-2 34 26 70 8 108z', '#f2a03d') +
      busto('#3b3e46', '#8e9298') + cara('#a3847c') + p('M66 98c10-2 24-12 32-26 8 14 22 24 36 26 0-40-68-40-68 0z', '#2a2c33') + ojos(122) + l('M78 110l16 4M122 110l-16 4') + nariz + p('M90 152q10-5 20 0-10 9-20 0z', '#7a2430') +
      p('M40 214l22-12 14 14 24-8 24 8 14-14 22 12-20 18H60z', '#b9bcbf') + c(100, 222, 9, '#d9542b') },
    { tonos: ['#2c4f7c', '#3f6da0'], d: () => /* Hulda: yelmo, penacho, lanza y escudo */
      p('M172 40l12 30-8 14v176h-8V84l-8-14z', '#cfd8de') + busto('#6f8291', '#9fb1bd') + p('M96 60C88 10 40 14 30 60c20-14 34-10 48 8z', '#d8483d') + p('M58 180V96c0-54 84-54 84 0v84l-42 18z', '#a9bac5') +
      p('M92 46h16v70H92z', '#e7c15a') + p('M66 112h28v14H66zM106 112h28v14h-28z', PLOMO) + c(82, 119, 3, '#8fe0ff', 'stroke="none"') + c(118, 119, 3, '#8fe0ff', 'stroke="none"') + l('M100 126v62M76 146v22M86 148v26M114 148v26M124 146v22', 3) +
      p('M18 186l40-12 40 12v30c0 22-20 36-40 44-20-8-40-22-40-44z', '#2c4f7c') + p('M52 180h12v74l-6 4-6-4zM20 204h76v11H20z', '#e7c15a') },
    { tonos: ['#5a2a5e', '#84407c'], d: () => /* Aldra: corona rota y rostro vacío */
      p('M52 230C20 120 50 60 100 60s80 60 48 170z', '#e9e2d2') + busto('#8e1f3c', '#e7c15a') + p('M30 214l20-28 20 14 30-12 30 12 20-14 20 28-34 12H64z', '#f3eee2') + cara('#12131c') +
      l('M100 92l-8 22 14 14-10 20 8 18', 3, '#b48be0') + c(84, 112, 2, '#fff', 'stroke="none"') + c(118, 134, 2, '#fff', 'stroke="none"') + c(108, 104, 1.6, '#fff', 'stroke="none"') + c(80, 140, 1.6, '#fff', 'stroke="none"') +
      p('M58 92L46 40l24 18 14-36 12 40-6 10 8 18z', '#e7c15a') + p('M108 88l4-22 10-32 12 24 24-20-14 54z', '#e7c15a', 'transform="rotate(9 130 70)"') + c(72, 78, 5, '#d8483d') + c(128, 78, 5, '#3b93d4') }
  ];

  function guardian(n, clase = '') {
    const id = 'g' + (++serie), G = GUARDIANES[n], rayos = [];
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8 + .2, b = a + Math.PI / 8, P = t => `${(100 + 260 * Math.cos(t)).toFixed(1)} ${(118 + 260 * Math.sin(t)).toFixed(1)}`;
      rayos.push(p(`M100 118L${P(a)}L${P(b)}z`, G.tonos[i % 2]));
    }
    const arco = 'M6 254V100A94 94 0 0 1 194 100V254Z';
    return `<svg class="vidriera ${clase}" viewBox="0 0 200 260" role="img" aria-label="${Motor.NOMBRES[n]}"><defs><clipPath id="${id}"><path d="${arco}"/></clipPath>
      <linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
      <g clip-path="url(#${id})" stroke="${PLOMO}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${rayos.join('')}${c(100, 118, 84, G.tonos[1], 'fill-opacity=".6"')}${G.d()}
      <path d="${arco}" fill="url(#${id}l)" stroke="none"/></g><path d="${arco}" fill="none" stroke="#8792a0" stroke-width="8"/><path d="${arco}" fill="none" stroke="${PLOMO}" stroke-width="2"/></svg>`;
  }

  /* ---------- Personaje del jugador (120x120) ---------- */
  const PIEL = ['#f6d7bd', '#e8b995', '#c98d66', '#a06a47', '#70452d', '#4a2d20', '#9fc7a0', '#a7b4d8'];
  const PELO = ['#1f2028', '#4b2c20', '#8c4a26', '#d7a64a', '#b8412e', '#b5b8bb', '#f2efe6', '#3d7f86', '#7a4d9a'];
  const TELA = ['#a83a3a', '#2f6aa0', '#3c8052', '#c08a26', '#6d4587', '#39424f', '#d6d0c0'];
  const PARTES = {
    peinado: ['Rapado', 'Corto', 'Melena', 'Trenza', 'Cresta', 'Rizos', 'Moño'],
    ojos: ['Serenos', 'Alegres', 'Fieros', 'Cansados', 'Parche', 'Anteojos'],
    boca: ['Seria', 'Sonrisa', 'Risa', 'Mueca', 'Silbido'],
    barba: ['Ninguna', 'Perilla', 'Poblada', 'Bigote', 'Trenzada'],
    tocado: ['Nada', 'Capucha', 'Yelmo', 'Laurel', 'Sombrero de ala', 'Diadema', 'Cuernos'],
    ropa: ['Túnica', 'Armadura', 'Capa', 'Jubón'],
    marca: ['Ninguna', 'Cicatriz', 'Pecas', 'Pintura de guerra']
  };
  const COLORES = { piel: PIEL, pelo: PELO, tela: TELA, fondo: ['#3a5f73', '#73464b', '#4b6b4a', '#6b5a34', '#544a78', '#4a525e'] };
  const CLAVES = [...Object.keys(PARTES), ...Object.keys(COLORES)];
  const lista = k => PARTES[k] || COLORES[k];

  /* Los datos pueden venir de otro jugador: se reducen siempre a índices válidos. */
  function limpiar(a) {
    const r = {};
    for (const k of CLAVES) { const v = a && Number.isInteger(a[k]) ? a[k] : 0; r[k] = Math.abs(v) % lista(k).length; }
    return r;
  }
  function azar() {
    const r = {};
    for (const k of CLAVES) r[k] = Math.floor(Math.random() * lista(k).length);
    return r;
  }

  function personaje(datos) {
    const a = limpiar(datos), id = 'p' + (++serie), pi = PIEL[a.piel], pe = PELO[a.pelo], te = TELA[a.tela];
    const tapado = a.tocado === 1 || a.tocado === 2;
    const detras = [
      '', '', p('M30 100C20 30 40 18 60 18s40 12 30 82z', pe), p('M84 50c20 14 14 40 8 58l-12-4c4-18 4-34-4-44z', pe) + l('M84 72l14-3M84 86l13-2', 2),
      '', [[34, 40], [32, 56], [86, 40], [88, 56], [46, 26], [74, 26], [60, 22]].map(q => c(q[0], q[1], 12, pe)).join(''), c(60, 15, 10, pe)
    ][a.peinado];
    const delante = [
      '', p('M36 50c-2-34 50-34 48 0-6-10-14-14-24-14s-18 4-24 14z', pe), p('M36 54c-2-38 50-38 48 0-4-12-14-16-20-20-6 8-18 10-28 20z', pe), p('M36 52c-2-36 50-36 48 0-10-4-20-10-26-18-4 10-12 16-22 18z', pe),
      p('M52 42L48 14l10 6 6-12 5 13 8-3-6 24z', pe), p('M36 48q2-12 12-12 4-8 12-6 8-4 12 4 12 2 12 14-10-6-24-6t-24 6z', pe), p('M36 48c0-30 48-30 48 0-14-10-34-10-48 0z', pe)
    ][a.peinado];
    const o = (x, y = 58) => c(x, y, 3, PLOMO, 'stroke="none"');
    const ojosP = [
      o(50) + o(70), l('M45 59q5-6 10 0M65 59q5-6 10 0', 3), o(50) + o(70) + l('M43 51l12 4M77 51l-12 4', 3), o(50, 60) + o(70, 60) + l('M44 56h12M64 56h12', 3),
      o(50) + e(70, 58, 8, 7, PLOMO) + l('M38 46l46 18', 2.5), c(49, 58, 8, '#cfe9ee') + c(71, 58, 8, '#cfe9ee') + l('M57 58h6', 2.5) + o(49) + o(71)
    ][a.ojos];
    const bocaP = [
      l('M53 77h14', 3), l('M51 75q9 8 18 0', 3), p('M50 73h20q-2 12-10 12t-10-12z', '#7c2026'), l('M52 78q6-5 16 1', 3), e(60, 78, 4, 5, '#7c2026')
    ][a.boca];
    const barba = [
      '', p('M53 84h14l-7 14z', pe), p('M37 64c0 34 12 42 23 42s23-8 23-42c-6 8-12 6-23 6s-17 2-23-6z', pe), p('M60 69c-6-4-16-2-20 6 8 2 16 1 20-2 4 3 12 4 20 2-4-8-14-10-20-6z', pe),
      p('M39 68c2 26 12 30 21 30s19-4 21-30c-8 6-14 4-21 4s-13 2-21-4z', pe) + p('M54 94h12l-2 22h-8z', pe) + l('M53 102h14M54 109h12', 2.5, '#e7c15a')
    ][a.barba];
    const tocado = [
      '', p('M60 8C24 16 24 66 32 104l10-6c-8-30-8-56 18-58 26 2 26 28 18 58l10 6c8-38 8-88-28-96z', te), p('M34 54c-4-48 56-48 52 0l-12-6H46z', '#a9bac5') + p('M56 14h8v48l-4 6-4-6z', '#dfe6ea'),
      p('M36 46q-6-10 2-16 6 6 4 14zM46 36q-4-12 6-14 4 8 0 14zM84 46q6-10-2-16-6 6-4 14zM74 36q4-12-6-14-4 8 0 14z', '#6fae5c'), p('M42 40c0-30 36-30 36 0z', te) + e(60, 41, 40, 7, te) + p('M76 36q18-8 16-26-16 4-20 22z', '#e9e2d2'),
      p('M36 42l24-8 24 8v7l-24-8-24 8z', '#e7c15a') + p('M60 30l5 7-5 7-5-7z', '#5fd0c5'), p('M40 38C22 36 18 22 22 10c6 12 14 14 24 18zM80 38c18-2 22-16 18-28-6 12-14 14-24 18z', '#e5dcc6')
    ][a.tocado];
    const ropa = [
      p('M12 124c2-24 18-32 48-32s46 8 48 32z', te) + p('M50 92h20l-10 16z', pi), p('M12 124c2-24 18-32 48-32s46 8 48 32z', '#8d9daa') + p('M14 118q4-24 26-22l-4 26zM106 118q-4-24-26-22l4 26z', '#b9c7d0') + p('M54 94h12v30H54z', te),
      p('M6 124c0-30 22-36 54-36s54 6 54 36z', te) + p('M48 90h24l10 34H38z', '#e5dcc6') + c(60, 97, 5, '#e7c15a'), p('M12 124c2-24 18-32 48-32s46 8 48 32z', te) + l('M60 98v26', 3) + c(66, 106, 2.5, '#e7c15a') + c(66, 116, 2.5, '#e7c15a')
    ][a.ropa];
    const marca = ['', l('M72 48l6 20', 2.5, '#a83a3a'), [[44, 67], [48, 70], [52, 67], [68, 67], [72, 70], [76, 67]].map(q => c(q[0], q[1], 1.3, '#8a4b32', 'stroke="none"')).join(''), l('M41 67h13M66 67h13', 4, '#2f6aa0')][a.marca];
    return `<svg class="personaje" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="${id}"><path d="M4 4h112v62c0 28-26 44-56 52C30 110 4 94 4 66z"/></clipPath></defs>
      <g clip-path="url(#${id})" stroke="${PLOMO}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><rect width="120" height="120" fill="${COLORES.fondo[a.fondo]}"/>${p('M0 0h60L0 70zM120 120V40L70 120z', '#fff', 'fill-opacity=".1" stroke="none"')}
      ${tapado ? '' : detras}${p('M50 78h20v22H50z', pi)}${ropa}${c(36, 60, 5, pi)}${c(84, 60, 5, pi)}${p('M36 50c0-26 48-26 48 0v14c0 18-12 28-24 28S36 82 36 64z', pi)}${marca}${barba}${bocaP}${l('M60 60l-3 8h5', 2)}${a.tocado === 2 ? '' : delante}${ojosP}${tocado}</g>
      <path d="M4 4h112v62c0 28-26 44-56 52C30 110 4 94 4 66z" fill="none" stroke="#8792a0" stroke-width="4"/></svg>`;
  }

  window.Dibujos = { COLOR, PARTES, COLORES, emblema, mascota, guardian, personaje, limpiar, azar };
})();
