'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const rules = require('../game');
const { createMultiplayerServer } = require('./multiplayer');

async function serverFor(t) {
  let time = 1_000_000;
  const server = createMultiplayerServer({ now: () => time });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/';
  const call = async (path = '', body, token, resource = 'rooms') => {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch(base + resource + path, {
      method: body === undefined ? 'GET' : 'POST', headers, body: JSON.stringify(body),
    });
    return { status: response.status, ...await response.json() };
  };
  // Avanza el reloj mientras las sesiones indicadas siguen consultando (sin actividad humana).
  const wait = async (ms, tokens, path) => {
    for (let left = ms; left > 0; left -= 10_000) {
      time += Math.min(10_000, left);
      for (const token of tokens) await call(path, undefined, token);
    }
  };
  return { call, advance: ms => { time += ms; }, wait, base };
}

async function openRoom(call, factions = false, transitions = false) {
  const blue = await call('', { playerName: 'Alfredo', name: 'Duelo en los Andes', factions, transitions });
  const path = '/' + blue.room.code;
  const red = await call(path + '/join', { playerName: 'Rival', transitions });
  return { blue, red, path };
}

async function startRoom(call, { blue, red, path }) {
  const a = await call(path + '/ready', { ready: true, character: 'cuy', power: 'fire' }, blue.token);
  assert.equal(a.room.state, 'waiting');
  const b = await call(path + '/ready', { ready: true, character: 'tigrillo', power: 'frost' }, red.token);
  assert.equal(b.room.state, 'waiting', 'estar ambos listos no inicia la partida');
  assert.equal((await call(path + '/start', {}, red.token)).status, 403);
  await call(path + '/start', {}, blue.token);
  return call(path, undefined, red.token);
}

test('dos jugadores comparten tablero, cada uno recibe solo su mano y el servidor valida el turno y la versión', async t => {
  const { call } = await serverFor(t);
  const room = await openRoom(call);
  const { blue, red, path } = room;
  assert.match(blue.room.code, /^[A-HJ-NP-Z2-9]{4}$/);
  assert.equal(red.room.code, blue.room.code);
  assert.equal(blue.side, 'I');
  assert.equal(red.side, 'R');
  assert.equal((await call()).rooms[0].players.length, 2);
  assert.equal((await call(path + '/join', { playerName: 'Tercero' })).status, 409);
  assert.equal((await call(path)).status, 403);
  const b = await startRoom(call, room);
  const a = await call(path, undefined, blue.token);
  assert.equal(b.room.state, 'playing');
  assert.deepEqual(a.game.pieces, b.game.pieces);
  assert.equal(a.game.characters.I, 'cuy');
  assert.equal(a.game.players.I.hand.length, 3);
  assert.equal(b.game.players.R.hand.length, 3);
  assert.deepEqual(a.game.players.R.hand, []);
  assert.deepEqual(b.game.players.I.hand, []);
  assert.ok(b.game.players.I.deck.every(value => value === null));
  assert.equal(a.deadline, b.deadline);
  const piece = a.game.pieces.find(piece => rules.moves(a.game, piece.id).length);
  const cell = rules.moves(a.game, piece.id)[0];
  const move = { type: 'move', piece: piece.id, cell, version: a.version };
  assert.equal((await call(path + '/action', move, red.token)).status, 409);
  assert.equal((await call(path + '/action', { ...move, cell: 'Z99' }, blue.token)).status, 400);
  const moved = await call(path + '/action', move, blue.token);
  assert.equal((await call(path + '/action', move, blue.token)).status, 409);
  const mirrored = await call(path + '?after=' + a.version, undefined, red.token);
  assert.deepEqual(mirrored.game.pieces, moved.game.pieces);
  assert.equal(rules.piece(mirrored.game, piece.id).cell, cell);
  assert.equal((await call(path + '?after=' + moved.version, undefined, red.token)).game, null);
});

test('la espera y reconexión conservan la partida hasta que un jugador abandona', async t => {
  const { call, advance } = await serverFor(t);
  const room = await openRoom(call);
  const { blue, red, path } = room;
  await startRoom(call, room);
  advance(42_000);
  const resumed = await call(path, undefined, blue.token);
  assert.equal(resumed.game.turn, 'R');
  assert.equal(resumed.room.players[1].connected, false);
  const rejoined = await call(path, undefined, red.token);
  assert.equal(rejoined.room.players[1].connected, true);
  assert.equal((await call(path + '/leave', {}, blue.token)).ok, true);
  const finished = await call(path, undefined, red.token);
  assert.equal(finished.game.reason, 'abandono');
  assert.equal(finished.game.winner, 'R');
  assert.deepEqual((await call()).rooms, []);
});

