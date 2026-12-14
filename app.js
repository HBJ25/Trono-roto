(function () {
  'use strict';
  const $ = s => document.querySelector(s), M = Motor, D = Dibujos;
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const num = v => Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0;
  const MAX = 4;

  /* ---------- Datos guardados en este navegador ---------- */
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('tronoroto.' + k)) ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem('tronoroto.' + k, JSON.stringify(v)); } catch { /* modo privado */ } };
  let nombre = leer('nombre', ''), avatar = D.limpiar(leer('avatar', null) || D.azar());
  const stats = Object.assign({ partidas: 0, victorias: 0, guardianes: 0, lejos: 0, racha: 0, mejorRacha: 0, exactos: 0, golpe: 0, logros: [] }, leer('stats', {}));
  const LOGROS = [
    ['primera', 'Primer asalto', 'Termina una partida'],
    ['exacto', 'Corte limpio', 'Derriba a un guardián con un golpe exacto'],
    ['jauria', 'Jauría', 'Ataca con tres mascotas en una carta'],
    ['golpe', 'Rompemuros', 'Haz 30 de daño en un ataque'],
    ['noveno', 'Últimas puertas', 'Llega al noveno guardián'],
    ['victoria', 'El trono es vuestro', 'Gana una partida'],
    ['solo', 'Sin escolta', 'Gana en solitario'],
    ['mesa', 'Cuatro coronas', 'Gana con cuatro jugadores'],
    ['aire', 'Sin respirar', 'Gana sin gastar alientos'],
    ['cien', 'Centenar', 'Derriba 100 guardianes en total']
  ];

  /* ---------- Estado de pantalla ---------- */
  const S = { pantalla: 'inicio', pintada: '', anfitrion: false, solo: false, codigo: '', yo: '', arbitro: '', cortada: false, jugadores: [], vista: null, sel: new Set(), golpe: 0, ocupado: false };
  let sala = null, enlace = null, H = null;
  let copia = null, ronda = 0; /* última copia de la sala, y relevo en curso */
  const codigoURL = () => (location.hash.slice(1).toUpperCase().match(/^[A-Z]{4}$/) || [''])[0];
  const miFicha = () => ({ nombre: nombre.trim() || 'Viajero', avatar, victorias: stats.victorias });

  /* Secreto de esta pestaña: permite recuperar el sitio tras un corte. */
  let secreto = sessionStorage.getItem('tronoroto.secreto');
  if (!secreto) {
    secreto = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('tronoroto.secreto', secreto);
  }
  /* La copia de la sala solo lleva la huella: con ella nadie puede hacerse pasar por otro. */
  async function huella(t) {
    if (!crypto.subtle) return t;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  }
  let miHuella = '';
  const huellaLista = huella(secreto).then(h => { miHuella = h; });

  let relojAviso;
  function avisar(t) {
    const a = $('#aviso');
    a.textContent = t;
    a.classList.add('ver');
    clearTimeout(relojAviso);
    relojAviso = setTimeout(() => a.classList.remove('ver'), 4000);
  }

  /* ---------- Anfitrión (árbitro de la partida) ---------- */
  function nuevoJugador(f, conn, marca) {
    return {
      id: 'j' + (++H.cuenta), nombre: String(f && f.nombre || '').trim().slice(0, 16) || 'Viajero',
      avatar: D.limpiar(f && f.avatar), victorias: num(f && f.victorias), listo: false, conectado: true, conn, huella: marca, propio: !conn
    };
  }
  function mandar(j, m) {
    if (j.propio) recibir(structuredClone(m));
    else if (j.conn && j.conn.open) j.conn.send(m);
  }
  const difundir = m => H.jug.forEach(j => mandar(j, m));
  function publicar() {
    const jugadores = H.jug.map(j => ({ id: j.id, nombre: j.nombre, avatar: j.avatar, victorias: j.victorias, listo: j.listo, conectado: j.conectado }));
    const arbitro = (H.jug.find(j => j.propio) || {}).id || '';
    const copia = S.solo ? null : { arbitro, cuenta: H.cuenta, g: H.g, jug: jugadores.map((j, i) => ({ ...j, huella: H.jug[i].huella })) };
    for (const j of H.jug) mandar(j, { t: 'estado', yo: j.id, arbitro, jugadores, vista: H.g ? M.vista(H.g, j.id) : null, copia });
  }
  function atender(j, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'listo' && !H.g) { j.listo = !!m.v; publicar(); }
    else if (m.t === 'accion' && H.g) {
      const err = M.accion(H.g, j.id, m.a || {});
      if (err) mandar(j, { t: 'aviso', texto: err }); else publicar();
    } else if (m.t === 'chat') {
      const ahora = Date.now();
      if (ahora - (j.ultimo || 0) < 300) return;
      j.ultimo = ahora;
      const texto = String(m.texto || '').trim().slice(0, 160);
      if (texto) difundir({ t: 'chat', id: j.id, nombre: j.nombre, texto });
    } else if (m.t === 'adios') echar(j);
  }
  function echar(j) {
    if (!H || !H.jug.includes(j)) return;
    H.jug = H.jug.filter(x => x !== j);
    if (H.g) M.expulsar(H.g, j.id);
    if (j.conn) setTimeout(() => j.conn.close(), 200);
    publicar();
  }
  function llega(conn) {
    let j = null;
    const rechazar = texto => { conn.send({ t: 'rechazo', texto }); setTimeout(() => conn.close(), 500); };
    conn.on('data', async m => {
      if (!H) return;
      if (j) { if (j.conn === conn) atender(j, m); return; }
      if (!m || m.t !== 'hola' || typeof m.sec !== 'string') return;
      const marca = await huella(m.sec);
      if (!H || j) return;
      const antes = H.jug.find(x => !x.propio && x.huella === marca);
      if (antes) {
        const vieja = antes.conn;
        j = antes; j.conn = conn; j.conectado = true;
        if (vieja) {
          if (vieja.open) vieja.send({ t: 'rechazo', texto: 'Has abierto la partida en otra pestaña.' });
          setTimeout(() => vieja.close(), 200);
        }
      } else if (H.g) return rechazar('La partida ya ha empezado.');
      else if (H.jug.length >= MAX) return rechazar('La sala está llena.');
      else H.jug.push(j = nuevoJugador(m.ficha, conn, marca));
      publicar();
    });
    conn.on('close', () => {
      if (!H || !j || j.conn !== conn || !H.jug.includes(j)) return;
      if (H.g) { j.conectado = false; publicar(); } else echar(j);
    });
  }
  function empezar() {
    H.g = M.crear(H.jug);
    publicar();
  }

  /* ---------- Mensajes que llegan a cada jugador ---------- */
  function recibir(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'aviso') return avisar(m.texto);
    if (m.t === 'rechazo') { salir(true); return avisar(m.texto); }
    if (m.t === 'chat') return nuevoChat(m);
    if (m.t !== 'estado') return;
    const antes = S.vista, v = m.vista;
    copia = m.copia || null;
    S.yo = m.yo; S.arbitro = m.arbitro; S.cortada = false; S.jugadores = m.jugadores; S.vista = v;
    S.pantalla = v ? 'juego' : 'sala';
    if (v) {
      if (!antes || antes.partida !== v.partida) { S.sel.clear(); S.golpe = 0; }
      S.sel = new Set([...S.sel].filter(id => v.mano.includes(id)));
      if (v.fase === 'fin') apuntar(v);
    }
    pintar();
  }
  const pedir = m => {
    if (S.cortada) avisar('Espera un momento: se está recuperando la sala.');
    else if (S.anfitrion) atender(H.jug.find(j => j.propio), m);
    else if (enlace) enlace.enviar(m);
  };

  function apuntar(v) {
    if (S.apuntada === v.partida || !v.mios) return;
    S.apuntada = v.partida;
    const gana = v.resultado === 'victoria', n = v.jugadores.length;
    stats.partidas++;
    stats.guardianes += v.actual;
    stats.lejos = Math.max(stats.lejos, v.actual);
    stats.victorias += gana ? 1 : 0;
    stats.racha = gana ? stats.racha + 1 : 0;
    stats.mejorRacha = Math.max(stats.mejorRacha, stats.racha);
    stats.exactos += v.mios.exactos;
    stats.golpe = Math.max(stats.golpe, v.mios.golpe);
    const cumple = {
      primera: true, exacto: v.mios.exactos > 0, jauria: v.mios.mascotas >= 3, golpe: v.mios.golpe >= 30, noveno: v.actual >= 8,
      victoria: gana, solo: gana && n === 1, mesa: gana && n === 4, aire: gana && v.alientos === M.ALIENTOS, cien: stats.guardianes >= 100
    };
    const nuevos = LOGROS.filter(l => cumple[l[0]] && !stats.logros.includes(l[0]));
    stats.logros.push(...nuevos.map(l => l[0]));
    guardar('stats', stats);
    if (nuevos.length) avisar('Logro conseguido: ' + nuevos.map(l => l[1]).join(', '));
  }

  /* ---------- Entrar y salir ---------- */
  async function intentar(f) {
    if (S.ocupado) return;
    S.ocupado = true;
    pintar();
    try { await f(); } catch (e) { salir(true); avisar(e.message); }
    S.ocupado = false;
    pintar();
  }
  function montar(solo) {
    H = { cuenta: 0, jug: [], g: null };
    S.anfitrion = true;
    S.solo = solo;
    H.jug.push(nuevoJugador(miFicha(), null, miHuella));
  }
  const crearSala = () => intentar(async () => {
    await huellaLista;
    sala = await Red.crearSala(llega, perderSala);
    montar(false);
    S.codigo = sala.codigo;
    history.replaceState(null, '', '#' + S.codigo);
    publicar();
  });
  const unirse = codigo => intentar(async () => {
    if (!/^[A-Z]{4}$/.test(codigo)) throw new Error('El código tiene cuatro letras.');
    S.anfitrion = S.solo = false;
    S.codigo = codigo;
    await entrar(codigo);
    history.replaceState(null, '', '#' + codigo);
  });
  async function entrar(codigo) {
    const e = await Red.unirse(codigo, recibir, relevar);
    enlace = e;
    e.enviar({ t: 'hola', sec: secreto, ficha: miFicha() });
  }

  /* ---------- Relevo: la sala sigue aunque se vaya quien la lleva ----------
     Solo un navegador puede tener el código de la sala, así que no puede haber dos árbitros.
     El primero de la lista intenta quedárselo; los demás entran y, si nadie lo coge, prueban por orden. */
  async function relevar() {
    const c = copia, codigo = S.codigo, yo = S.yo, esta = ++ronda, inicio = Date.now();
    enlace = null;
    if (!c) return cortar(codigo);
    S.cortada = true;
    pintar();
    const orden = c.jug.filter(j => j.conectado && j.id !== c.arbitro).findIndex(j => j.id === yo);
    const turno = (orden < 0 ? 3 : orden) * 8000;
    while (Date.now() - inicio < 120000) {
      if (Date.now() - inicio >= turno) {
        const s = await Red.crearSala(llega, perderSala, codigo).catch(() => null);
        if (esta !== ronda) { if (s) s.cerrar(); return; }
        if (s) return heredar(s, c, yo);
      }
      try {
        const e = await Red.unirse(codigo, recibir, relevar, 8000);
        if (esta !== ronda) return e.cerrar();
        enlace = e;
        return e.enviar({ t: 'hola', sec: secreto, ficha: miFicha() });
      } catch { /* todavía no hay nadie al otro lado */ }
      await new Promise(ok => setTimeout(ok, 700));
      if (esta !== ronda) return;
    }
    cortar(codigo);
  }
  function cortar(codigo) {
    salir(true);
    history.replaceState(null, '', '#' + codigo);
    pintar();
    avisar('Se ha cortado la conexión con la sala. Puedes intentar volver a entrar.');
  }
  function heredar(s, c, yo) {
    sala = s;
    S.anfitrion = true;
    const jug = c.jug.filter(j => c.g || j.id !== c.arbitro);
    H = { cuenta: c.cuenta, g: c.g, jug: jug.map(j => ({ ...j, avatar: D.limpiar(j.avatar), propio: j.id === yo, conectado: j.id === yo, conn: null })) };
    publicar();
    avisar('Ahora la sala la llevas tú. La partida sigue donde estaba.');
    /* En la sala de espera, quien no vuelva en un rato pierde el sitio. */
    const mia = H;
    if (!c.g) setTimeout(() => { if (H === mia && !H.g) H.jug.filter(j => !j.conectado).forEach(echar); }, 25000);
  }
  /* Otro se quedó la sala mientras este navegador estaba sin conexión: vuelve como uno más. */
  function perderSala() {
    if (!H) return;
    if (sala) sala.cerrar();
    sala = H = null;
    S.anfitrion = false;
    relevar();
  }
  function salir(callado) {
    if (enlace) { if (!callado) enlace.enviar({ t: 'adios' }); enlace.cerrar(); }
    if (sala) {
      if (!callado && H) echar(H.jug.find(j => j.propio)); /* los demás reciben la copia sin mí */
      sala.cerrar();
    }
    ronda++;
    enlace = sala = H = copia = null;
    Object.assign(S, { pantalla: 'inicio', cortada: false, arbitro: '', anfitrion: false, solo: false, codigo: '', vista: null, jugadores: [] });
    S.sel.clear();
    $('#chat-lista').textContent = $('#chat-nuevos').textContent = '';
    history.replaceState(null, '', location.pathname + location.search);
    pintar();
  }

  /* ---------- Pantallas ---------- */
  const LOGO = '<span class="logo">Trono <i>Roto</i></span>';
  const ETIQ = { peinado: 'Peinado', ojos: 'Ojos', boca: 'Boca', barba: 'Barba', tocado: 'Cabeza', ropa: 'Ropa', marca: 'Marca', piel: 'Piel', pelo: 'Pelo', tela: 'Tela', fondo: 'Escudo' };
  const EFECTOS = ['el daño se dobla', 'esas cartas vuelven del descarte al mazo', 'el grupo roba esas cartas, repartidas de una en una', 'baja el ataque del guardián todo el combate'];

  const NORMAS = `<details class="panel normas"><summary>Normas</summary>
    <p>Sois un grupo contra doce guardianes. Ganáis o perdéis todos juntos.</p>
    <ol><li><b>Ataca</b> con cartas: su suma es el daño. Si el guardián cae, sigues atacando tú.</li>
    <li><b>Defiéndete</b> si sigue en pie: descarta cartas que sumen al menos su ataque. Si no llegas, toma aliento o dale a <b>Morir</b>: si muere uno, se acaba la partida para todos.</li>
    <li>El turno pasa al siguiente. En grupo también puedes pasar sin atacar, pero te defiendes igual.</li></ol>
    <p>Puedes jugar una carta, varias del mismo valor, o una carta con todos los ases que quieras. Los ases son <b>mascotas</b>: suman 1 y añaden su tipo.</p>
    <ul class="tipos">${EFECTOS.map((t, i) => `<li style="color:${D.COLOR[i]}">${D.emblema(i)}<span><b>${M.TIPOS[i]}</b>: ${t}</span></li>`).join('')}</ul>
    <p>Cada guardián anula el poder de su tipo, pero no el daño. Si lo dejas justo a 0 de vida, el <b>golpe exacto</b> lo añade a tu mano como carta de su tipo: al atacar suma su ataque y al defender cubre su vida. Dos veces por partida, el grupo puede <b>tomar aliento</b> y cambiar una mano entera.</p>
    <table><tr><th>Guardianes</th><th>Vida</th><th>Ataque</th></tr><tr><td>1 a 4</td><td>20</td><td>10</td></tr><tr><td>5 a 8</td><td>30</td><td>15</td></tr><tr><td>9 a 12</td><td>40</td><td>20</td></tr></table></details>`;

  function inicio() {
    const cod = codigoURL(), off = S.ocupado ? 'disabled' : '';
    const dato = (v, t) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
    return `<header class="portada"><div class="friso" aria-hidden="true">${[3, 6, 11, 8, 10].map(n => D.guardian(n)).join('')}</div>
      <h1>${LOGO}</h1><p>Doce guardianes, una baraja y hasta cuatro amigos. O cae el trono, o caéis todos.</p></header>
      <div class="dos"><div>
      <section class="panel entrar"><label for="nombre">Tu nombre</label><input id="nombre" maxlength="16" autocomplete="off" placeholder="Viajero" value="${esc(nombre)}">
        ${cod ? `<button class="pri" data-a="unir" data-c="${cod}" ${off}>${S.ocupado ? 'Conectando…' : 'Unirme a la sala ' + cod}</button>` : ''}
        <div class="fila"><button class="${cod ? '' : 'pri'}" data-a="crear" ${off}>${S.ocupado && !cod ? 'Conectando…' : 'Crear sala'}</button><button data-a="solo" ${off}>Jugar solo</button></div>
        <form class="fila"><input id="codigo" maxlength="4" autocomplete="off" aria-label="Código de sala" placeholder="Código"><button ${off}>Unirme</button></form></section>
      <section class="panel"><h2>Tus campañas</h2><dl class="datos">${dato(stats.victorias, 'victorias')}${dato(stats.partidas, 'partidas')}${dato(stats.lejos, 'más derribados')}${dato(stats.mejorRacha, 'mejor racha')}${dato(stats.exactos, 'golpes exactos')}${dato(stats.golpe, 'mayor golpe')}</dl>
        <details><summary>Logros: ${stats.logros.length} de ${LOGROS.length}</summary><ul class="logros">${LOGROS.map(l => `<li class="${stats.logros.includes(l[0]) ? 'si' : ''}"><b>${l[1]}</b>: ${l[2]}</li>`).join('')}</ul></details>
        <p class="nota">Se guardan solo en este navegador.</p></section>${NORMAS}</div>
      <section class="panel" id="editor">${editor()}</section></div>`;
  }
  function editor() {
    const parte = k => `<div class="parte"><span>${ETIQ[k]}</span><button data-a="parte" data-k="${k}" data-d="-1" aria-label="${ETIQ[k]}: anterior">‹</button><output>${D.PARTES[k][avatar[k]]}</output><button data-a="parte" data-k="${k}" data-d="1" aria-label="${ETIQ[k]}: siguiente">›</button></div>`;
    const color = k => `<div class="parte color"><span>${ETIQ[k]}</span><div>${D.COLORES[k].map((c, i) => `<button data-a="color" data-k="${k}" data-i="${i}" style="background:${c}" aria-label="${ETIQ[k]}, color ${i + 1}" aria-pressed="${avatar[k] === i}"></button>`).join('')}</div></div>`;
    return `<h2>Tu personaje</h2><div class="retrato">${D.personaje(avatar)}<button data-a="azar">Al azar</button></div>${Object.keys(D.PARTES).map(parte).join('')}${Object.keys(D.COLORES).map(color).join('')}`;
  }

  const barra = medio => `<header class="barra">${LOGO}${medio}<button data-a="salir">Salir</button></header>${S.cortada ? '<p class="corte" role="status">Se ha perdido la conexión. Recuperando la sala…</p>' : ''}`;
  const quienLleva = () => esc((S.jugadores.find(j => j.id === S.arbitro) || {}).nombre || 'Quien lleva la sala');

  function vestibulo() {
    const yo = S.jugadores.find(j => j.id === S.yo) || {}, todos = S.jugadores.every(j => j.listo);
    const sillas = Array.from({ length: MAX }, (_, i) => {
      const j = S.jugadores[i];
      if (!j) return '<li class="silla vacia"><span>Sitio libre</span></li>';
      return `<li class="silla ${j.listo ? 'listo' : ''}">${D.personaje(j.avatar)}<b>${esc(j.nombre)}${j.id === S.yo ? ' (tú)' : ''}</b><span>Victorias: ${num(j.victorias)}</span><em>${j.listo ? 'Listo' : 'Preparándose'}</em></li>`;
    }).join('');
    const nota = !S.anfitrion ? `${quienLleva()} dará comienzo a la partida.`
      : (todos ? 'Todo a punto.' : 'Podrás empezar cuando todos estén listos.') + ' Si te vas, otro jugador se queda con la sala.';
    return barra('') + `<section class="vestibulo"><p>Código de la sala</p><strong class="codigo">${S.codigo}</strong><button data-a="copiar">Copiar enlace</button><ul class="sillas">${sillas}</ul>
      <div class="fila centro"><button class="${yo.listo ? '' : 'pri'}" data-a="listo">${yo.listo ? 'Aún no' : 'Estoy listo'}</button>${S.anfitrion ? `<button class="pri" data-a="empezar" ${todos ? '' : 'disabled'}>Empezar</button>` : ''}</div>
      <p class="nota">${nota}</p></section>${NORMAS}`;
  }

  function cartaHTML(id, activa) {
    const c = M.carta(id), t = M.TIPOS[c.tipo];
    if (c.jefe >= 0) return `<button class="carta jefe" style="--c:${D.COLOR[c.tipo]}" data-a="carta" data-id="${id}" aria-pressed="${S.sel.has(id)}" title="${M.NOMBRES[c.jefe]}: ataca con ${c.valor}, defiende ${c.aguante}" aria-label="${M.NOMBRES[c.jefe]}, ${t}: ataca con ${c.valor}, defiende ${c.aguante}" ${activa ? '' : 'disabled'}>
      <span class="valor">${c.valor}</span><span class="aguante">♥${c.aguante}</span>${D.guardian(c.jefe)}<span class="tipo">${t}</span></button>`;
    return `<button class="carta" style="--c:${D.COLOR[c.tipo]}" data-a="carta" data-id="${id}" aria-pressed="${S.sel.has(id)}" aria-label="${c.valor === 1 ? 'As' : c.valor} de ${t}" ${activa ? '' : 'disabled'}>
      <span class="valor">${c.valor}</span>${c.valor === 1 ? D.mascota(c.tipo) : D.emblema(c.tipo)}<span class="tipo">${t}</span></button>`;
  }

  /* Texto de ayuda y botones según el momento de la partida. */
  function mandos(v, jefe, mio) {
    if (v.fase === 'fin') return ['', ''];
    if (!mio) {
      const t = v.jugadores.find(j => j.id === v.turno);
      return [`Turno de ${esc(t.nombre)}: ${v.fase === 'ataque' ? 'prepara su ataque' : 'se defiende'}.`, ''];
    }
    const sel = [...S.sel], r = M.calcular(sel, jefe.tipo), vale = M.jugadaValida(sel);
    const aliento = `<button data-a="aliento" ${v.alientos ? '' : 'disabled'} title="Descarta tu mano y roba otra">Tomar aliento (${v.alientos})</button>`;
    if (v.puedeMorir) {
      const mal = v.fase === 'defensa' ? `Te ataca con <b>${v.ataque}</b> y tu mano solo cubre ${M.aguante(v.mano)}.` : 'No te quedan cartas.';
      return [`${mal} ${v.alientos ? 'Toma aliento o muere.' : 'No tienes salida.'}`, `${v.alientos ? aliento : ''}<button class="morir" data-a="morir">Morir</button>`];
    }
    if (v.fase === 'defensa')
      return [`Te ataca con <b>${v.ataque}</b>: llevas ${M.aguante(sel)}.`, `<button class="pri" data-a="defender" ${M.aguante(sel) >= v.ataque ? '' : 'disabled'}>Defenderme</button>${aliento}`];
    const ex = [`<b>${r.dano} de daño</b>`];
    if (r.tipos.has(3)) ex.push(`su ataque baja a ${Math.max(0, v.ataque - r.total)}`);
    if (r.tipos.has(2)) ex.push(`roba hasta ${r.total}`);
    if (r.tipos.has(1)) ex.push(`vuelven hasta ${r.total}`);
    if (r.anulado) ex.push(`${M.TIPOS[jefe.tipo]} anulado`);
    if (r.dano === v.vida) ex.push('¡golpe exacto, te lo quedas!');
    return [
      !sel.length ? 'Te toca: elige cartas para atacar.' : vale ? ex.join(' · ') : 'Esas cartas no combinan: mismo valor, o una carta con ases.',
      `<button class="pri" data-a="atacar" ${vale ? '' : 'disabled'}>Atacar</button>${v.puedePasar ? '<button data-a="pasar">Pasar</button>' : ''}${aliento}`
    ];
  }

  function juego() {
    const v = S.vista, fin = v.fase === 'fin', n = Math.min(v.actual, 11), jefe = v.jefes[n], mio = !fin && v.turno === S.yo;
    const [guia, botones] = mandos(v, jefe, mio), vida = Math.max(0, v.vida);
    const mano = v.mano.slice().sort((a, b) => a - b);
    const grupo = v.jugadores.map(x => {
      const j = S.jugadores.find(q => q.id === x.id);
      if (!j) return '';
      return `<li class="${!fin && v.turno === j.id ? 'turno' : ''} ${j.conectado ? '' : 'fuera'}" data-j="${j.id}">${D.personaje(j.avatar)}<div><b>${esc(j.nombre)}${j.id === S.yo ? ' (tú)' : ''}</b><span>${j.conectado ? 'Cartas: ' + x.cartas : 'Sin conexión'}</span>
        ${!j.conectado && S.anfitrion ? `<button data-a="echar" data-id="${j.id}">Seguir sin ${esc(j.nombre)}</button>` : ''}</div></li>`;
    }).join('');
    const golpe = v.golpe && v.golpe.n > S.golpe ? v.golpe : null;
    if (golpe) S.golpe = golpe.n;
    const camino = v.jefes.map((j, i) => `<li class="${i < v.actual ? 'caido' : i === v.actual ? 'ahora' : ''}" style="--c:${D.COLOR[j.tipo]}" title="${j.nombre}, inmune a ${M.TIPOS[j.tipo]}">${D.emblema(j.tipo)}</li>`).join('');
    const final = `<section class="final ${v.resultado}"><h2>${v.resultado === 'victoria' ? 'El trono es vuestro' : 'Habéis caído ante el trono'}</h2><p>${esc(v.motivo)} Guardianes derribados: ${v.actual} de 12.</p>
      <div class="fila centro">${S.anfitrion ? `<button class="pri" data-a="otra">${S.solo ? 'Otra partida' : 'Volver a la sala'}</button>` : `<span>${quienLleva()} puede abrir otra partida.</span>`}<button data-a="salir">Ir al menú</button></div></section>`;
    return barra(`<ol class="camino" aria-label="Guardián ${n + 1} de 12">${camino}</ol>${S.solo ? '' : `<span class="sala-c">Sala ${S.codigo}</span>`}`) +
      `<div class="mesa"><ul class="grupo">${grupo}</ul>
      <section class="duelo ${golpe ? 'tocado' : ''}">${golpe ? `<span class="dano" aria-hidden="true">−${golpe.dano}</span>` : ''}${D.guardian(n, v.actual > 11 ? 'vencido' : '')}
        <div class="ficha"><h2>${jefe.nombre}</h2><p style="color:${D.COLOR[jefe.tipo]}">${D.emblema(jefe.tipo)} Inmune a ${M.TIPOS[jefe.tipo]}</p>
        <div class="vida"><i style="width:${100 * vida / jefe.vida}%"></i><span>Vida ${vida} / ${jefe.vida}</span></div>
        <dl class="cifras"><div><dt>Ataque</dt><dd>${v.ataque}</dd></div><div><dt>Mazo</dt><dd>${v.mazo}</dd></div><div><dt>Descarte</dt><dd>${v.descarte}</dd></div></dl></div></section>
      <ol class="cronica" aria-label="Crónica">${v.registro.slice(-9).map(x => `<li class="${x.clase}">${esc(x.texto)}</li>`).join('')}</ol></div>` +
      (fin ? final : `<section class="mano ${mio ? 'mia' : ''}"><div class="guia"><p aria-live="polite">${guia}</p><div class="fila">${botones}</div></div><div class="cartas">${mano.map(id => cartaHTML(id, mio)).join('')}</div></section>`);
  }

  function pintar() {
    const f = document.activeElement && document.activeElement.dataset, misma = S.pintada === S.pantalla;
    const marca = f && f.a ? `[data-a="${f.a}"]${f.id ? `[data-id="${f.id}"]` : ''}` : '';
    const abiertos = [...document.querySelectorAll('#app details')].map(d => d.open), escrito = $('#codigo') ? $('#codigo').value : '';
    $('#app').className = S.pantalla;
    $('#app').innerHTML = { inicio, sala: vestibulo, juego }[S.pantalla]();
    if (misma) {
      document.querySelectorAll('#app details').forEach((d, i) => { d.open = !!abiertos[i]; });
      const e = marca && $('#app ' + marca);
      if (e) e.focus({ preventScroll: true });
    } else scrollTo(0, 0);
    if ($('#codigo')) $('#codigo').value = escrito;
    S.pintada = S.pantalla;
    $('#chat').hidden = S.pantalla === 'inicio' || S.solo;
  }

  /* ---------- Botones ---------- */
  const actuar = tipo => () => {
    const cartas = [...S.sel];
    if (tipo === 'aliento' || tipo === 'pasar') S.sel.clear();
    pedir({ t: 'accion', a: { tipo, cartas } });
  };
  function cambiarEditor(sel) {
    guardar('avatar', avatar);
    $('#editor').innerHTML = editor();
    $('#editor ' + sel).focus({ preventScroll: true });
  }
  const acciones = {
    solo: () => { montar(true); empezar(); },
    crear: crearSala,
    unir: b => unirse(b.dataset.c),
    salir: () => {
      if (S.pantalla !== 'juego' || S.vista.fase === 'fin' || confirm('¿Abandonar la partida?')) salir();
    },
    azar: () => { avatar = D.azar(); cambiarEditor('[data-a="azar"]'); },
    parte: b => {
      const { k, d } = b.dataset, n = D.PARTES[k].length;
      avatar[k] = (avatar[k] + Number(d) + n) % n;
      cambiarEditor(`[data-k="${k}"][data-d="${d}"]`);
    },
    color: b => { const { k, i } = b.dataset; avatar[k] = Number(i); cambiarEditor(`[data-k="${k}"][data-i="${i}"]`); },
    copiar: async () => {
      const local = /^(localhost|127\.)/.test(location.hostname) || location.protocol === 'file:';
      try {
        await navigator.clipboard.writeText(location.href.split('#')[0] + '#' + S.codigo);
        avisar(local ? 'Enlace copiado, pero solo funciona en este ordenador.' : 'Enlace copiado.');
      } catch { avisar('No se ha podido copiar. El código es ' + S.codigo + '.'); }
    },
    listo: () => pedir({ t: 'listo', v: !(S.jugadores.find(j => j.id === S.yo) || {}).listo }),
    empezar: () => { if (H && !H.g && H.jug.every(j => j.listo)) empezar(); },
    otra: () => {
      if (S.solo) return empezar();
      H.jug = H.jug.filter(j => j.conectado);
      H.jug.forEach(j => { j.listo = false; });
      H.g = null;
      publicar();
    },
    echar: b => { const j = H && H.jug.find(x => x.id === b.dataset.id); if (j) echar(j); },
    carta: b => { const id = Number(b.dataset.id); if (!S.sel.delete(id)) S.sel.add(id); pintar(); },
    atacar: actuar('atacar'), defender: actuar('defender'), pasar: actuar('pasar'), aliento: actuar('aliento'), morir: actuar('morir')
  };
  $('#app').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) acciones[b.dataset.a](b); });
  $('#app').addEventListener('input', e => { if (e.target.id === 'nombre') { nombre = e.target.value; guardar('nombre', nombre); } });
  $('#app').addEventListener('submit', e => { e.preventDefault(); unirse($('#codigo').value.trim().toUpperCase()); });

  /* ---------- Chat ---------- */
  const RAPIDOS = ['¡Buen golpe!', 'Necesito cartas', 'Yo aguanto', 'Guarda el Escudo', 'Estoy en las últimas', '¡Por los pelos!'];
  let sinLeer = 0;
  const decir = texto => pedir({ t: 'chat', texto });
  $('#chat-rapidos').innerHTML = RAPIDOS.map(t => `<button type="button">${t}</button>`).join('');
  $('#chat-rapidos').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') decir(e.target.textContent); });
  $('#chat-form').addEventListener('submit', e => {
    e.preventDefault();
    const c = $('#chat-texto');
    if (c.value.trim()) decir(c.value);
    c.value = '';
  });
  $('#chat-abrir').addEventListener('click', () => {
    const c = $('#chat-cuerpo');
    c.hidden = !c.hidden;
    $('#chat-abrir').setAttribute('aria-expanded', String(!c.hidden));
    if (!c.hidden) { sinLeer = 0; $('#chat-nuevos').textContent = ''; $('#chat-lista').scrollTop = 1e6; }
  });
  function nuevoChat(m) {
    const li = document.createElement('li'), b = document.createElement('b'), ol = $('#chat-lista');
    b.textContent = m.nombre + ': ';
    li.append(b, String(m.texto));
    ol.append(li);
    while (ol.children.length > 80) ol.firstChild.remove();
    ol.scrollTop = 1e6;
    if ($('#chat-cuerpo').hidden) $('#chat-nuevos').textContent = ++sinLeer;
    const ficha = $(`[data-j="${CSS.escape(m.id)}"]`);
    if (!ficha) return;
    ficha.querySelectorAll('q').forEach(x => x.remove());
    const q = document.createElement('q');
    q.textContent = m.texto;
    ficha.append(q);
    setTimeout(() => q.remove(), 4000);
  }

  addEventListener('hashchange', () => { if (S.pantalla === 'inicio') pintar(); });
  pintar();
})();
