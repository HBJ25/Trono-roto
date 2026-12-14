/* Reglas de Trono Roto para 1-4 jugadores. Sin nada de pantalla ni de red. */
(function (raiz) {
  'use strict';
  const ESPADA = 0, RESPIRO = 1, SANAR = 2, ESCUDO = 3;
  const TIPOS = ['Espada', 'Respiro', 'Sanar', 'Escudo'];
  const NOMBRES = [
    'Orlo, el Portero Tuerto', 'Vesna, la Cazadora', 'Brum, el Campanero', 'Sira, la Alquimista',
    'Los Gemelos de Sal', 'Dorvan, el Verdugo', 'Ixel, la Consejera', 'Maese Cuervo',
    'Tarn, el Domador', 'La Dama de Ceniza', 'Hulda, la Centinela', 'Aldra, la Reina sin Rostro'
  ];
  const VIDA = [20, 30, 40], ATAQUE = [10, 15, 20];
  const MANO = [0, 8, 7, 6, 6]; /* cartas máximas según el número de jugadores */
  const ALIENTOS = 2;

  /* 0-39: cartas normales. 40-87: guardianes ganados, 40 + número * 4 + tipo.
     valor es lo que suma al atacar y aguante lo que cubre al defender. */
  function carta(id) {
    if (id < 40) return { id, tipo: Math.floor(id / 10), valor: id % 10 + 1, aguante: id % 10 + 1, jefe: -1 };
    const jefe = (id - 40) >> 2, grupo = jefe >> 2;
    return { id, tipo: (id - 40) & 3, valor: ATAQUE[grupo], aguante: VIDA[grupo], jefe };
  }
  const cartaDeJefe = jefe => 40 + jefe.n * 4 + jefe.tipo;
  const suma = ids => ids.reduce((s, id) => s + carta(id).valor, 0);
  const aguante = ids => ids.reduce((s, id) => s + carta(id).aguante, 0);
  function nombreCarta(id) {
    const c = carta(id);
    return c.jefe < 0 ? `${c.valor} de ${TIPOS[c.tipo]}` : `${NOMBRES[c.jefe].split(',')[0]} (${c.valor} de ${TIPOS[c.tipo]})`;
  }

  function barajar(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Una carta, varias del mismo valor, o una carta con cualquier número de ases. */
  function jugadaValida(ids) {
    if (!ids.length) return false;
    const v = ids.map(id => carta(id).valor);
    return v.every(x => x === v[0]) || v.filter(x => x !== 1).length === 1;
  }

  /* Lo que haría una jugada; lo usan las reglas y la vista previa. */
  function calcular(ids, inmune) {
    const total = suma(ids), tipos = new Set(ids.map(id => carta(id).tipo));
    const anulado = tipos.delete(inmune);
    return { total, tipos, anulado, dano: tipos.has(ESPADA) ? total * 2 : total };
  }

  function anotar(g, texto, clase) {
    g.registro.push({ n: ++g.contador, texto, clase: clase || '' });
    if (g.registro.length > 30) g.registro.shift();
  }

  function crear(jugadores) {
    const jefes = [];
    for (let grupo = 0; grupo < 3; grupo++)
      barajar([0, 1, 2, 3]).forEach((tipo, i) => jefes.push({
        n: grupo * 4 + i, nombre: NOMBRES[grupo * 4 + i], tipo, vida: VIDA[grupo], ataque: ATAQUE[grupo]
      }));
    const g = {
      partida: Math.random().toString(36).slice(2),
      jugadores: jugadores.map(j => ({ id: j.id, nombre: j.nombre, mano: [], exactos: 0, mascotas: 0, golpe: 0 })),
      mazo: barajar([...Array(40).keys()]), descarte: [], jefes, actual: 0,
      vida: jefes[0].vida, ataque: jefes[0].ataque, alientos: ALIENTOS, maxMano: MANO[jugadores.length],
      turno: 0, fase: 'ataque', pases: 0, resultado: null, motivo: '', registro: [], contador: 0, golpe: null
    };
    g.jugadores.forEach(j => robar(g, j, g.maxMano));
    anotar(g, jefes[0].nombre + ' cierra el paso.', 'jefe');
    return g;
  }

  function robar(g, j, n) {
    let r = 0;
    while (r < n && j.mano.length < g.maxMano && g.mazo.length) { j.mano.push(g.mazo.pop()); r++; }
    return r;
  }

  /* Sanar reparte de una en una, empezando por quien ataca. */
  function repartir(g, n) {
    let r = 0, seguidosLlenos = 0, i = g.turno;
    while (r < n && g.mazo.length && seguidosLlenos < g.jugadores.length) {
      if (robar(g, g.jugadores[i], 1)) { r++; seguidosLlenos = 0; } else seguidosLlenos++;
      i = (i + 1) % g.jugadores.length;
    }
    return r;
  }

  function quitar(g, j, ids) {
    j.mano = j.mano.filter(id => !ids.includes(id));
    g.descarte.push(...ids);
  }

  function perder(g, motivo) {
    g.fase = 'fin'; g.resultado = 'derrota'; g.motivo = motivo;
    anotar(g, motivo, 'malo');
  }

  const puedePasar = g => g.jugadores.length > 1 && g.pases < g.jugadores.length - 1;

  /* Nadie pierde solo: quien no tiene salida con su mano toma aliento o decide morir. */
  function puedeMorir(g) {
    const j = g.jugadores[g.turno];
    if (g.fase === 'defensa') return aguante(j.mano) < g.ataque;
    return g.fase === 'ataque' && !j.mano.length && !puedePasar(g);
  }

  function siguiente(g) {
    g.turno = (g.turno + 1) % g.jugadores.length;
    g.fase = 'ataque';
  }

  function irADefensa(g) {
    if (g.ataque <= 0) return siguiente(g);
    g.fase = 'defensa';
  }

  function atacar(g, j, ids) {
    const jefe = g.jefes[g.actual], r = calcular(ids, jefe.tipo);
    const ases = ids.filter(id => carta(id).valor === 1).length;
    g.pases = 0;
    anotar(g, `${j.nombre} ataca con ${ids.map(nombreCarta).join(' + ')}.`);
    if (r.anulado) anotar(g, `${jefe.nombre} anula el poder de ${TIPOS[jefe.tipo]}.`);
    if (r.tipos.has(RESPIRO)) { /* antes de descartar: no recupera lo recién jugado */
      const v = barajar(g.descarte).splice(0, r.total);
      g.mazo.push(...v); barajar(g.mazo);
      anotar(g, `Respiro: ${v.length} cartas vuelven al mazo.`);
    }
    quitar(g, j, ids);
    if (r.tipos.has(SANAR)) anotar(g, `Sanar: el grupo roba ${repartir(g, r.total)} cartas.`);
    if (r.tipos.has(ESCUDO)) {
      g.ataque = Math.max(0, g.ataque - r.total);
      anotar(g, `Escudo: su ataque baja a ${g.ataque}.`);
    }
    g.vida -= r.dano;
    g.golpe = { n: g.contador, dano: r.dano, jefe: g.actual };
    if (ids.length > ases) j.mascotas = Math.max(j.mascotas, ases);
    j.golpe = Math.max(j.golpe, r.dano);
    anotar(g, `${r.dano} de daño.`);
    if (g.vida > 0) return irADefensa(g);

    anotar(g, `¡${jefe.nombre} ha caído!`, 'bueno');
    if (g.vida === 0) {
      j.exactos++;
      j.mano.push(cartaDeJefe(jefe)); /* siempre, aunque la mano esté llena */
      anotar(g, `Golpe exacto: ${jefe.nombre} se une a la mano de ${j.nombre}.`, 'bueno');
    }
    if (++g.actual === g.jefes.length) {
      g.vida = 0; g.fase = 'fin'; g.resultado = 'victoria'; g.motivo = 'Los doce guardianes han caído.';
      return;
    }
    g.vida = g.jefes[g.actual].vida;
    g.ataque = g.jefes[g.actual].ataque;
    anotar(g, g.jefes[g.actual].nombre + ' cierra el paso.', 'jefe'); /* quien lo derriba sigue atacando */
  }

  /* Aplica una acción. Devuelve un texto de error, o null si ha ido bien. */
  function accion(g, idJugador, a) {
    const j = g.jugadores[g.turno];
    if (g.fase === 'fin') return 'La partida ha terminado.';
    if (j.id !== idJugador) return 'No es tu turno.';
    if (a.tipo === 'aliento') {
      if (!g.alientos) return 'No quedan alientos.';
      g.alientos--;
      quitar(g, j, j.mano.slice());
      anotar(g, `${j.nombre} toma aliento y roba ${robar(g, j, g.maxMano)} cartas nuevas.`);
      return null;
    }
    if (a.tipo === 'morir') {
      if (!puedeMorir(g)) return 'Todavía puedes seguir.';
      perder(g, g.fase === 'defensa'
        ? `${j.nombre} no pudo cubrirse: el ataque era ${g.ataque} y su mano cubría ${aguante(j.mano)}.`
        : j.nombre + ' se quedó sin cartas.');
      return null;
    }
    if (a.tipo === 'pasar') {
      if (g.fase !== 'ataque' || !puedePasar(g)) return 'Ahora no se puede pasar.';
      g.pases++;
      anotar(g, j.nombre + ' pasa sin atacar.');
      irADefensa(g);
      return null;
    }
    const ids = Array.isArray(a.cartas) ? [...new Set(a.cartas)] : [];
    if (!ids.every(id => j.mano.includes(id))) return 'Esas cartas no están en tu mano.';
    if (a.tipo === 'atacar' && g.fase === 'ataque') {
      if (!jugadaValida(ids)) return 'Juega una carta, varias del mismo valor, o una carta con ases.';
      atacar(g, j, ids);
      return null;
    }
    if (a.tipo === 'defender' && g.fase === 'defensa') {
      if (aguante(ids) < g.ataque) return `Necesitas sumar ${g.ataque}.`;
      quitar(g, j, ids);
      anotar(g, `${j.nombre} se defiende descartando ${aguante(ids)}.`);
      siguiente(g);
      return null;
    }
    return 'Ahora no se puede hacer eso.';
  }

  /* Saca a un jugador que se ha ido: sus cartas van al descarte. */
  function expulsar(g, id) {
    const i = g.jugadores.findIndex(j => j.id === id);
    if (i < 0) return;
    const [j] = g.jugadores.splice(i, 1);
    g.descarte.push(...j.mano);
    if (!g.jugadores.length) return;
    if (g.fase === 'fin') { g.turno %= g.jugadores.length; return; }
    anotar(g, j.nombre + ' abandona el grupo.', 'malo');
    g.pases = 0;
    if (i < g.turno) g.turno--;
    else if (i === g.turno) { g.turno %= g.jugadores.length; g.fase = 'ataque'; }
  }

  /* Lo que puede ver cada jugador: solo su propia mano. */
  function vista(g, id) {
    const yo = g.jugadores.find(j => j.id === id);
    return {
      partida: g.partida, mano: yo ? yo.mano.slice() : [], yo: id,
      jugadores: g.jugadores.map(j => ({ id: j.id, nombre: j.nombre, cartas: j.mano.length })),
      mios: yo ? { exactos: yo.exactos, mascotas: yo.mascotas, golpe: yo.golpe } : null,
      turno: g.jugadores[g.turno].id, mazo: g.mazo.length, descarte: g.descarte.length,
      jefes: g.jefes, actual: g.actual, vida: g.vida, ataque: g.ataque, alientos: g.alientos, maxMano: g.maxMano,
      fase: g.fase, puedePasar: puedePasar(g), puedeMorir: puedeMorir(g), resultado: g.resultado, motivo: g.motivo,
      registro: g.registro, golpe: g.golpe
    };
  }

  const api = { TIPOS, NOMBRES, ALIENTOS, carta, cartaDeJefe, nombreCarta, suma, aguante, jugadaValida, calcular, crear, accion, expulsar, vista };
  if (typeof module !== 'undefined') module.exports = api; else raiz.Motor = api;
})(this);