test('las salas rechazan un rescate guardado fuera de la zona del jugador', async t => {
  const makeGame = rules.makeGame;
  t.mock.method(rules, 'makeGame', (...args) => {
    const game = makeGame(...args);
    rules.piece(game, 'I1').cell = null;
    rules.piece(game, 'R1').cell = null;
    game.players.I.savedRescues.push(game.players.I.ownTurns);
    return game;
  });
  const { call } = await serverFor(t);
  const room = await openRoom(call);
  const { blue, red, path } = room;
  const { version } = await startRoom(call, room);
  const act = body => call(path + '/action', body, blue.token);
  const started = await act({ type: 'savedRescue', version });
  assert.equal(started.status, 200);
  const place = { type: 'rescue', piece: 'I1', version: started.version };
  for (const cell of ['C6', 'A10']) {
    assert.equal((await act({ ...place, cell })).status, 400);
  }
  const result = await act({ ...place, cell: 'A2' });
  assert.equal(result.status, 200);
  assert.equal(rules.piece(result.game, 'I1').cell, 'A2');
  assert.deepEqual(result.game.players.I.savedRescues, []);
  const rival = await call(path, undefined, red.token);
  assert.equal(rules.piece(rival.game, 'I1').cell, 'A2');
});


test('el directorio solo muestra salas creadas y conserva la ilustración del reto', async t => {
  const { call } = await serverFor(t);
  assert.deepEqual((await call()).rooms, []);
  const host = await call('', { playerName: 'Killa', name: 'Reto', arena: 'condor' });
  const [listing] = (await call()).rooms;
  assert.equal(listing.arena, 'condor');
  assert.equal(listing.players.filter(player => player.name).length, 1);
  const guest = await call('/' + host.room.code + '/join', { playerName: 'Inti', arena: 'terrazas' });
  assert.equal(guest.room.arena, 'condor');
  await call('/' + host.room.code + '/leave', {}, host.token);
  await call('/' + host.room.code + '/leave', {}, guest.token);
  assert.deepEqual((await call()).rooms, []);
});

test('los cosméticos del avatar se validan y el rival los ve en la sala', async t => {
  const { call } = await serverFor(t);
  const host = await call('', { playerName: 'Killa', name: 'Estilo',
    cosmetics: { bandera: 'sol', efecto: 'hack', accesorios: ['cape', 'glasses', 'cape', 'jetpack'], deluxe: 'crown' } });
  const guest = await call('/' + host.room.code + '/join', { playerName: 'Inti', cosmetics: 'no' });
  const seen = guest.room.players.find(player => player.name === 'Killa');
  assert.deepEqual(seen.cosmetics, { bandera: 'sol', efecto: null, accesorios: ['glasses', 'cape'], deluxe: 'crown' });
  const plain = guest.room.players.find(player => player.name === 'Inti');
  assert.deepEqual(plain.cosmetics, { bandera: null, efecto: null, accesorios: [], deluxe: null });
});

test('el chat se comparte entre sesiones y la presencia caduca al salir del vestíbulo', async t => {
  const { call, advance } = await serverFor(t);
  const lobby = body => call('', body, undefined, 'lobby');
  const first = { session: 'a'.repeat(32), name: 'Killa', avatar: 'llama' };
  const second = { session: 'b'.repeat(32), name: 'Inti' };
  await lobby({ ...first, message: '¿Un reto?' });
  assert.equal((await lobby({ ...first, message: 'Otro mensaje' })).status, 429);
  const state = await lobby(second);
  assert.deepEqual(state.messages, [{ name: 'Killa', text: '¿Un reto?' }]);
  assert.deepEqual(state.players, [{ name: 'Killa', avatar: 'llama', xp: 0 }, { name: 'Inti', avatar: 'otorongo', xp: 0 }]);
  advance(15_000);
  assert.deepEqual((await lobby(second)).players, [{ name: 'Inti', avatar: 'otorongo', xp: 0 }]);
});


