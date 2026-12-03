'use strict';

const { createServer } = require('node:http');
const { randomBytes, randomInt } = require('node:crypto');
const rules = require('../game');
const { decisionSide } = require('../ai');
const progression = require('../progression');
const frames = require('../marcos');
const cosmetics = require('../cosmeticos');

const SIDES = ['I', 'R'];
const POWERS = Object.keys(rules.POWERS);
const MODES = Object.keys(rules.MODES);
const IDLE_START_MS = 120_000;
const READY_COUNTDOWN_MS = 3000;
const LOAD_TIMEOUT_MS = 25_000;
// Personajes aprobados por defecto: llama idealista y cuy realista.
const DEFAULT_CHARACTER = { I: 'llama', R: 'cuy' };
const CONNECTED_MS = 15_000;
const ROOM_CHAT = 40;
const ABSENT_MS = 75_000;
const DECISION_MS = { turn: 40_000, reveal: 20_000, bonus: 15_000, combo: 15_000, rescue: 15_000 };
const MAX_ROOMS = 80;
const ARENAS = new Set(['condor', 'estandartes', 'llama-valle', 'terrazas']);
const PRESENCE_MS = 15_000;
const CHAT_HISTORY = 30;
const LOBBY_CAPACITY = 250;
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 4;
const ROOM_CODE = /^[A-Z2-9]{4,5}$/;
const FACTIONS = [...SIDES, 'coin'];
const DEFAULT_ORIGINS = ['https://afelex.github.io', 'https://reales-ideales.afelx.chatgpt.site'];

function roomNote(room, text, time) {
  room.messages.push({ system: true, text, sentAt: time });
  if (room.messages.length > ROOM_CHAT) room.messages.shift();
}

function removeWaitingPlayer(room, side, time, reason = 'salió de la sala') {
  const player = room.players[side];
  if (player) roomNote(room, player.name + ' ' + reason + '.', time);
  delete room.players[side];
  // Si sale el anfitrión, el jugador que queda hereda la sala.
  const remainingPlayer = SIDES.map(key => room.players[key]).find(Boolean);
  if (player?.host && remainingPlayer) {
    remainingPlayer.host = true;
    roomNote(room, remainingPlayer.name + ' es ahora el anfitrión.', time);
  }
  for (const other of Object.values(room.players)) other.ready = false;
  clearCountdown(room);
  if (!room.factions) return;
  room.assignment = null;
  for (const player of Object.values(room.players)) Object.assign(player, { faction: null, ready: false });
}

function assignFactions(room) {
  const [first, second] = SIDES.map(side => room.players[side]);
  if (!first?.faction || !second?.faction) return;
  const coin = first.faction === second.faction || [first.faction, second.faction].includes('coin');
  const firstSide = coin ? SIDES[randomInt(SIDES.length)] : first.faction;
  const secondSide = firstSide === 'I' ? 'R' : 'I';
  room.players = { [firstSide]: first, [secondSide]: second };
  room.assignment = coin ? 'coin' : 'chosen';
  // Quien ya confirmó conserva su personaje (los ocho animales existen en ambos bandos).
  for (const side of SIDES) {
    const player = room.players[side];
    if (!player.ready || !rules.ROSTER[side].includes(player.character)) player.character = DEFAULT_CHARACTER[side];
  }
}

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function label(value, max) {
  return typeof value === 'string'
    ? [...value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim()].slice(0, max).join('')
    : '';
}

function hostSide(room) {
  return SIDES.find(side => room.players[side]?.host) ?? null;
}

function isConnected(player, now) {
  return Boolean(player) && now - player.seenAt < CONNECTED_MS;
}

function clearCountdown(room) {
  if (!room.countdown) return;
  room.countdown = null;
  room.version++;
}

