const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('./game.js');

const setup = (I = [], R = []) => G.makeGame({ I: I.slice().reverse(), R: R.slice().reverse() });
const result = s => s.events.findLast(e => e.type === 'battle');
function stage(s, useMove = true) {
  if (useMove) assert.equal(G.move(s, 'I5', 'C6'), true);
  else G.piece(s, 'I5').cell = 'C6';
  assert.equal(G.attack(s, 'I5', 'R4'), true);
}
function reveal(s, d1 = null, a1 = null, d2 = null, a2 = null) {
  for (const card of [d1, a1, d2, a2]) assert.equal(G.reveal(s, card), true);
}

test('27 hexágonos, 8 piezas por bando, 28 cartas y reserva de tres', () => {
  const s = G.makeGame();
  assert.equal(Object.keys(G.CELLS).length, 27);
  assert.equal(G.remaining(s, 'I'), 8);
  assert.equal(G.remaining(s, 'R'), 8);
  assert.equal(G.HAND_SIZE, 3);
  assert.equal(G.CARDS.search.count, 4);
  assert.equal(Object.values(G.CARDS).reduce((n, c) => n + c.count, 0), 28);
  for (const side of ['I', 'R']) {
    assert.equal(s.players[side].hand.filter(Boolean).length, 3);
    assert.equal(s.players[side].deck.length, 25);
  }
});

test('un solo movimiento normal por turno y un ataque permitido', () => {
  const s = setup(['boost']);
  stage(s);
  assert.equal(G.move(s, 'I1', 'A4'), false);
  reveal(s, null, 0);
  assert.equal(G.piece(s, 'I5').cell, 'C8');
  assert.equal(G.nextTurn(s), true);
  assert.equal(G.nextTurn(s), true);
  assert.equal(G.move(s, 'I1', 'A4'), true);
});

test('Combo de dos Refuerzos añade un +1 extraordinario', () => {
  const s = setup(['boost', 'boost']);
  stage(s);
  reveal(s, null, 0, null, 1);
  assert.deepEqual(result(s).force, [3, 0]);
  assert.equal(result(s).combos.I, 1);
  assert.equal(s.events.some(e => e.type === 'combo-card'), true);
});

test('Combo del defensor también aporta +1, incluso con Debilitar', () => {
  const s = setup([], ['weaken', 'weaken']);
  stage(s, false);
  reveal(s, 0, null, 1);
  assert.deepEqual(result(s).force, [0, 1]);
  assert.equal(result(s).combos.R, 1);
  assert.equal(G.piece(s, 'I5').cell, null);
  assert.equal(G.piece(s, 'R4').cell, 'C6');
});

test('un Golpe decisivo por bando se neutraliza', () => {
  const s = setup(['decisive'], ['decisive']);
  stage(s, false);
  reveal(s, 0, 0);
  assert.equal(result(s).advantage, 0);
  assert.equal(result(s).decisiveWin, false);
  assert.equal(result(s).removed.length, 2);
  assert.equal(s.phase, 'turn');
});

test('un Golpe decisivo sin respuesta activa el remate para cualquier bando', () => {
  for (const side of ['I', 'R']) {
    const s = setup([side === 'I' ? 'decisive' : 'major'], [side === 'R' ? 'decisive' : 'major']);
    stage(s);
    reveal(s, 0, 0);
    assert.equal(result(s).winner, side);
    assert.equal(result(s).decisiveWin, true);
    assert.equal(result(s).removed.length, 1);
  }
});

test('dos decisivos superan a un decisivo enemigo', () => {
  const s = setup(['decisive', 'decisive'], ['decisive']);
  stage(s, false);
  reveal(s, 0, 0, null, 1);
  assert.equal(result(s).advantage, 1);
  assert.equal(result(s).decisiveWin, false);
  assert.equal(s.phase, 'combo');
});

test('Combo decisivo atacante elimina dos objetivos y valida la selección', () => {
  const s = setup(['decisive', 'decisive']);
  stage(s);
  reveal(s, null, 0, null, 1);
  assert.equal(s.phase, 'combo');
  assert.equal(G.comboTargets(s).includes('R3'), true);
  assert.equal(G.comboEliminate(s, 'I1'), false);
  assert.equal(G.comboEliminate(s, 'R3'), true);
  assert.equal(G.remaining(s, 'R'), 6);
  assert.equal(G.piece(s, 'R4').cell, null);
  assert.equal(G.piece(s, 'R3').cell, null);
  assert.equal(G.piece(s, 'I5').cell, 'C8');
});

test('Combo decisivo defensor elimina atacante y una ficha adicional', () => {
  const s = setup([], ['decisive', 'decisive']);
  stage(s, false);
  reveal(s, 0, null, 1);
  assert.equal(s.battle.combo.side, 'R');
  assert.equal(G.comboEliminate(s, 'I1'), true);
  assert.equal(G.piece(s, 'I5').cell, null);
  assert.equal(G.piece(s, 'I1').cell, null);
  assert.equal(G.piece(s, 'R4').cell, 'C6');
});