test('las salas publican el grado militar y limitan la experiencia enviada por el cliente', async t => {
  const { call } = await serverFor(t);
  const host = await call('', { playerName: 'Alfredo', xp: 449 });
  const path = '/' + host.room.code;
  await call(path + '/join', { playerName: 'Rival', xp: 999999 });
  const snapshot = await call(path, undefined, host.token);
  const [first, second] = snapshot.room.players;
  assert.equal(first.xp, 449);
  assert.equal(first.level, 6);
  assert.equal(first.rank, 'Sargento Segundo');
  assert.equal(first.remainingXp, 1);
  assert.equal(second.xp, 2660);
  assert.equal(second.level, 20);
  assert.equal(second.rank, 'Gran Mariscal');
  assert.equal(second.isMax, true);
});


test('la elección de bando reasigna las sesiones y habilita todo el plantel antes de iniciar', async t => {
  const { call } = await serverFor(t);
  const { blue, red, path } = await openRoom(call, true);
  const ready = (token, character, power) => call(path + '/ready', { ready: true, character, power }, token);
  const pick = (token, faction) => call(path + '/faction', { faction }, token);
  assert.equal((await ready(blue.token, 'gato', 'fire')).status, 409);
  assert.equal((await pick(blue.token, 'R')).faction.assignment, null);
  const rival = await pick(red.token, 'I');
  assert.equal(rival.side, 'I');
  assert.equal(rival.faction.assignment, 'chosen');
  const host = await call(path, undefined, blue.token);
  assert.equal(host.side, 'R');
  assert.equal(host.room.players.find(player => player.side === 'R').name, 'Alfredo');
  assert.equal((await ready(blue.token, 'panda', 'fire')).status, 400);
  assert.equal((await ready(blue.token, 'gato', 'electric')).room.state, 'waiting');
  await ready(red.token, 'guacamayo', 'frost');
  assert.equal((await call(path + '/start', {}, red.token)).status, 403);
  await call(path + '/start', {}, blue.token);
  const { game } = await call(path, undefined, red.token);
  assert.deepEqual(game.characters, { I: 'guacamayo', R: 'gato' });
  assert.equal(game.players.I.power, 'frost');
  assert.equal(game.players.R.power, 'electric');
  assert.equal(game.players.I.hand.length, 3);
  assert.deepEqual(game.players.R.hand, []);
});

test('la moneda asigna bandos opuestos y una nueva pareja vuelve a elegir', async t => {
  const { call } = await serverFor(t);
  for (const secondChoice of ['R', 'coin']) {
    const { blue, red, path } = await openRoom(call, true);
    await call(path + '/faction', { faction: 'R' }, blue.token);
    const second = await call(path + '/faction', { faction: secondChoice }, red.token);
    const first = await call(path, undefined, blue.token);
    assert.equal(second.faction.assignment, 'coin');
    assert.equal(first.faction.assignment, 'coin');
    assert.notEqual(first.side, second.side);
    await call(path + '/ready', { ready: true, character: 'gallo', power: 'fire' }, blue.token);
    await call(path + '/leave', {}, red.token);
    const waiting = await call(path, undefined, blue.token);
    assert.deepEqual(waiting.faction, { choice: null, assignment: null });
    assert.equal(waiting.room.players.find(player => player.side === first.side).ready, false);
  }
});


test('el anfitrión elige el modo, el cambio pide nuevas confirmaciones y el modo llega al motor', async t => {
  const { call } = await serverFor(t);
  const room = await openRoom(call);
  const { blue, red, path } = room;
  assert.equal(blue.host, true);
  assert.equal(red.host, false);
  assert.equal((await call(path + '/mode', { mode: 'no-time' }, red.token)).status, 403);
  assert.equal((await call(path + '/mode', { mode: 'turbo' }, blue.token)).status, 400);
  await call(path + '/ready', { ready: true, character: 'cuy', power: 'fire' }, blue.token);
  await call(path + '/ready', { ready: true, character: 'gato', power: 'fire' }, red.token);
  const changed = await call(path + '/mode', { mode: 'no-specials' }, blue.token);
  assert.equal(changed.room.mode, 'no-specials');
  assert.ok(changed.room.players.every(player => !player.ready));
  assert.ok(changed.messages.some(entry => entry.system && entry.text.includes('No Especiales')));
  assert.equal((await call(path + '/start', {}, blue.token)).status, 409);
  await call(path + '/ready', { ready: true, character: 'cuy', power: 'fire' }, blue.token);
  await call(path + '/ready', { ready: true, character: 'gato', power: 'fire' }, red.token);
  const started = await call(path + '/start', {}, blue.token);
  assert.equal(started.room.state, 'playing');
  assert.equal(started.game.mode, 'no-specials');
  assert.equal(started.game.players.I.charge, 0);
  const again = await call(path + '/start', {}, blue.token);
  assert.equal(again.version, started.version, 'un segundo inicio no reinicia la partida');
});