function reconcileCountdown(room, time) {
  if (room.countdown && time >= room.countdown.at + LOAD_TIMEOUT_MS) {
    for (const player of Object.values(room.players)) Object.assign(player, { ready: false, readyAt: null });
    clearCountdown(room);
    roomNote(room, 'La carga tardó demasiado. Confirmen de nuevo.', time);
    return;
  }
  const ready = (!room.factions || room.assignment) && SIDES.every(side => {
    const player = room.players[side];
    return player?.ready && player.transitions && isConnected(player, time);
  });
  if (!ready) {
    clearCountdown(room);
  } else if (!room.countdown) {
    room.countdown = { id: ++room.version, at: time + READY_COUNTDOWN_MS, loaded: new Set() };
  }
}

// Inicio automático: el anfitrión está listo y el invitado, conectado, no confirma durante 120 s.
function autoStartAt(room, now) {
  if (room.game) return null;
  const host = room.players[hostSide(room)];
  const guest = SIDES.map(side => room.players[side]).find(player => player && !player.host);
  if (!host?.ready || !guest || guest.ready || !isConnected(guest, now) || !isConnected(host, now)) return null;
  // El invitado inactivo puede no haber elegido bando: al vencer el plazo recibe el contrario.
  if (room.factions && !room.assignment && !host.faction) return null;
  return Math.max(host.readyAt ?? 0, guest.activeAt ?? 0) + IDLE_START_MS;
}

function publicRoom(room, now) {
  return {
    code: room.code,
    name: room.name,
    arena: room.arena,
    mode: room.mode,
    state: room.game ? (room.game.phase === 'end' ? 'finished' : 'playing') : 'waiting',
    players: SIDES.map(side => {
      const player = room.players[side];
      if (!player) return { side };
      const rank = progression.getProgress(player.xp);
      return {
        side, name: player.name, ready: player.ready, character: player.character, host: Boolean(player.host),
        power: room.mode === 'no-specials' ? null : player.power, frame: player.frame,
        cosmetics: player.cosmetics, xp: rank.xp, level: rank.level, rank: rank.name, nextXp: rank.nextXp,
        remainingXp: rank.remaining, progressPercent: rank.progressPercent, isMax: rank.isMax,
        connected: isConnected(player, now),
      };
    }),
  };
}

function gameFor(game, side) {
  const other = side === 'I' ? 'R' : 'I';
  return {
    ...game,
    players: {
      [side]: { ...game.players[side], deck: game.players[side].deck.slice().sort() },
      [other]: {
        ...game.players[other],
        deck: Array(game.players[other].deck.length).fill(null),
        hand: [], discard: [], removed: [],
      },
    },
    battle: game.battle && { ...game.battle, search: { [side]: game.battle.search[side], [other]: [] } },
  };
}

function snapshot(room, side, now, after = -1) {
  const { character, power } = room.players[side];
  return {
    room: publicRoom(room, now), side, version: room.version, serverTime: now,
    choice: { character, power },
    ...(room.factions && { faction: { choice: room.players[side].faction, assignment: room.assignment } }),
    host: Boolean(room.players[side].host),
    autoStartAt: autoStartAt(room, now),
    countdown: room.countdown ? { id: room.countdown.id, at: room.countdown.at } : null,
    messages: room.messages.map(entry => ({ system: Boolean(entry.system), name: entry.name ?? null, text: entry.text })),
    startedAt: room.startedAt ?? null, deadline: room.deadline ?? null,
    decisionDeadline: room.decisionDeadline ?? null,
    game: room.game && room.version > after ? gameFor(room.game, side) : null,
  };
}

function phaseKey(game) {
  return [game.round, game.turn, game.phase, game.phase === 'reveal' ? game.battle.slot : ''].join('/');
}

function recordProgress(room, now, previousKey) {
  const game = room.game;
  room.version++;
  if (game.phase === 'end') {
    room.finishedAt = now;
    room.decisionDeadline = null;
    return;
  }
  const timed = rules.modeOf(game).decisionTimers;
  if (!timed) room.decisionDeadline = null;
  else if (phaseKey(game) !== previousKey) room.decisionDeadline = now + DECISION_MS[game.phase];
  const actions = rules.turnActions(game);
  room.advanceAt = game.phase === 'turn' && actions.move !== 'ready' && actions.attack !== 'ready'
    && !rules.canUseSavedRescue(game) ? now + 4_500 : null;
}

