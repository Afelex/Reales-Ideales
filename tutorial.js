'use strict';

(() => {
  const chapters = [
    { id: 'move', title: 'Cómo mover tu ficha', ally: 'C4', rival: 'C10' },
    { id: 'cards', title: 'Cómo utilizar las cartas', ally: 'C6', rival: 'C8' },
    { id: 'power', title: 'Cómo utilizar tus poderes', ally: 'C4', rival: 'C6' },
    { id: 'win', title: 'Cómo ganar la partida', ally: 'C6', rival: 'C8' },
  ];

  function start(rules, chapter) {
    const { id, ally, rival } = chapter;
    const hand = id === 'cards' ? ['boost', 'boost'] : id === 'win' ? ['boost'] : [];
    const game = rules.makeGame({ I: hand, R: [] }, { I: 'fire' });
    const pieces = [rules.piece(game, 'I1'), rules.piece(game, 'R1')];
    pieces[0].cell = ally;
    pieces[1].cell = rival;
    if (id === 'cards') pieces.push({ ...rules.piece(game, 'R2'), cell: 'E10' });
    game.pieces = pieces;
    if (id === 'power') game.players.I.charge = rules.powerFor(game, 'I').charges;
    if (id === 'cards') {
      rules.attack(game, 'I1', 'R1');
      rules.reveal(game, null);
    }
    return { chapter, game };
  }

  function shouldPass(rules, { chapter, game }) {
    if (game.phase !== 'reveal') return false;
    if (chapter.id === 'cards') return rules.actor(game) === 'R';
    return chapter.id === 'win' && (rules.actor(game) === 'R' || game.battle.played.I.length > 0);
  }

  function step(rules, practice, selection = null, powerArmed = false) {
    const { chapter: { id, ally, rival }, game } = practice;
    const point = (text, cell, cells = [cell], control) => ({ text, cell, cells, control });
    const done = text => ({ text, done: true });
    if (id === 'move') {
      if (game.moved.length) return done('¡Bien hecho! Moviste tu ficha a una casilla vecina. En cada turno puedes hacer un movimiento y un ataque.');
      if (!selection) return point('Toca la ficha azul para ver a dónde puede moverse.', ally);
      return point('Toca una casilla libre iluminada. También puedes arrastrar la ficha hasta ella.', 'C6', [ally, ...rules.moves(game, 'I1')]);
    }
    if (id === 'power') {
      if (game.battle?.special) return done('¡Fuego Victorioso! Tu ataque ganó 3 de fuerza. El poder se descarga al usarlo y recupera una carga por turno propio.');
      if (!selection) return point('Tu bandera define tu poder. El emblema dorado indica que está cargado. Toca tu ficha azul.', ally, [ally], 'power');
      if (!powerArmed) return { text: 'Toca el emblema de Fuego Victorioso para preparar el ataque.', cells: [ally], control: 'power', target: 'power' };
      return point('Toca la ficha roja marcada para lanzar el poder.', rival, [rival], 'power');
    }
    if (id === 'win') {
      if (game.phase === 'end') return done('¡Victoria! Eliminaste la última ficha rival. Al terminar la ronda 12 o agotarse el tiempo, se comparan primero las fichas que quedan.');
      if (game.phase === 'turn') {
        if (!selection) return point('Tu rival tiene una sola ficha. Toca tu ficha azul para preparar el último ataque.', ally);
        return point('Toca la última ficha roja para atacarla.', rival, [ally, rival]);
      }
      if (shouldPass(rules, practice)) return { text: 'Se están resolviendo las jugadas restantes del combate.', control: 'cards' };
      return { text: 'Activa Refuerzo para sumar 1 de fuerza. En este ejemplo, las demás jugadas se pasarán automáticamente.', control: 'cards', target: 'card' };
    }
    if (game.phase !== 'reveal') return done('¡Combo! Tus dos Refuerzos sumaron 2 de fuerza y el combo añadió 1 más. Puedes activar hasta dos cartas por combate.');
    if (shouldPass(rules, practice)) return { text: 'El rival pasa su oportunidad de jugar carta.', control: 'cards' };
    const second = game.battle.played.I.length === 1;
    return { text: second
      ? 'Ya sumaste 1 de fuerza. Activa el segundo Refuerzo para formar un combo.'
      : 'Estás en combate. Toca un Refuerzo de tu reserva y pulsa Activar para sumar 1 de fuerza.',
    control: 'cards', target: 'card' };
  }

  const tutorial = { chapters, start, step, shouldPass };
  if (typeof module === 'object') module.exports = tutorial;
  else window.RealesIdealesTutorial = tutorial;
})();