test('la segunda eliminación es opcional', () => {
  const s = setup(['decisive', 'decisive']);
  stage(s, false);
  reveal(s, null, 0, null, 1);
  assert.equal(G.comboEliminate(s, null), true);
  assert.equal(G.remaining(s, 'R'), 7);
  assert.equal(s.phase, 'turn');
});

test('Combo decisivo puede terminar por eliminación total', () => {
  const s = setup(['decisive', 'decisive']);
  for (const p of s.pieces) if (p.side === 'R' && !['R3', 'R4'].includes(p.id)) p.cell = null;
  stage(s, false);
  reveal(s, null, 0, null, 1);
  assert.equal(G.comboEliminate(s, 'R3'), true);
  assert.equal(s.phase, 'end');
  assert.equal(s.winner, 'I');
});

test('Exploración exige una selección válida y ocupa su ranura tras la batalla', () => {
  const s = setup();
  s.players.I.hand = ['search', 'boost', 'major'];
  s.players.I.deck = ['decisive', 'major'];
  stage(s, false);
  assert.equal(G.reveal(s, null), true);
  assert.deepEqual(G.searchOptions(s, 'I'), ['major', 'decisive']);
  assert.equal(G.reveal(s, 0), false);
  assert.equal(G.reveal(s, 0, 'cannon'), false);
  assert.equal(G.reveal(s, 0, 'decisive'), true);
  assert.equal(s.players.I.hand[0], null);
  assert.equal(G.reveal(s, null), true);
  assert.equal(G.reveal(s, 0), false);
  assert.equal(G.reveal(s, 1), true);
  assert.equal(s.players.I.hand[0], 'decisive');
  assert.equal(s.players.I.deck.includes('decisive'), false);
  assert.equal(result(s).force[0], 2);
});

test('dos Exploraciones reservan dos cartas distintas disponibles en el mazo', () => {
  const s = setup();
  s.players.I.hand = ['search', 'search', 'boost'];
  s.players.I.deck = ['decisive', 'major'];
  stage(s, false);
  assert.equal(G.reveal(s, null), true);
  assert.equal(G.reveal(s, 0, 'decisive'), true);
  assert.equal(G.reveal(s, null), true);
  assert.deepEqual(G.searchOptions(s, 'I'), ['major']);
  assert.equal(G.reveal(s, 1, 'decisive'), false);
  assert.equal(G.reveal(s, 1, 'major'), true);
  assert.equal(s.players.I.hand[0], 'decisive');
  assert.equal(s.players.I.hand[1], 'major');
  assert.equal(result(s).combos.I, 1);
});

test('no se puede jugar la tercera carta en el mismo enfrentamiento', () => {
  const s = setup(['boost', 'boost', 'boost']);
  stage(s, false);
  reveal(s, null, 0, null, 1);
  const activated = s.events.filter(e => e.type === 'reveal' && e.side === 'I');
  assert.equal(activated.length, 2);
  assert.equal(G.reveal(s, 2), false);
});

test('se rellena la reserva sin reemplazar la carta no utilizada', () => {
  const s = setup(['boost', 'major', 'weaken', 'decisive', 'search']);
  const saved = s.players.I.hand[2];
  stage(s, false);
  reveal(s, null, 0, null, 1);
  assert.equal(s.players.I.hand.filter(Boolean).length, 3);
  assert.equal(s.players.I.hand[2], saved);
  assert.equal(s.events.some(e => e.type === 'draw' && e.side === 'I'), true);
});

test('ganador al finalizar la ronda 12 según fichas supervivientes', () => {
  const s = setup();
  G.piece(s, 'R8').cell = null;
  for (let n = 0; n < 24; n++) assert.equal(G.nextTurn(s), true);
  assert.equal(s.round, 12);
  assert.equal(s.winner, 'I');
});

// === Reglas v0.15: base 0, cañón inmediato y ataques especiales ===
const ready = (s, side = 'I') => { s.players[side].charge = G.CHARGE_MAX; };

test('todas las fichas tienen fuerza base 0: sin cartas, el empate elimina a ambas', () => {
  const s = setup();
  stage(s, false);
  reveal(s);
  assert.deepEqual(result(s).force, [0, 0]);
  assert.equal(G.piece(s, 'I5').cell, null);
  assert.equal(G.piece(s, 'R4').cell, null);
  assert.equal(G.VANGUARD, undefined);
});

test('cada ficha conoce su animal', () => {
  const s = setup();
  assert.equal(G.piece(s, 'I5').animal, 'tigrillo');
  assert.equal(G.piece(s, 'R4').animal, 'gallo');
  assert.equal(Object.keys(G.SPECIALS).length, 8);
  for (const power of Object.values(G.SPECIALS)) assert.equal(power, G.FIRE_POWER);
});

test('un cañón ya formado ataca a cualquier distancia con +2', () => {
  const s = setup();
  G.piece(s, 'I1').cannon = true;
  assert.equal(G.attack(s, 'I1', 'R8'), true);
  reveal(s);
  assert.deepEqual(result(s).force, [2, 0]);
  assert.equal(s.phase, 'bonus');
});

