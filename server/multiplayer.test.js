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
  return { call, advance: ms => { time += ms; } };
}

async function openRoom(call, factions = false) {
  const blue = await call('', { playerName: 'Alfredo', name: 'Duelo en los Andes', factions });
  const path = '/' + blue.room.code;
  const red = await call(path + '/join', { playerName: 'Rival' });
  return { blue, red, path };
}

async function startRoom(call, { blue, red, path }) {
  const a = await call(path + '/ready', { ready: true, character: 'cuy', power: 'fire' }, blue.token);
  assert.equal(a.room.state, 'waiting');
  return call(path + '/ready', { ready: true, character: 'tigrillo', power: 'frost' }, red.token);
}

test('dos jugadores comparten tablero, cada uno recibe solo su mano y el servidor valida el turno y la versión', async t => {
  const { call } = await serverFor(t);
  const room = await openRoom(call);
  const { blue, red, path } = room;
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
  const { game } = await ready(red.token, 'guacamayo', 'frost');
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
