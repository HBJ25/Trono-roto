/* Conexión directa entre navegadores (WebRTC) con PeerJS.
   Un jugador hace de árbitro: lleva la partida y responde al código de la sala.
   Si se va, otro reclama ese mismo código y la sala sigue (ver relevar en app.js). */
(function () {
  'use strict';
  const LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const PREFIJO = 'trono-roto-v5-';
  const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ';
  let carga = null;

  function cargar() {
    if (window.Peer) return Promise.resolve();
    return carga = carga || new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = LIB;
      s.onload = ok;
      s.onerror = () => { carga = null; s.remove(); mal(new Error('No se ha podido cargar la conexión. Revisa tu internet.')); };
      document.head.append(s);
    });
  }
  const nuevoCodigo = () => Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');

  const error = (texto, tipo) => Object.assign(new Error(texto), { tipo });

  /* Una pestaña que muere de golpe no avisa: cada lado manda un pulso y, si deja de oír al otro, corta. */
  function vigilar(conn) {
    let visto = Date.now();
    conn.on('data', () => { visto = Date.now(); });
    const reloj = setInterval(() => {
      if (Date.now() - visto > 12000) { clearInterval(reloj); conn.close(); } else if (conn.open) conn.send({ t: 'pulso' });
    }, 3000);
    conn.on('close', () => clearInterval(reloj));
  }

  /* Llama a alConectar(conn) por cada invitado y a alPerder() si otro se ha quedado el código.
     Con codigoFijo reclama esa sala en vez de abrir una nueva. Devuelve { codigo, cerrar }. */
  async function crearSala(alConectar, alPerder, codigoFijo) {
    await cargar();
    for (let intento = 0; intento < (codigoFijo ? 1 : 5); intento++) {
      const codigo = codigoFijo || nuevoCodigo(), peer = new Peer(PREFIJO + codigo);
      const r = await new Promise(ok => {
        setTimeout(() => ok('lento'), 15000);
        peer.once('open', () => ok('bien'));
        peer.once('error', e => ok(e.type));
      });
      if (r === 'bien') {
        peer.on('connection', conn => { alConectar(conn); conn.on('open', () => vigilar(conn)); });
        /* Si cae el servidor de encuentro, la partida sigue; se reintenta para admitir gente. */
        let cerrada = false;
        peer.on('disconnected', () => setTimeout(() => { if (!cerrada && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
        peer.on('error', e => { if (e.type === 'unavailable-id' && !cerrada) { cerrada = true; alPerder(); } });
        /* Libera el código ya, pero deja salir los últimos mensajes. */
        return { codigo, cerrar: () => { cerrada = true; peer.disconnect(); setTimeout(() => peer.destroy(), 500); } };
      }
      peer.destroy();
      if (r !== 'unavailable-id') break;
    }
    throw new Error('No se ha podido crear la sala. Prueba otra vez en un momento.');
  }

  async function unirse(codigo, alRecibir, alCerrar, espera = 15000) {
    await cargar();
    const peer = new Peer();
    return new Promise((ok, mal) => {
      let abierta = false;
      const fallo = (t, tipo) => { clearTimeout(reloj); peer.destroy(); mal(error(t, tipo)); };
      const reloj = setTimeout(() => fallo('La sala no responde. Puede que la red de alguien bloquee la conexión.'), espera);
      peer.on('error', e => {
        if (!abierta) fallo(e.type === 'peer-unavailable' ? 'No existe ninguna sala con ese código.' : 'No se ha podido conectar.', e.type);
      });
      peer.on('open', () => {
        const conn = peer.connect(PREFIJO + codigo, { reliable: true });
        conn.on('open', () => {
          abierta = true;
          clearTimeout(reloj);
          vigilar(conn);
          ok({
            enviar: m => { if (conn.open) conn.send(m); },
            cerrar: () => { abierta = false; setTimeout(() => peer.destroy(), 200); }
          });
        });
        conn.on('data', m => { if (abierta) alRecibir(m); });
        conn.on('close', () => { if (abierta) { abierta = false; peer.destroy(); alCerrar(); } });
      });
    });
  }
  window.Red = { crearSala, unirse };
})();