test('el cañón victorioso elige su avance incluso contra un vecino y conserva el movimiento normal', () => {
  const s = setup();
  const cannon = G.piece(s, 'I5');
  cannon.cell = 'C6';
  cannon.cannon = true;
  assert.equal(G.attack(s, cannon.id, 'R4'), true);
  reveal(s);
  assert.equal(s.phase, 'bonus');
  assert.equal(cannon.cell, 'C6');
  assert.equal(G.winningCannon(s), cannon.id);
  assert.ok(G.moves(s, cannon.id).includes('B5'));
  assert.ok(G.moves(s, cannon.id).includes('D7'));
  assert.equal(G.move(s, cannon.id, 'D7'), true);
  assert.equal(s.events.at(-1).type, 'cannon-advance-end');
  assert.equal(s.events.at(-1).moved, true);
  assert.equal(s.phase, 'turn');
  assert.equal(s.actions, 1);
  assert.equal(G.turnActions(s).move, 'ready');
  assert.equal(G.move(s, cannon.id, 'C6'), true);
  assert.equal(G.turnActions(s).move, 'spent');
  assert.equal(G.move(s, cannon.id, 'B5'), false);
});

test('si el cañón ya se movió, puede omitir el avance extra y el turno queda agotado', () => {
  const s = setup();
  const cannon = G.piece(s, 'I5');
  cannon.cannon = true;
  stage(s);
  reveal(s);
  assert.equal(G.skipBonus(s), true);
  assert.equal(cannon.cell, 'C6');
  assert.equal(s.events.at(-1).type, 'cannon-advance-end');
  assert.equal(s.events.at(-1).moved, false);
  assert.equal(G.turnActions(s).move, 'spent');
  assert.equal(G.turnActions(s).attack, 'spent');
});

test('Invocar cañón transforma al instante la ficha que combate y suma +2', () => {
  const s = setup(['cannon']);
  stage(s);
  assert.equal(G.reveal(s, null), true);
  assert.equal(G.reveal(s, 0), true);
  assert.equal(G.piece(s, 'I5').cannon, true);
  assert.equal(s.events.some(e => e.type === 'summon' && e.piece === 'I5'), true);
  assert.equal(G.reveal(s, null), true);
  assert.equal(G.reveal(s, null), true);
  assert.deepEqual(result(s).force, [2, 0]);
  assert.equal(s.phase, 'turn');
  assert.deepEqual(s.players.I.removed, ['cannon']);
  assert.equal(G.piece(s, 'I5').ready, s.players.I.ownTurns + 1);
});

test('el defensor también puede convertirse en cañón con Invocar cañón', () => {
  const s = setup([], ['cannon']);
  stage(s, false);
  reveal(s, 0);
  assert.equal(G.piece(s, 'R4').cannon, true);
  assert.deepEqual(result(s).force, [0, 2]);
  assert.equal(G.piece(s, 'R4').cell, 'C6');
});

test('la barra se llena 1/3 por turno propio: el ataque especial llega en el turno 3', () => {
  const s = setup();
  G.piece(s, 'I5').cell = 'C6';
  assert.equal(s.players.I.charge, 1);
  assert.deepEqual(G.specialOptions(s, 'I5'), []);
  G.nextTurn(s); G.nextTurn(s);
  assert.equal(s.players.I.charge, 2);
  assert.equal(s.players.R.charge, 1);
  assert.deepEqual(G.specialOptions(s, 'I5'), []);
  G.nextTurn(s); G.nextTurn(s);
  assert.equal(s.players.I.charge, 3);
  assert.equal(G.specialOptions(s, 'I5').some(o => o.target === 'R4' && o.at === 'C6'), true);
  G.nextTurn(s); G.nextTurn(s);
  assert.equal(s.players.I.charge, 3);
});

test('Fuego Victorioso: +3 y la barra vuelve a 0', () => {
  const s = setup();
  ready(s);
  G.piece(s, 'I5').cell = 'C6';
  assert.equal(G.specialAttack(s, 'I5', 'R4'), true);
  assert.equal(s.players.I.charge, 0);
  assert.equal(s.events.some(e => e.type === 'special' && e.power === 'Fuego Victorioso'), true);
  reveal(s);
  assert.deepEqual(result(s).force, [3, 0]);
  G.nextTurn(s);
  G.nextTurn(s);
  assert.equal(s.players.I.charge, 1);
});

test('el ataque especial exige barra llena, solo al atacar y nunca desde un cañón', () => {
  const s = setup();
  G.piece(s, 'I5').cell = 'C6';
  assert.equal(G.specialAttack(s, 'I5', 'R4'), false);
  ready(s);
  G.piece(s, 'I5').cannon = true;
  assert.deepEqual(G.specialOptions(s, 'I5'), []);
  G.piece(s, 'I5').cannon = false;
  assert.equal(G.attack(s, 'I5', 'R4'), true);
  assert.deepEqual(G.specialOptions(s, 'I5'), []);
});

