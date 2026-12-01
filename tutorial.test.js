'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('./game');
const { chapters, start, step, scriptedAction } = require('./tutorial');

const practiceFor = id => start(rules, chapters.find(chapter => chapter.id === id));
const shouldPass = (rules, practice) => scriptedAction(rules, practice)?.index === null;

function runScript(practice) {
  for (let action = scriptedAction(rules, practice); action; action = scriptedAction(rules, practice)) {
    const applied = action.type === 'nextTurn' ? rules.nextTurn(practice.game) : rules.reveal(practice.game, action.index);
    assert.ok(applied);
  }
}

test('las cuatro nuevas misiones se practican antes del capítulo final', () => {
  assert.deepEqual(chapters.map(({ id }) => id), ['move', 'cards', 'power', 'search', 'decisive', 'cannon', 'rescue', 'win']);
});

test('el movimiento enseña casillas vecinas y termina con una jugada legal', () => {
  const practice = practiceFor('move');
  const { game, chapter } = practice;
  assert.deepEqual(step(rules, practice).cells, [chapter.ally]);
  const options = step(rules, practice, 'I1');
  assert.deepEqual(options.cells, [chapter.ally, ...rules.moves(game, 'I1')]);
  assert.ok(rules.move(game, 'I1', options.cell));
  assert.equal(step(rules, practice).done, true);
  assert.equal(game.phase, 'turn');
});

test('el capítulo de cartas comienza en combate y enseña un combo de Refuerzo', () => {
  const practice = practiceFor('cards');
  const { game } = practice;
  assert.equal(rules.actor(game), 'I');
  assert.equal(step(rules, practice).target, 'card');
  assert.ok(rules.reveal(game, 0));
  assert.equal(shouldPass(rules, practice), true);
  assert.ok(rules.reveal(game, null));
  assert.equal(rules.projected(game).attacker, 1);
  assert.equal(step(rules, practice).target, 'card');
  assert.ok(rules.reveal(game, 1));
  const battle = game.events.find(event => event.type === 'battle');
  assert.equal(battle.force[0], 3);
  assert.equal(step(rules, practice).done, true);
  assert.equal(rules.remaining(game, 'R'), 1);
  assert.equal(game.phase, 'turn');
});

test('el capítulo de poder usa el emblema y el ataque especial del motor', () => {
  const practice = practiceFor('power');
  const { game, chapter } = practice;
  assert.equal(game.players.I.charge, rules.POWERS.fire.charges);
  assert.equal(step(rules, practice, 'I1').target, 'power');
  assert.deepEqual(step(rules, practice, 'I1', true).cells, [chapter.rival]);
  assert.ok(rules.specialAttack(game, 'I1', 'R1'));
  assert.equal(rules.projected(game).attacker, 3);
  assert.equal(game.players.I.charge, 0);
  assert.equal(step(rules, practice).done, true);
  assert.equal(shouldPass(rules, practice), false);
});

test('el capítulo de victoria pide reforzar el último combate y lo cierra por eliminación', () => {
  const practice = practiceFor('win');
  const { game, chapter } = practice;
  assert.equal(rules.remaining(game, 'R'), 1);
  assert.equal(step(rules, practice, 'I1').cell, chapter.rival);
  assert.ok(rules.attack(game, 'I1', 'R1'));
  assert.equal(shouldPass(rules, practice), true);
  assert.ok(rules.reveal(game, null));
  assert.equal(shouldPass(rules, practice), false);
  assert.equal(step(rules, practice).target, 'card');
  assert.ok(rules.reveal(game, 0));
  assert.equal(shouldPass(rules, practice), true);
  assert.ok(rules.reveal(game, null));
  assert.equal(shouldPass(rules, practice), true);
  assert.ok(rules.reveal(game, null));
  assert.equal(game.reason, 'eliminación');
  assert.equal(game.winner, 'I');
  assert.equal(step(rules, practice).done, true);
});

test('Exploración suma fuerza y reemplaza la misma ranura al terminar el combate', () => {
  const practice = practiceFor('search');
  const { game } = practice;
  assert.equal(step(rules, practice).card, 'search');
  assert.deepEqual(rules.searchOptions(game, 'I'), ['weaken', 'major']);
  assert.ok(rules.reveal(game, 0, 'major'));
  assert.equal(rules.projected(game).attacker, 1);
  assert.equal(game.players.I.hand[0], null);
  runScript(practice);
  assert.equal(game.players.I.hand[0], 'major');
  assert.match(step(rules, practice).text, /Refuerzo mayor/);
  assert.equal(step(rules, practice).done, true);
});

test('Golpe decisivo vence al Refuerzo mayor del rival', () => {
  const practice = practiceFor('decisive');
  const { game } = practice;
  assert.equal(step(rules, practice).card, 'decisive');
  assert.ok(rules.reveal(game, 0));
  runScript(practice);
  const battle = game.events.find(event => event.type === 'battle');
  assert.deepEqual(battle.force, [0, 2]);
  assert.equal(battle.decisiveWin, true);
  assert.equal(rules.piece(game, 'R1').cell, null);
  assert.equal(step(rules, practice).done, true);
});

test('el cañón se invoca, dispara a distancia desde el siguiente turno y gana un avance separado', () => {
  const practice = practiceFor('cannon');
  const { game } = practice;
  assert.equal(step(rules, practice).card, 'cannon');
  assert.ok(rules.reveal(game, 0));
  assert.equal(rules.piece(game, 'I1').cannon, true);
  assert.equal(rules.projected(game).attacker, 2);
  runScript(practice);
  assert.equal(game.players.I.ownTurns, 2);
  const origin = rules.piece(game, 'I1').cell;
  const target = step(rules, practice, 'I1').cell;
  assert.equal(rules.adjacent(origin, target), false);
  assert.ok(rules.attack(game, 'I1', 'R2'));
  runScript(practice);
  assert.equal(game.phase, 'bonus');
  assert.equal(rules.piece(game, 'I1').cell, origin);
  assert.ok(rules.move(game, 'I1', step(rules, practice, 'I1').cell));
  assert.equal(rules.turnActions(game).move, 'ready');
  assert.equal(step(rules, practice).done, true);
});

test('la misión de estrellas acepta el rescate inmediato y enseña el guardado en el siguiente turno', () => {
  for (const save of [false, true]) {
    const practice = practiceFor('rescue');
    const { game } = practice;
    assert.ok(rules.move(game, 'I1', step(rules, practice, 'I1').cell));
    assert.equal(game.phase, 'rescue');
    if (save) {
      assert.ok(rules.rescue(game, null));
      assert.equal(rules.startSavedRescue(game), false);
      runScript(practice);
      assert.equal(step(rules, practice).target, 'savedRescue');
      assert.ok(rules.startSavedRescue(game));
    }
    const placement = step(rules, practice, 'I2');
    assert.ok(placement.cells.every(cell => rules.CELLS[cell].zone === 'I'));
    assert.ok(rules.rescue(game, 'I2', placement.cell));
    assert.equal(step(rules, practice).done, true);
  }
});