function begin(room, now, automatic = false) {
  if (room.game) return false;
  room.countdown = null;
  room.game = rules.makeGame({}, Object.fromEntries(SIDES.map(side => {
    const power = room.players[side].power;
    return [side, power === 'random' ? POWERS[randomInt(POWERS.length)] : power];
  })), room.mode);
  room.game.characters = Object.fromEntries(SIDES.map(side => [side, room.players[side].character]));
  room.startedAt = now;
  const { matchMs } = rules.modeOf(room.game);
  room.deadline = matchMs == null ? null : now + matchMs;
  roomNote(room, automatic ? 'El combate empezó automáticamente por inactividad del invitado.' : '¡¡¡Vamos!!! Empieza el combate.', now);
  recordProgress(room, now);
  return true;
}

function applyAction(game, action) {
  const { type, piece, cell, target, at, index, searchTarget } = action;
  switch (type) {
    case 'move':
      return typeof piece === 'string' && typeof cell === 'string' && rules.move(game, piece, cell);
    case 'attack':
      return typeof piece === 'string' && typeof target === 'string' && rules.attack(game, piece, target);
    case 'special':
      return typeof piece === 'string' && typeof target === 'string'
        && (at == null || typeof at === 'string') && rules.specialAttack(game, piece, target, at ?? null);
    case 'reveal':
      return (index === null || (Number.isInteger(index) && index >= 0 && index < rules.HAND_SIZE))
        && (searchTarget == null || (typeof searchTarget === 'string' && Object.hasOwn(rules.CARDS, searchTarget)))
        && rules.reveal(game, index, searchTarget ?? null);
    case 'nextTurn': return rules.nextTurn(game);
    case 'combo':
      return (target === null || typeof target === 'string') && rules.comboEliminate(game, target);
    case 'rescue':
      return (piece === null || (typeof piece === 'string' && typeof cell === 'string'))
        && rules.rescue(game, piece, cell);
    case 'savedRescue': return rules.startSavedRescue(game);
    case 'skipBonus': return rules.skipBonus(game);
    default: return false;
  }
}

function skipDecision(game) {
  switch (game.phase) {
    case 'turn': return rules.nextTurn(game);
    case 'reveal': return rules.reveal(game, null);
    case 'combo': return rules.comboEliminate(game, null);
    case 'rescue': return rules.rescue(game, null);
    case 'bonus': return rules.skipBonus(game);
    default: return false;
  }
}