test('los ocho animales de ambos bandos tienen el mismo Fuego Victorioso +3', () => {
  for (const side of ['I', 'R']) for (const animal of G.ROSTER[side]) {
    const s = setup();
    s.turn = side;
    ready(s, side);
    const fighter = s.pieces.find(p => p.side === side && p.animal === animal);
    const enemy = s.pieces.find(p => p.side !== side);
    for (const p of s.pieces) p.cell = null;
    fighter.cell = 'C6';
    enemy.cell = 'C8';
    assert.deepEqual(G.specialOptions(s, fighter.id), [{ target: enemy.id, at: 'C6' }]);
    assert.equal(G.specialAttack(s, fighter.id, enemy.id), true);
    assert.equal(s.actions, 1);
    assert.equal(s.attacked, true);
    assert.equal(s.moved.length, 0);
    assert.equal(fighter.cell, 'C6');
    assert.equal(s.players[side].charge, 0);
    assert.equal(G.cardLimit(s, side), 2);
    assert.equal(G.cardLimit(s, enemy.side), 2);
    reveal(s);
    assert.deepEqual(result(s).force, [3, 0]);
  }
});

test('Fuego Victorioso a dos casillas consume movimiento y ataque con +3 para ambos bandos', () => {
  for (const side of ['I', 'R']) for (const animal of G.ROSTER[side]) {
    const s = setup();
    s.turn = side;
    ready(s, side);
    const p = s.pieces.find(q => q.side === side && q.animal === animal);
    const target = s.pieces.find(q => q.side !== side);
    for (const q of s.pieces) q.cell = null;
    p.cell = 'C4'; target.cell = 'C8';
    assert.deepEqual(G.specialOptions(s, p.id), [{ target: target.id, at: 'C6' }]);
    assert.equal(G.turnActions(s).attack, 'ready');
    assert.equal(G.specialAttack(s, p.id, target.id, 'C6'), true);
    assert.equal(p.cell, 'C6');
    assert.deepEqual(s.moved, [p.id]);
    assert.equal(s.actions, 2);
    assert.equal(s.attacked, true);
    assert.equal(s.players[side].charge, 0);
    assert.equal(G.cardLimit(s, target.side), 2);
    reveal(s);
    assert.deepEqual(result(s).force, [3, 0]);
  }
});
test('Fuego Victorioso lejano rechaza obstáculos, distancia mayor y movimiento consumido', () => {
  const s = setup();
  ready(s);
  const p = G.piece(s,'I1'), target = G.piece(s,'R4'), block = G.piece(s,'I2');
  for (const q of s.pieces) q.cell = null;
  p.cell = 'C4'; target.cell = 'C8'; block.cell = 'C6';
  assert.equal(G.specialAttack(s,p.id,target.id), false);
  block.cell = null; target.cell = 'C10';
  assert.equal(G.specialAttack(s,p.id,target.id), false);
  target.cell = 'C8'; s.moved = ['I2']; s.actions = 1;
  assert.equal(G.specialAttack(s,p.id,target.id), false);
  assert.equal(s.players.I.charge, 3);
  assert.equal(p.cell, 'C4');
  p.cell = 'C6';
  assert.equal(G.specialAttack(s,p.id,target.id), true);
  assert.equal(s.actions, 2);
});
test('Fuego Victorioso permite elegir una aproximación legal o atacar directamente al objetivo', () => {
  const s = setup(); ready(s);
  const p = G.piece(s,'I1'), target = G.piece(s,'R4');
  for (const q of s.pieces) q.cell = null;
  p.cell = 'C4'; target.cell = 'D7';
  const options = G.specialOptions(s,p.id);
  assert.equal(options.length, 2);
  assert.equal(G.specialAttack(s,p.id,target.id,'A2'), false);
  assert.equal(G.specialAttack(s,p.id,target.id), true);
  assert.equal(G.adjacent(p.cell,target.cell), true);
});

test('Fuego Victorioso respeta cartas y combos ordinarios del defensor', () => {
  const s = setup([], ['major', 'major']);
  ready(s);
  G.piece(s, 'I8').cell = 'C6';
  assert.equal(G.specialAttack(s, 'I8', 'R4'), true);
  reveal(s, 0, null, 1, null);
  assert.deepEqual(result(s).force, [3, 5]);
  assert.equal(result(s).winner, 'R');
});

test('Fuego Victorioso no causa una segunda eliminación por sí mismo', () => {
  const s = setup();
  ready(s);
  G.piece(s, 'I1').cell = 'C6';
  G.piece(s, 'I5').cell = 'A4';
  G.piece(s, 'R2').cell = 'D7';
  assert.equal(G.specialAttack(s, 'I1', 'R4'), true);
  reveal(s);
  assert.deepEqual(result(s).removed, ['R4']);
  assert.equal(G.piece(s, 'R2').cell, 'D7');
  assert.equal(s.phase === 'combo', false);
});

