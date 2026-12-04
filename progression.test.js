'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const progression = require('./progression');

test('define veinte grados militares en orden y con umbrales crecientes', () => {
  assert.equal(progression.RANKS.length, 20);
  assert.equal(progression.RANKS[0].name, 'Recluta');
  assert.equal(progression.RANKS[19].name, 'Gran Mariscal');
  for (let index = 1; index < progression.RANKS.length; index++) {
    assert.ok(progression.RANKS[index].xp > progression.RANKS[index - 1].xp);
  }
});

test('calcula correctamente el grado, el siguiente ascenso y el progreso', () => {
  assert.deepEqual(
    (({ level, name, remaining, progressPercent, nextName }) => ({ level, name, remaining, progressPercent, nextName }))(progression.getProgress(450)),
    { level: 7, name: 'Sargento Primero', remaining: 110, progressPercent: 0, nextName: 'Sargento Mayor' },
  );
  const half = progression.getProgress(505);
  assert.equal(half.level, 7);
  assert.equal(half.progressPercent, 50);
  assert.equal(half.remaining, 55);
  assert.equal(progression.getProgress(2660).isMax, true);
  assert.equal(progression.getProgress(9999).xp, 2660);
});

test('recompensa victorias, empates, derrotas y abandonos con los valores acordados', () => {
  assert.deepEqual(progression.REWARDS, { win: 30, draw: 25, lose: 20, abandon: 0 });
  assert.equal(progression.rewardForResult('win'), 30);
  assert.equal(progression.rewardForResult('draw'), 25);
  assert.equal(progression.rewardForResult('lose'), 20);
  assert.equal(progression.rewardForResult('abandon'), 0);
});

test('añade experiencia y registra estadísticas del perfil', () => {
  const result = progression.addMatch({ xp: 40 }, 'match-1', 'win');
  assert.equal(result.amount, 30);
  assert.equal(result.profile.xp, 70);
  assert.equal(result.profile.matches, 1);
  assert.equal(result.profile.wins, 1);
  assert.equal(result.after.level, 2);
});

test('no duplica la recompensa si se procesa otra vez la misma partida', () => {
  const first = progression.addMatch({ xp: 0 }, 'match-2', 'draw');
  const second = progression.addMatch(first.profile, 'match-2', 'draw');
  assert.equal(first.amount, 25);
  assert.equal(second.amount, 0);
  assert.equal(second.duplicate, true);
  assert.equal(second.profile.xp, 25);
  assert.equal(second.profile.matches, 1);
});

test('no otorga experiencia por abandonar y limita el progreso al rango máximo', () => {
  const abandoned = progression.addMatch({ xp: 100 }, 'match-3', 'abandon');
  assert.equal(abandoned.amount, 0);
  assert.equal(abandoned.profile.matches, 0);
  const capped = progression.addMatch({ xp: 2650 }, 'match-4', 'win');
  assert.equal(capped.amount, 10);
  assert.equal(capped.profile.xp, progression.MAX_XP);
  assert.equal(capped.after.name, 'Gran Mariscal');
  assert.equal(capped.after.isMax, true);
});

test('genera insignias SVG distintas para los veinte niveles sin identificador de mascota', () => {
  const badges = progression.RANKS.map(rank => progression.badgeSvg(rank.level));
  assert.equal(badges.length, 20);
  assert.ok(badges.every(svg => svg.startsWith('<svg') && svg.includes('rank-badge-svg')));
  assert.equal(new Set(badges).size, 20);
  assert.ok(badges.every(svg => !svg.toLowerCase().includes('chick')));
});


test('migra perfiles existentes sin perder XP y normaliza el oro de prueba', () => {
  assert.equal(progression.normalizeProfile({xp: 450}).xp, 450);
  assert.equal(progression.normalizeProfile({xp: 450}).gold, 0);
  assert.equal(progression.normalizeProfile({gold: -8}).gold, 0);
  assert.equal(progression.normalizeProfile({gold: 12.8}).gold, 12);
});

test('acumula oro una vez por resultado, incluso en el grado máximo', () => {
  const start = {xp: progression.MAX_XP, gold: 100};
  const win = progression.addMatch(start, 'gold-win', 'win');
  assert.equal(win.amount, 0);
  assert.equal(win.goldAmount, 20);
  assert.equal(win.profile.gold, 120);
  const duplicate = progression.addMatch(win.profile, 'gold-win', 'win');
  assert.equal(duplicate.goldAmount, 0);
  assert.equal(duplicate.profile.gold, 120);
  const draw = progression.addMatch(win.profile, 'gold-draw', 'draw');
  const loss = progression.addMatch(draw.profile, 'gold-loss', 'lose');
  assert.equal(loss.profile.gold, 145);
});

test('no concede oro por abandono ni en partidas no elegibles', () => {
  const start = {gold: 20};
  assert.equal(progression.addMatch(start, 'gold-abandon', 'abandon').goldAmount, 0);
  const practice = progression.addMatch(start, 'gold-practice', 'win', {goldEligible: false});
  assert.equal(practice.goldAmount, 0);
  assert.equal(practice.profile.gold, 20);
  assert.equal(practice.amount, 30);
});