test('No Tiempo no tiene reloj general ni de decisión; Muerte súbita dura 60 segundos', async t => {
  const { call, wait } = await serverFor(t);
  for (const [mode, deadline] of [['no-time', null], ['sudden-death', 60_000]]) {
    const room = await openRoom(call);
    const { blue, red, path } = room;
    await call(path + '/mode', { mode }, blue.token);
    const game = await startRoom(call, room);
    assert.equal(game.deadline === null ? null : game.deadline - game.startedAt, deadline);
    if (mode === 'no-time') {
      assert.equal(game.decisionDeadline, null);
      await wait(30 * 60_000, [red.token, blue.token], path);
      const later = await call(path, undefined, blue.token);
      assert.equal(later.game.phase, 'turn');
      assert.equal(later.game.turn, 'I');
    } else {
      await wait(61_000, [red.token, blue.token], path);
      const later = await call(path, undefined, blue.token);
      assert.equal(later.game.phase, 'end');
      assert.equal(later.game.reason, 'límite de tiempo');
    }
    await call(path + '/leave', {}, blue.token);
  }
});

test('el chat de sala registra mensajes de jugadores y avisos del sistema', async t => {
  const { call } = await serverFor(t);
  const { blue, red, path } = await openRoom(call);
  const sent = await call(path + '/chat', { text: '¡Suerte!' }, red.token);
  assert.deepEqual(sent.messages.at(-1), { system: false, name: 'Rival', text: '¡Suerte!' });
  assert.equal((await call(path + '/chat', { text: 'otra' }, red.token)).status, 429);
  assert.ok(sent.messages.some(entry => entry.system && entry.text === 'Rival entró a la sala.'));
  await call(path + '/leave', {}, red.token);
  const after = await call(path, undefined, blue.token);
  assert.ok(after.messages.some(entry => entry.system && entry.text === 'Rival salió de la sala.'));
});

test('inicio automático tras 120 s de inactividad del invitado conectado', async t => {
  const { call, wait } = await serverFor(t);
  const { blue, red, path } = await openRoom(call);
  const both = ms => wait(ms, [blue.token, red.token], path);
  // Sin anfitrión listo no hay cuenta regresiva.
  assert.equal((await call(path, undefined, blue.token)).autoStartAt, null);
  await call(path + '/ready', { ready: true, character: 'cuy', power: 'fire' }, blue.token);
  const waiting = await call(path, undefined, blue.token);
  assert.ok(waiting.autoStartAt > 0);
  // La actividad del invitado reinicia el plazo; las consultas automáticas no.
  await both(60_000);
  await call(path + '/loadout', { character: 'gato', power: 'frost' }, red.token);
  await both(110_000);
  assert.equal((await call(path, undefined, blue.token)).room.state, 'waiting');
  await both(10_000);
  const started = await call(path, undefined, blue.token);
  assert.equal(started.room.state, 'playing');
  assert.equal(started.game.characters.R, 'gato');
  assert.ok(started.messages.some(entry => entry.text.includes('automáticamente')));
});

test('no hay inicio automático con plaza vacía, invitado desconectado o anfitrión que cancela', async t => {
  const { call, wait } = await serverFor(t);
  const host = await call('', { playerName: 'Solo' });
  const path = '/' + host.room.code;
  await call(path + '/ready', { ready: true, character: 'cuy', power: 'fire' }, host.token);
  await wait(130_000, [host.token], path);
  const alone = await call(path, undefined, host.token);
  assert.equal(alone.room.state, 'waiting');
  assert.equal(alone.autoStartAt, null);
  await call(path + '/join', { playerName: 'Lento' });
  // Invitado desconectado: deja de consultar; no cuenta como inactividad ni inicia la partida.
  await wait(20_000, [host.token], path);
  assert.equal((await call(path, undefined, host.token)).autoStartAt, null);
  await wait(110_000, [host.token], path);
  const gone = await call(path, undefined, host.token);
  assert.equal(gone.room.state, 'waiting');
  assert.equal(gone.room.players.filter(player => player.name).length, 1, 'la plaza vacía no inicia');
  const second = await call(path + '/join', { playerName: 'Otro' });
  await call(path + '/ready', { ready: true, character: 'cuy', power: 'fire' }, host.token);
  await call(path + '/ready', { ready: false, character: 'cuy', power: 'fire' }, host.token);
  await wait(130_000, [host.token, second.token], path);
  const cancelled = await call(path, undefined, host.token);
  assert.equal(cancelled.room.state, 'waiting');
  assert.equal(cancelled.autoStartAt, null);
});

