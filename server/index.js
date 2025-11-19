const express = require('express');
const app = express();
const http = require('node:http');
const server = http.createServer(app);
const { Server } = require('socket.io');

const io = new Server(server);

app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/cliente/index.html');
});

// --- MAPA DE COMANDOS ---
const comandos = {
  // /chiste  -> devuelve un chiste aleatorio
  chiste: () => {
    const chistes = [
      '¿Por qué el programador confunde Halloween y Navidad? Porque OCT 31 === DEC 25.',
      '— Oye, ¿cuál es tu plato favorito? — Pues el hondo.',
      '¿Cómo saludan los químicos? Ácido un placer.'
    ];
    return chistes[Math.floor(Math.random() * chistes.length)];
  },

  // /roll [caras] -> lanza un dado de N caras (por defecto 6)
  roll: (args) => {
    const caras = parseInt(args[0] || '6', 10);
    if (isNaN(caras) || caras < 1) return 'Uso: /roll [caras] (ej: /roll 20)';
    const n = Math.floor(Math.random() * caras) + 1;
    return `🎲 Resultado: ${n} (1-${caras})`;
  },

  // /shrug -> devuelve ¯\_(ツ)_/¯
  shrug: () => '¯\\_(ツ)_/¯',

  // /eco texto... -> repite el texto
  eco: (args) => args.join(' ') || 'Nada que ecoear.',
};

// Función que parsea una cadena de comando y ejecuta el handler
function manejarComando(raw) {
  const parts = raw.slice(1).trim().split(/\s+/);
  const cmd = parts.shift().toLowerCase();
  const handler = comandos[cmd];
  if (!handler) return `Comando desconocido: /${cmd}`;
  try {
    return handler(parts);
  } catch (e) {
    console.error('Error ejecutando comando', e);
    return 'Error ejecutando comando.';
  }
}

io.on('connection', (socket) => {
  console.log('Usuario conectado');

  // Escuchamos mensajes entrantes desde el cliente
  socket.on('chat message', (msg) => {
    console.log('Mensaje recibido:', msg);

    // Si el mensaje es un string que empieza por '/', lo tratamos como comando
    if (typeof msg === 'string' && msg.startsWith('/')) {
      const respuesta = manejarComando(msg);
      // Emitir un mensaje de sistema (del servidor) con la respuesta del comando.
      io.emit('chat message', { from: 'server', text: respuesta, system: true });
      return;
    }

    io.emit('chat message', { from: socket.id, text: msg});
  });

  socket.on('disconnect', () => {
    console.log('Usuario desconectado');
  });
});

server.listen(3000, () => {
  console.log('Escuchando en el puerto 3000');
});