test('el límite de tiempo prioriza fichas, cartas activadas y cartas poderosas', () => {
  const cases = [
    { loseR: true, I: [], R: ['major', 'cannon'], winner: 'I', criterion: 'pieces' },
    { I: ['boost', 'weaken'], R: ['decisive'], winner: 'I', criterion: 'cards' },
    { I: ['boost'], R: ['cannon'], winner: 'R', criterion: 'powerful' },
    { I: ['major'], R: ['decisive'], winner: null, criterion: undefined },
  ];
  for (const scenario of cases) {
    const s = setup(scenario.I, scenario.R);
    stage(s, false);
    const first = scenario.R.length ? 0 : null;
    const second = scenario.I.length ? 0 : null;
    assert.equal(G.reveal(s, first), true);
    assert.equal(G.reveal(s, second), true);
    if (scenario.loseR || scenario.I.length === 2) {
      assert.equal(G.reveal(s, scenario.R.length === 2 ? 1 : null), true);
      if (scenario.I.length === 2) {
        // Cuenta activaciones confirmadas independientemente del resultado del combate.
        assert.equal(G.reveal(s, 1), true);
        G.piece(s, 'I5').cell ||= 'C6';
      }
    }
    if (scenario.loseR) G.piece(s, 'R1').cell = null;
    assert.equal(G.finishOnTime(s), true);
    assert.equal(s.phase, 'end');
    assert.equal(s.winner, scenario.winner);
    assert.equal(s.timeResult.criterion, scenario.criterion);
    assert.deepEqual(s.events.slice(-2).map(event => event.type), ['time-cannon', 'end']);
    assert.equal(G.finishOnTime(s), false);
  }
});

test('HUD distingue acciones disponibles, pendientes y consumidas sin exigir un orden', () => {
  const s = setup(['boost']);
  assert.equal(G.turnActions(s).move, 'ready');
  assert.equal(G.turnActions(s).attack, 'waiting');
  assert.equal(G.move(s, 'I5', 'C6'), true);
  assert.deepEqual(G.turnActions(s), { move: 'spent', attack: 'ready' });
  assert.equal(G.attack(s, 'I5', 'R4'), true);
  reveal(s, null, 0);
  assert.equal(s.phase, 'turn');
  assert.deepEqual(G.turnActions(s), { move: 'spent', attack: 'spent' });
});
test('atacar primero conserva el movimiento normal y el turno puede terminar sin jugadas', () => {
  const s = setup(['boost']);
  G.piece(s, 'I5').cell = 'C6';
  assert.equal(G.attack(s, 'I5', 'R4'), true);
  reveal(s, null, 0);
  assert.equal(s.phase, 'turn');
  assert.deepEqual(G.turnActions(s), { move: 'ready', attack: 'spent' });
  for (const p of s.pieces) if (p.side === 'I') p.cell = null;
  assert.deepEqual(G.turnActions(s), { move: 'waiting', attack: 'spent' });
});

function earnTestStar(s,side) {
  const own=side==='I'?'I':'R', other=side==='I'?'R':'I';
  G.piece(s,own+'1').cell=null;
  G.piece(s,own+'2').cell=side==='I'?'B9':'B3';
  G.piece(s,other+(side==='I'?'2':'3')).cell=null;
  G.piece(s,other+(side==='I'?'3':'2')).cell=null;
  assert.equal(G.move(s,own+'2',side==='I'?'B11':'B1'),true);
  assert.equal(s.phase,'rescue');
}
test('la estrella idealista guardada solo permite rescatar en casillas azules libres desde el siguiente turno', () => {
  const s=setup(); earnTestStar(s,'I');
  assert.equal(G.rescue(s,null),true);
  assert.equal(s.players.I.rescues,1);
  assert.equal(s.players.I.savedRescues.length,1);
  assert.equal(G.startSavedRescue(s),false);
  G.nextTurn(s); assert.equal(G.canUseSavedRescue(s,'I'),false);
  G.nextTurn(s); assert.equal(G.startSavedRescue(s),true);
  assert.deepEqual(G.rescueTargets(s),['A2', 'B1']);
  assert.equal(G.rescue(s,'I1','C6'),false);
  assert.equal(G.rescue(s,'I1','B9'),false);
  assert.equal(G.rescue(s,'I1','B11'),false);
  assert.equal(G.rescue(s,'I1','B3'),false);
  assert.equal(G.rescue(s,'R3','A2'),false);
  assert.equal(G.rescue(s,'I1','Z9'),false);
  assert.equal(G.rescue(s,'I1','A2'),true);
  assert.equal(G.piece(s,'I1').cell,'A2');
  assert.equal(s.players.I.savedRescues.length,0);
  assert.equal(s.players.I.rescues,1);
  assert.equal(s.actions,0);
  assert.equal(s.attacked,false);
  assert.equal(s.moved.length,0);
  assert.equal(G.startSavedRescue(s),false);
});
test('rescate inmediato usa zona inicial; volver a guardar no duplica ni consume la reserva', () => {
  const s=setup(); earnTestStar(s,'I');
  assert.equal(G.rescue(s,'I1','C6'),false);
  assert.equal(G.rescue(s,null),true);
  G.nextTurn(s); G.nextTurn(s);
  assert.equal(G.startSavedRescue(s),true);
  assert.equal(G.rescue(s,null),true);
  assert.equal(s.players.I.savedRescues.length,1);
  assert.equal(s.players.I.rescues,1);
  assert.equal(G.startSavedRescue(s),true);
  assert.equal(G.rescue(s,'I1','B1'),true);
  assert.equal(s.players.I.savedRescues.length,0);
});
test('rescate guardado restaura ficha normal y es simétrico para los realistas', () => {
  const s=setup(); G.nextTurn(s); earnTestStar(s,'R');
  G.piece(s,'R1').cannon=true;
  assert.equal(G.rescue(s,null),true);
  G.nextTurn(s); G.nextTurn(s);
  assert.equal(G.startSavedRescue(s),true);
  assert.deepEqual(G.rescueTargets(s),['A10', 'B9']);
  assert.equal(G.rescue(s,'R1','C6'),false);
  assert.equal(G.rescue(s,'R1','B3'),false);
  assert.equal(G.rescue(s,'R1','A10'),true);
  assert.equal(G.piece(s,'R1').cannon,false);
  assert.equal(s.players.R.rescues,1);
});