test('el invitado inactivo que no eligió bando recibe el contrario y valores por defecto', async t => {
  const { call, wait } = await serverFor(t);
  const { blue, red, path } = await openRoom(call, true);
  await call(path + '/faction', { faction: 'R' }, blue.token);
  const ready = await call(path + '/ready', { ready: true, character: 'gato', power: 'frost' }, blue.token);
  assert.equal(ready.room.state, 'waiting');
  assert.equal((await call(path + '/start', {}, blue.token)).status, 409);
  const waiting = await call(path, undefined, blue.token);
  assert.ok(waiting.autoStartAt > 0, 'la cuenta empieza aunque el invitado no haya elegido bando');
  await wait(125_000, [blue.token, red.token], path);
  const started = await call(path, undefined, red.token);
  assert.equal(started.room.state, 'playing');
  assert.equal(started.side, 'I');
  assert.deepEqual(started.game.characters, { I: 'llama', R: 'gato' });
  assert.equal(started.game.players.I.hand.length, 3);
});

test('ambos confirman, cualquiera cancela y el reloj del combate espera a las dos cargas', async t => {
  const { call, advance } = await serverFor(t);
  const { blue, red, path } = await openRoom(call, false, true);
  const ready = (token, value) => call(path + '/ready', { ready: value, character: 'cuy', power: 'fire' }, token);
  const load = (token, countdown) => call(path + '/loaded', { countdown }, token);
  assert.equal((await ready(blue.token, true)).countdown, null);
  const first = await ready(red.token, true);
  assert.equal(first.countdown.at - first.serverTime, 3000);
  assert.deepEqual((await call(path, undefined, blue.token)).countdown, first.countdown);
  assert.equal((await call(path + '/start', {}, blue.token)).room.state, 'waiting');
  assert.equal((await load(blue.token, first.countdown.id)).status, 409);
  advance(1000);
  const cancelled = await ready(red.token, false);
  assert.equal(cancelled.countdown, null);
  assert.equal(cancelled.room.players.find(player => player.side === blue.side).ready, true);
  assert.equal(cancelled.room.players.find(player => player.side === red.side).ready, false);
  const next = await ready(red.token, true);
  assert.notEqual(next.countdown.id, first.countdown.id);
  advance(3000);
  assert.equal((await ready(blue.token, false)).status, 409);
  assert.equal((await load(red.token, first.countdown.id)).status, 409);
  const firstLoaded = await load(blue.token, next.countdown.id);
  assert.equal(firstLoaded.startedAt, null);
  assert.equal(firstLoaded.deadline, null);
  assert.equal((await load(blue.token, next.countdown.id)).game, null);
  advance(1500);
  const started = await load(red.token, next.countdown.id);
  assert.equal(started.room.state, 'playing');
  assert.equal(started.countdown, null);
  assert.equal(started.startedAt, started.serverTime);
  assert.equal(started.deadline - started.startedAt, 600_000);
  assert.equal((await call(path, undefined, blue.token)).startedAt, started.startedAt);
});

test('si falta una carga la sala vuelve a la espera sin iniciar combate', async t => {
  const { call, wait, advance } = await serverFor(t);
  const { blue, red, path } = await openRoom(call, false, true);
  const ready = { ready: true, character: 'cuy', power: 'fire' };
  await call(path + '/ready', ready, blue.token);
  const { countdown } = await call(path + '/ready', ready, red.token);
  advance(3000);
  await call(path + '/loaded', { countdown: countdown.id }, blue.token);
  await wait(25_000, [blue.token, red.token], path);
  const snapshot = await call(path, undefined, blue.token);
  assert.equal(snapshot.game, null);
  assert.equal(snapshot.countdown, null);
  assert.ok(snapshot.room.players.every(player => !player.ready));
});

test('el estado del servidor anuncia las funciones de la sala', async t => {
  const { base } = await serverFor(t);
  const health = await (await fetch(base + 'health')).json();
  assert.equal(health.status, 'ok');
  assert.deepEqual(health.features, ['modos', 'anfitrion', 'inicio-automatico', 'chat-sala', 'codigos-4', 'cuenta-regresiva']);
});
