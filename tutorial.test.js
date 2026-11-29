'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('./game');
const { chapters, start, step, shouldPass } = require('./tutorial');

const practiceFor = id => start(rules, chapters.find(chapter => chapter.id === id));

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