test('una zona de origen llena impide usar la estrella guardada y conserva el rescate', () => {
  const s = setup();
  earnTestStar(s, 'I');
  assert.ok(G.rescue(s, null));
  G.nextTurn(s); G.nextTurn(s);
  const firstInvader = G.piece(s, 'R1');
  firstInvader.cell = 'A2';
  G.piece(s, 'R4').cell = 'B1';
  assert.equal(G.canUseSavedRescue(s), false);
  assert.equal(G.startSavedRescue(s), false);
  assert.equal(G.availableSavedRescues(s, 'I'), 1);
  firstInvader.cell = 'C6';
  assert.ok(G.startSavedRescue(s));
  assert.deepEqual(G.rescueTargets(s), ['A2']);
  assert.ok(G.rescue(s, 'I1', 'A2'));
});


test('monedas: victoria normal da 20, ataque potente añade 10, no cambia el resultado', () => {
  const s=setup(['major','boost']); stage(s);
  reveal(s,null,0,null,1);
  assert.equal(result(s).winner,'I');
  assert.equal(s.players.I.coins,30);
  assert.equal(s.players.R.coins,0);
  assert.equal(s.events.filter(e=>e.type==='reward').reduce((n,e)=>n+e.amount,0),30);
});
test('empate sin cartas no produce monedas; golpe decisivo y segunda baja sí', () => {
  const tie=setup(); stage(tie); reveal(tie);
  assert.equal(tie.players.I.coins,0); assert.equal(tie.players.R.coins,0);
  const s=setup(['decisive','decisive']); stage(s); reveal(s,null,0,null,1);
  assert.equal(s.players.I.coins,30);
  const target=G.comboTargets(s)[0];
  assert.equal(G.comboEliminate(s,target),true);
  assert.equal(s.players.I.coins,50);
  assert.equal(G.comboEliminate(s,target),false);
  assert.equal(s.players.I.coins,50);
});
test('ambos bandos pueden ganar premio potente aunque pierdan; defensa ganadora obtiene monedas', () => {
  const s=setup(['major','boost'],['major','major']); stage(s);
  reveal(s,0,0,1,1);
  assert.equal(result(s).winner,'R');
  assert.equal(s.players.I.coins,10);
  assert.equal(s.players.R.coins,30);
});

test('Asalto Eléctrico carga en dos turnos y exige destino libre y un rival a alcance desde allí', () => {
  const s = G.makeGame({ I: [], R: [] }, { I: 'electric' });
  G.piece(s, 'I1').cell = 'A4';
  assert.deepEqual(G.specialOptions(s, 'I1'), []);
  for (let i = 0; i < 4; i++) G.nextTurn(s);
  assert.equal(s.players.I.charge, 2);
  assert.equal(G.specialAttack(s, 'I1', 'R1'), false);
  assert.equal(G.specialAttack(s, 'I1', 'R1', 'A2'), false);
  assert.equal(G.specialAttack(s, 'I1', 'R1', 'A10'), false);
  assert.equal(G.specialAttack(s, 'I1', 'R1', 'A8'), true);
  assert.equal(s.players.I.charge, 0);
  assert.equal(G.piece(s, 'I1').cell, 'A8');
  assert.equal(s.actions, 2);
  assert.equal(G.projected(s).attacker, 1);
  assert.deepEqual(s.events.filter(e => e.type === 'special').map(e => [e.from, e.at, e.targetCell]), [['A4','A8','A10']]);
  reveal(s);
  assert.deepEqual(result(s).force, [1, 0]);
});