async function readBody(request) {
  if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] ?? '')) {
    fail(415, 'Envía los datos en formato JSON.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) fail(413, 'La solicitud es demasiado grande.');
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks)); } catch { fail(400, 'La solicitud no es válida.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'La solicitud no es válida.');
  return body;
}

function createMultiplayerServer({ now = Date.now, origins = process.env.ALLOWED_ORIGINS } = {}) {
  const rooms = new Map();
  const lobbyPlayers = new Map();
  const lobbyMessages = [];
  const allowedOrigins = new Set([...DEFAULT_ORIGINS, ...(origins ?? '').split(',').map(origin => origin.trim())]);

  function sweep(time) {
    for (const [session, player] of lobbyPlayers) {
      if (time - player.seenAt >= PRESENCE_MS) lobbyPlayers.delete(session);
    }
    while (lobbyMessages.length && time - lobbyMessages[0].sentAt > 15 * 60_000) lobbyMessages.shift();
    for (const [code, room] of rooms) {
      if (!room.game) {
        for (const side of SIDES) {
          if (room.players[side] && time - room.players[side].seenAt >= ABSENT_MS) {
            removeWaitingPlayer(room, side, time, 'perdió la conexión');
          }
        }
        if (!SIDES.some(side => room.players[side])) rooms.delete(code);
        else {
          reconcileCountdown(room, time);
          const startAt = autoStartAt(room, time);
          if (startAt != null && time >= startAt) {
            if (room.factions && !room.assignment) {
              const host = room.players[hostSide(room)];
              const guest = SIDES.map(side => room.players[side]).find(player => player && !player.host);
              guest.faction = host.faction === 'I' ? 'R' : host.faction === 'R' ? 'I' : 'coin';
              assignFactions(room);
            }
            begin(room, time, true);
          }
        }
        continue;
      }
      if (room.finishedAt != null) {
        if (time - room.finishedAt > 5 * 60_000) rooms.delete(code);
        continue;
      }
      const missing = SIDES.filter(side => time - room.players[side].seenAt >= ABSENT_MS);
      if (missing.length === 2) {
        rooms.delete(code);
        continue;
      }
      const previousKey = phaseKey(room.game);
      const changed = room.deadline != null && time >= room.deadline ? rules.finishOnTime(room.game)
        : missing.length ? rules.forfeit(room.game, missing[0])
          : ((room.decisionDeadline != null && time >= room.decisionDeadline)
            || (room.advanceAt != null && time >= room.advanceAt))
            && skipDecision(room.game);
      if (changed) recordProgress(room, time, previousKey);
    }
  }

  function addPlayer(room, side, body, time) {
    const name = label(body.playerName, 20);
    if (!name) fail(400, 'Escribe tu nombre de jugador.');
    room.players[side] = {
      name, token: randomBytes(24).toString('base64url'), ready: false, seenAt: time, faction: null,
      transitions: body.transitions === true,
      character: DEFAULT_CHARACTER[side], power: 'fire', frame: frames.normalize(body.frame),
      cosmetics: cosmetics.normalize(body.cosmetics), xp: progression.normalizeXp(body.xp), host: !SIDES.some(key => room.players[key]),
      joinedAt: time, activeAt: time, readyAt: null, lastMessage: null,
    };
    roomNote(room, name + (room.players[side].host ? ' creó la sala.' : ' entró a la sala.'), time);
    return { ...snapshot(room, side, time), token: room.players[side].token };
  }

  function lobby(body, time) {
    const { session } = body;
    if (typeof session !== 'string' || !/^[a-f0-9]{32}$/.test(session)) fail(400, 'La sesión del lobby no es válida.');
    const name = label(body.name, 20);
    const avatar = body.avatar === 'llama' ? 'llama' : 'otorongo';
    const previous = lobbyPlayers.get(session);
    if (name) {
      if (!previous && lobbyPlayers.size >= LOBBY_CAPACITY) fail(503, 'El lobby está lleno.');
      lobbyPlayers.set(session, { name, avatar, xp: progression.normalizeXp(body.xp),
        seenAt: time, lastMessage: previous?.lastMessage });
    }
    if (body.message !== undefined) {
      const text = label(body.message, 140);
      if (!name || !text) fail(400, 'Escribe tu nombre y un mensaje.');
      if (previous?.lastMessage != null && time - previous.lastMessage < 1800) {
        fail(429, 'Espera un momento antes de enviar otro mensaje.');
      }
      lobbyPlayers.get(session).lastMessage = time;
      lobbyMessages.push({ name, text, sentAt: time });
      if (lobbyMessages.length > CHAT_HISTORY) lobbyMessages.shift();
    }
    return {
      players: [...lobbyPlayers.values()].map(player => ({ name: player.name, avatar: player.avatar, xp: player.xp })),
      messages: lobbyMessages.map(message => ({ name: message.name, text: message.text })),
    };
  }

  async function route(request) {
    const url = new URL(request.url, 'http://localhost');
    const { method } = request;
    // `features` permite comprobar desde fuera qué versión del servidor está desplegada.
    if (method === 'GET' && url.pathname === '/api/health') return { status: 'ok', features: ['modos', 'anfitrion', 'inicio-automatico', 'chat-sala', 'codigos-4', 'cuenta-regresiva'] };
    const data = method === 'POST' ? await readBody(request) : null;
    const time = now();
    sweep(time);
    if (method === 'POST' && url.pathname === '/api/lobby') return lobby(data, time);
    if (url.pathname === '/api/rooms') {
      if (method === 'GET') {
        return { rooms: [...rooms.values()].reverse().filter(room => room.finishedAt == null)
          .map(room => publicRoom(room, time)) };
      }
      if (method === 'POST') {
        if (rooms.size >= MAX_ROOMS) fail(503, 'El vestíbulo está lleno. Inténtalo en un momento.');
        let code;
        do {
          code = Array.from({ length: ROOM_CODE_LENGTH },
            () => ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]).join('');
        } while (rooms.has(code));
        const room = { code, name: label(data.name, 32) || 'Sala de ' + label(data.playerName, 20),
          arena: ARENAS.has(data.arena) ? data.arena : null, game: null, players: {}, version: 0,
          factions: data.factions === true, assignment: null, messages: [],
          mode: MODES.includes(data.mode) ? data.mode : 'classic' };
        const result = addPlayer(room, 'I', data, time);
        rooms.set(code, room);
        return result;
      }
    }
    const [, api, resource, code, command, extra] = url.pathname.split('/');
    if (api !== 'api' || resource !== 'rooms' || !ROOM_CODE.test(code ?? '') || extra !== undefined) {
      fail(404, 'No se encontró esa opción.');
    }
    const room = rooms.get(code);
    if (!room) fail(404, 'La sala ya no está disponible.');
    if (method === 'POST' && command === 'join') {
      const vacancy = SIDES.find(side => !room.players[side]);
      if (room.game || !vacancy) fail(409, 'Esta sala ya está llena.');
      return addPlayer(room, vacancy, data, time);
    }
    const token = request.headers.authorization;
    const side = SIDES.find(key => room.players[key] && 'Bearer ' + room.players[key].token === token);
    if (!side) fail(403, 'Tu lugar en esta sala ya no está disponible.');
    const player = room.players[side];
    player.seenAt = time;
    if (!room.game) reconcileCountdown(room, time);
    if (method === 'GET' && !command) {
      return snapshot(room, side, time, url.searchParams.has('after') ? Number(url.searchParams.get('after')) : -1);
    }
    if (method === 'POST' && command === 'leave') {
      if (!room.game) removeWaitingPlayer(room, side, time);
      else if (rules.forfeit(room.game, side)) recordProgress(room, time);
      return { ok: true };
    }
    if (method === 'POST' && command === 'faction' && room.factions) {
      if (!FACTIONS.includes(data.faction)) fail(400, 'Elige un bando válido.');
      if (!room.assignment) {
        player.faction = data.faction;
        player.activeAt = time;
        assignFactions(room);
        reconcileCountdown(room, time);
      }
      const assignedSide = SIDES.find(key => room.players[key] === player);
      return snapshot(room, assignedSide, time);
    }
    if (method === 'POST' && command === 'ready') {
      if (!room.game) {
        if (room.countdown && time >= room.countdown.at) fail(409, 'La partida ya se está cargando.');
        // Se puede confirmar en cuanto se eligió bando, aunque el rival aún no haya elegido.
        if (room.factions && !room.assignment && !player.faction) fail(409, 'Elige tu bando y espera a tu rival.');
        if (typeof data.ready !== 'boolean' || !rules.ROSTER[side].includes(data.character)
          || ![...POWERS, 'random'].includes(data.power)) fail(400, 'Elige un personaje y una bandera válidos.');
        Object.assign(player, { ready: data.ready, character: data.character, power: data.power,
          activeAt: time, readyAt: data.ready ? time : null });
        roomNote(room, player.name + (data.ready ? ' está ¡Listo!' : ' volvió a En espera.'), time);
        reconcileCountdown(room, time);
      }
      return snapshot(room, side, time);
    }
    if (method === 'POST' && command === 'loadout') {
      // Vista previa del personaje y del poder antes de confirmar; cuenta como actividad.
      if (room.game) fail(409, 'La partida ya empezó.');
      if (player.ready) fail(409, 'Cancela ¡Listo! para cambiar tu selección.');
      if (!rules.ROSTER[side].includes(data.character) || ![...POWERS, 'random'].includes(data.power)) {
        fail(400, 'Elige un personaje y una bandera válidos.');
      }
      Object.assign(player, { character: data.character, power: data.power, activeAt: time });
      return snapshot(room, side, time);
    }
    if (method === 'POST' && command === 'mode') {
      if (!player.host) fail(403, 'Solo el anfitrión puede cambiar el modo de juego.');
      if (room.game) fail(409, 'La partida ya empezó.');
      if (!MODES.includes(data.mode)) fail(400, 'Elige un modo de juego válido.');
      if (room.mode !== data.mode) {
        if (room.countdown && time >= room.countdown.at) fail(409, 'La partida ya se está cargando.');
        room.mode = data.mode;
        clearCountdown(room);
        const reset = SIDES.some(key => room.players[key]?.ready);
        for (const key of SIDES) if (room.players[key]) Object.assign(room.players[key], { ready: false, readyAt: null });
        roomNote(room, 'Modo de juego: ' + rules.MODES[data.mode].name + '.'
          + (reset ? ' Confirmen de nuevo con ¡Listo!' : ''), time);
      }
      return snapshot(room, side, time);
    }
    if (method === 'POST' && command === 'start') {
      if (!player.host) fail(403, 'Solo el anfitrión puede iniciar el combate.');
      if (room.game) return snapshot(room, side, time);
      if (room.factions && !room.assignment) fail(409, 'Tu rival todavía no eligió bando.');
      if (!SIDES.every(key => room.players[key]?.ready)) fail(409, 'Ambos jugadores deben estar listos.');
      if (!SIDES.every(key => isConnected(room.players[key], time))) fail(409, 'Tu rival está reconectando.');
      if (!room.countdown) begin(room, time);
      return snapshot(room, side, time);
    }
    if (method === 'POST' && command === 'loaded') {
      if (room.game) return snapshot(room, side, time);
      const countdown = room.countdown;
      if (!countdown || data.countdown !== countdown.id || time < countdown.at) {
        fail(409, 'La cuenta regresiva cambió o todavía no termina.');
      }
      countdown.loaded.add(side);
      if (SIDES.every(key => countdown.loaded.has(key))) begin(room, time);
      return snapshot(room, side, time);
    }
    if (method === 'POST' && command === 'chat') {
      const text = label(data.text, 140);
      if (!text) fail(400, 'Escribe un mensaje.');
      if (player.lastMessage != null && time - player.lastMessage < 1200) {
        fail(429, 'Espera un momento antes de enviar otro mensaje.');
      }
      player.lastMessage = time;
      player.activeAt = time;
      room.messages.push({ name: player.name, text, sentAt: time });
      if (room.messages.length > ROOM_CHAT) room.messages.shift();
      return snapshot(room, side, time);
    }
    if (method === 'POST' && command === 'action') {
      const game = room.game;
      if (!game || data.version !== room.version) fail(409, 'La partida avanzó. Estamos actualizando el tablero.');
      if (decisionSide(game, rules) !== side) fail(409, 'Es el turno de tu rival.');
      const previousKey = phaseKey(game);
      if (!applyAction(game, data)) fail(400, 'Esa jugada no está disponible.');
      recordProgress(room, time, previousKey);
      return snapshot(room, side, time);
    }
    fail(404, 'No se encontró esa opción.');
  }

  const server = createServer(async (request, response) => {
    const origin = request.headers.origin;
    const originAllowed = !origin || allowedOrigins.has(origin) || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
    if (origin && originAllowed) response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      if (!originAllowed) fail(403, 'Este origen no puede acceder al servidor.');
      if (request.method === 'OPTIONS') {
        response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        response.writeHead(204).end();
        return;
      }
      response.end(JSON.stringify(await route(request)));
    } catch (error) {
      const status = error.status ?? 500;
      if (status === 500) console.error(error);
      response.writeHead(status).end(JSON.stringify({
        error: status === 500 ? 'No pudimos conectar con la sala.' : error.message,
      }));
    }
  });
  const timer = setInterval(() => sweep(now()), 1000);
  timer.unref();
  server.on('close', () => clearInterval(timer));
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT ?? 8080);
  createMultiplayerServer().listen(port, '0.0.0.0', () => {
    console.log('Reales Ideales escucha en el puerto ' + port);
  });
}

module.exports = { createMultiplayerServer };
