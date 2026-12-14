/* Conexión directa entre navegadores (WebRTC) con PeerJS.
   Quien crea la sala hace de árbitro: guarda la partida y envía a cada uno solo lo suyo. */
(function () {
  'use strict';
  const LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const PREFIJO = 'trono-roto-v3-';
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

  /* Llama a alConectar(conn) por cada invitado. Devuelve { codigo, cerrar }. */
  async function crearSala(alConectar) {
    await cargar();
    for (let intento = 0; intento < 5; intento++) {
      const codigo = nuevoCodigo(), peer = new Peer(PREFIJO + codigo);
      const r = await new Promise(ok => {
        setTimeout(() => ok('lento'), 15000);
        peer.once('open', () => ok('bien'));
        peer.once('error', e => ok(e.type));
      });
      if (r === 'bien') {
        peer.on('connection', alConectar);
        /* Si cae el servidor de encuentro, la partida sigue; se reintenta para admitir gente. */
        peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
        peer.on('error', () => {});
        return { codigo, cerrar: () => peer.destroy() };
      }
      peer.destroy();
      if (r !== 'unavailable-id') break;
    }
    throw new Error('No se ha podido crear la sala. Prueba otra vez en un momento.');
  }

  async function unirse(codigo, alRecibir, alCerrar) {
    await cargar();
    const peer = new Peer();
    return new Promise((ok, mal) => {
      let abierta = false;
      const fallo = t => { clearTimeout(reloj); peer.destroy(); mal(new Error(t)); };
      const reloj = setTimeout(() => fallo('La sala no responde. Puede que la red de alguien bloquee la conexión.'), 15000);
      peer.on('error', e => {
        if (!abierta) fallo(e.type === 'peer-unavailable' ? 'No existe ninguna sala con ese código.' : 'No se ha podido conectar.');
      });
      peer.on('open', () => {
        const conn = peer.connect(PREFIJO + codigo, { reliable: true });
        conn.on('open', () => {
          abierta = true;
          clearTimeout(reloj);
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