test('Escarcha Especial congela dos ranuras distintas, incluida una carta duplicada, durante el combate', () => {
  const s = G.makeGame({ I: [], R: ['boost', 'boost', 'boost'] }, { I: 'frost' });
  const AI = require('./ai.js');
  ready(s);
  assert.equal(G.specialAttack(s, 'I5', 'R4', 'C6'), true);
  const frozen = [0, 1, 2].filter(slot => G.frozen(s, 'R', slot));
  const available = [0, 1, 2].find(slot => !frozen.includes(slot));
  assert.equal(frozen.length, 2);
  assert.equal(G.reveal(s, frozen[0]), false);
  assert.equal(s.battle.slot, 0);
  assert.equal(AI.choose(G, s, 'R').index, available);
  assert.equal(G.reveal(s, available), true);
  for (let i = 0; i < 3; i++) assert.equal(G.reveal(s, null), true);
  assert.deepEqual(result(s).force, [1, 1]);
  for (const slot of frozen) {
    assert.equal(G.frozen(s, 'R', slot), false);
    assert.equal(s.players.R.hand[slot], 'boost');
  }
});

const AI = require('./ai.js');
function simulate(mode, seed = 1) {
  let x = seed;
  const original = Math.random;
  Math.random = () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646;
  try {
    const s = G.makeGame({}, { I: 'fire', R: 'electric' }, mode);
    for (let step = 0; step < 4000 && s.phase !== 'end'; step++) {
      const side = AI.decisionSide(s, G);
      const action = AI.choose(G, s, side);
      const ok = action.type === 'move' ? G.move(s, action.piece, action.cell)
        : action.type === 'attack' ? G.attack(s, action.piece, action.target)
          : action.type === 'special' ? G.specialAttack(s, action.piece, action.target, action.at)
            : action.type === 'reveal' ? G.reveal(s, action.index, action.searchTarget ?? null)
              : action.type === 'combo' ? G.comboEliminate(s, action.target)
                : action.type === 'rescue' ? G.rescue(s, action.piece, action.cell)
                  : action.type === 'savedRescue' ? G.startSavedRescue(s)
                    : action.type === 'skipBonus' ? G.skipBonus(s) : G.nextTurn(s);
      if (!ok && !G.nextTurn(s) && !G.skipBonus(s)) G.reveal(s, null);
    }
    return s;
  } finally { Math.random = original; }
}

test('los modos de combate existen y Clásico conserva las reglas por defecto', () => {
  assert.deepEqual(Object.keys(G.MODES), ['classic', 'no-specials', 'no-time', 'sudden-death']);
  assert.equal(G.makeGame().mode, 'classic');
  assert.equal(G.makeGame({}, {}, 'inventado').mode, 'classic');
  assert.equal(G.MODES.classic.matchMs, 600_000);
  assert.equal(G.MODES['sudden-death'].matchMs, 60_000);
  assert.equal(G.MODES['no-time'].matchMs, null);
  assert.equal(G.MODES['no-time'].decisionTimers, false);
  assert.equal(G.modeOf({}).name, 'Clásico');
});

test('No Especiales impide cargar y lanzar poderes, también a la IA', () => {
  const s = G.makeGame({}, { I: 'fire', R: 'fire' }, 'no-specials');
  assert.equal(s.players.I.charge, 0);
  s.players.I.charge = 3;
  G.piece(s, 'I5').cell = 'C6';
  assert.deepEqual(G.specialOptions(s, 'I5'), []);
  assert.equal(G.specialAttack(s, 'I5', 'R4'), false);
  assert.equal(AI.choose(G, s, 'I').type === 'special', false);
  G.nextTurn(s);
  assert.equal(s.players.R.charge, 0);
  // Movimientos, ataques normales y cartas siguen disponibles.
  assert.ok(G.attacks(s, 'R4').includes('I5'));
  assert.equal(s.players.R.hand.length, 3);
});

test('simulación IA contra IA termina en todos los modos y sin poderes en No Especiales', () => {
  for (const mode of Object.keys(G.MODES)) {
    for (const seed of [3, 11, 29]) {
      const s = simulate(mode, seed);
      assert.equal(s.phase, 'end', mode + ' debe terminar');
      if (mode === 'no-specials') assert.equal(s.events.some(e => e.type === 'special'), false);
    }
  }
  const classic = [3, 11, 29, 41, 57].map(seed => simulate('classic', seed));
  assert.ok(classic.some(s => s.events.some(e => e.type === 'special')), 'la IA usa poderes en Clásico');
});

test('el fin por tiempo usa los mismos criterios de desempate en Muerte súbita', () => {
  const s = G.makeGame({}, {}, 'sudden-death');
  G.piece(s, 'R1').cell = null;
  assert.equal(G.finishOnTime(s), true);
  assert.equal(s.winner, 'I');
  assert.equal(s.timeResult.criterion, 'pieces');
});

test('Doble Artillería: +5, segunda ficha propia tras ganar y cartas fuera de partida', () => {
  const s = setup(['cannon','cannon']);
  stage(s);
  reveal(s, null, 0, null, 1);
  assert.deepEqual(result(s).force, [5,0]);
  assert.equal(s.phase, 'combo');
  assert.equal(s.battle.combo.kind, 'artillery');
  assert.equal(G.piece(s,'I5').cannon,true);
  assert.equal(G.comboEliminate(s,'R1'),false);
  assert.equal(G.comboEliminate(s,'I5'),false);
  assert.equal(G.comboEliminate(s,'I1'),true);
  assert.equal(G.piece(s,'I1').cannon,true);
  assert.equal(G.piece(s,'I1').ready,s.players.I.ownTurns+1);
  assert.deepEqual(s.players.I.removed,['cannon','cannon']);
  assert.equal(G.remaining(s,'I'),8);
  assert.equal(G.attacks(s,'I1').length,0);
});
test('Doble Artillería pierde contra Golpe decisivo y no invoca segundo cañón', () => {
  const s = setup(['cannon','cannon'],['decisive']);
  stage(s);
  reveal(s,0,0,null,1);
  assert.equal(result(s).winner,'R');
  assert.equal(s.pieces.filter(p=>p.side==='I'&&p.cell&&p.cannon).length,0);
  assert.equal(s.phase,'turn');
  assert.deepEqual(s.players.I.removed,['cannon','cannon']);
});
test('cañón atacante suma +2 básico y +2 por segunda invocación', () => {
  const s = setup(['cannon']);
  const p=G.piece(s,'I5'); p.cannon=true;
  stage(s);
  reveal(s,null,0);
  assert.deepEqual(result(s).force,[4,0]);
  assert.equal(s.battle.combo.kind,'artillery');
  assert.equal(G.comboEliminate(s,'I1'),true);
  assert.equal(s.phase,'bonus');
  assert.equal(G.winningCannon(s),'I5');
  assert.equal(G.piece(s,'I1').cannon,true);
  G.skipBonus(s);
  assert.equal(G.attacks(s,'I5').length,0);
});
test('ficha normal con cañón aliado obtiene segundo cañón solo al vencer', () => {
  const s=setup(['cannon']); G.piece(s,'I1').cannon=true;
  stage(s);
  G.reveal(s,null); G.reveal(s,0);
  assert.equal(G.piece(s,'I5').cannon,false);
  G.reveal(s,null); G.reveal(s,null);
  assert.equal(G.piece(s,'I5').cannon,true);
  assert.deepEqual(result(s).force,[2,0]);
});
test('cañón defensor no tiene +2 básico, pero puede invocar otro si gana', () => {
  const s=setup([],['cannon']); G.piece(s,'R4').cannon=true;
  stage(s);
  assert.deepEqual(G.projected(s),{attacker:0,defender:0,decisive:0});
  reveal(s,0);
  assert.deepEqual(result(s).force,[0,2]);
  assert.equal(s.battle.combo.kind,'artillery');
  const action=AI.choose(G,s,'R');
  assert.equal(action.type,'combo');
  assert.equal(G.comboEliminate(s,action.target),true);
  assert.equal(s.pieces.filter(p=>p.side==='R'&&p.cell&&p.cannon).length,2);
});
test('segundo cañón no se consigue al perder o empatar y el máximo es dos', () => {
  const s=setup(['cannon'],['major']); G.piece(s,'I1').cannon=true;
  stage(s);
  reveal(s,0,0);
  assert.equal(result(s).winner,null);
  assert.equal(s.pieces.filter(p=>p.side==='I'&&p.cell&&p.cannon).length,1);
  const t=setup(['cannon']); G.piece(t,'I1').cannon=true; G.piece(t,'I2').cannon=true;
  stage(t); G.reveal(t,null);
  assert.equal(G.playable(t,'I','cannon',0),false);
});


test('Debilitar preventivo se conserva frente a un ataque posterior y el combo suma al usuario', () => {
  const s = setup(['major'], ['weaken', 'weaken']);
  stage(s, false);
  assert.equal(G.reveal(s, 0), true);
  assert.equal(G.projected(s).attacker, 0);
  assert.equal(G.reveal(s, 0), true);
  assert.equal(G.projected(s).attacker, 1);
  assert.equal(G.reveal(s, 1), true);
  assert.deepEqual(G.projected(s), { attacker: 0, defender: 1, decisive: 0 });
  assert.equal(G.reveal(s, null), true);
  assert.deepEqual(result(s).force, [0, 1]);
  assert.equal(result(s).combos.R, 1);
});

test('Debilitar del atacante también reduce una carta posterior del defensor', () => {
  const s = setup(['weaken', 'weaken'], ['major']);
  stage(s, false);
  assert.equal(G.reveal(s, null), true);
  assert.equal(G.reveal(s, 0), true);
  assert.equal(G.reveal(s, 0), true);
  assert.equal(G.projected(s).defender, 1);
  assert.equal(G.reveal(s, 1), true);
  assert.deepEqual(result(s).force, [1, 0]);
  assert.equal(result(s).combos.I, 1);
});
