'use strict';

(() => {
  const chapters = [
    { id: 'move', title: 'Cómo mover tu ficha', ally: 'C4', rival: 'C10' },
    { id: 'cards', title: 'Cómo utilizar las cartas', ally: 'C6', rival: 'C8', reserves: ['E10'], deck: ['boost', 'boost'], combat: true },
    { id: 'power', title: 'Cómo utilizar tus poderes', ally: 'C4', rival: 'C6' },
    { id: 'search', title: 'Exploración · Buscar una carta', ally: 'C6', rival: 'C8', reserves: ['E10'],
      deck: ['major', 'weaken', 'boost', 'boost', 'search'], combat: true },
    { id: 'decisive', title: 'Golpe decisivo', ally: 'C6', rival: 'C8', reserves: ['E10'], deck: ['decisive'],
      rivalDeck: ['major'], combat: true },
    { id: 'cannon', title: 'Invocar y usar el cañón', ally: 'C6', rival: 'C8', reserves: ['E10', 'A10'], deck: ['cannon'], combat: true },
    { id: 'rescue', title: 'Estrellas · Recuperar una ficha', ally: 'B9', rival: 'E10', lost: true },
    { id: 'win', title: 'Cómo ganar la partida', ally: 'C6', rival: 'C8', deck: ['boost'] },
  ];

  function start(rules, chapter) {
    const { id, ally, rival, reserves = [], deck = [], rivalDeck = [], combat, lost } = chapter;
    const game = rules.makeGame({ I: deck, R: rivalDeck }, { I: 'fire' });
    const pieces = [rules.piece(game, 'I1'), rules.piece(game, 'R1')];
    pieces[0].cell = ally;
    pieces[1].cell = rival;
    reserves.forEach((cell, index) => pieces.push({ ...rules.piece(game, 'R' + (index + 2)), cell }));
    if (lost) pieces.push({ ...rules.piece(game, 'I2'), cell: null });
    game.pieces = pieces;
    if (id === 'power') game.players.I.charge = rules.powerFor(game, 'I').charges;
    if (combat) {
      rules.attack(game, 'I1', 'R1');
      rules.reveal(game, null);
    }
    return { chapter, game };
  }

  const pass = { type: 'reveal', index: null };
  const advanceTurn = { type: 'nextTurn' };

  function scriptedAction(rules, { chapter, game }) {
    const { id, combat } = chapter;
    if (game.phase === 'reveal' && (combat || id === 'win')) {
      if (rules.actor(game) === 'R') {
        return id === 'decisive' ? { type: 'reveal', index: 0 } : pass;
      }
      if ((id !== 'cards' && game.battle.played.I.length) || game.battle.attackerCannon) return pass;
    }
    if (game.phase === 'turn') {
      if (id === 'cannon' && rules.piece(game, 'I1').ready > game.players.I.ownTurns) return advanceTurn;
      if (id === 'rescue' && game.players.I.savedRescues.length && !rules.canUseSavedRescue(game, 'I')) return advanceTurn;
    }
    return null;
  }

  const point = (text, cell, cells = [cell], control) => ({ text, cell, cells, control });
  const done = text => ({ text, done: true });
  const cardStep = (text, card) => ({ text, card, control: 'cards', target: 'card' });
  const watch = text => ({ text, control: 'cards' });

  function cannonStep(rules, game, selection) {
    const cannon = rules.piece(game, 'I1');
    if (game.events.some(event => event.type === 'cannon-advance-end')) {
      return done('¡Bien hecho! El cañón pudo disparar a distancia y ganó un avance extra. Aún te queda el movimiento normal si no lo has usado.');
    }
    if (game.phase === 'reveal') {
      if (game.battle.attackerCannon) return watch('El cañón suma 2 de fuerza al disparar. Observa cómo se resuelve el ataque.');
      if (cannon.cannon) return watch('Tu ficha se convirtió en cañón al instante y sumó 2 de fuerza a este combate.');
      return cardStep('Activa Invocar cañón para transformar la ficha azul que está combatiendo y sumar 2 de fuerza.', 'cannon');
    }
    if (game.phase === 'bonus') {
      if (!selection) return point('Ganaste el disparo y tu cañón se quedó en su casilla. Tócalo para usar el avance extra.', cannon.cell);
      const destinations = rules.moves(game, selection);
      return point('El cañón ganó un avance extra. Muévelo a una casilla vecina iluminada.', destinations[0], [cannon.cell, ...destinations]);
    }
    if (cannon.ready > game.players.I.ownTurns) return { text: 'El cañón puede disparar desde tu siguiente turno. Espera el cambio de turno.' };
    if (!selection) return point('Ya es tu turno. Toca el cañón azul para preparar un disparo a distancia.', cannon.cell);
    const target = rules.piece(game, 'R2').cell;
    return point('Toca la ficha roja marcada. El cañón puede atacarla aunque esté lejos.', target, [cannon.cell, target]);
  }

  function rescueStep(rules, game, selection) {
    const recovered = game.events.find(event => event.type === 'rescue');
    if (recovered) {
      return done(recovered.source === 'saved'
        ? '¡Recuperaste tu ficha! Las estrellas guardadas se usan desde el siguiente turno propio, en una casilla libre de tu color, sin gastar movimiento ni ataque.'
        : '¡Recuperaste tu ficha enseguida! También puedes guardar la estrella y usarla desde tu siguiente turno, en una casilla libre de tu color.');
    }
    if (game.phase === 'rescue') {
      if (!selection) return { text: game.rescue.source === 'star'
        ? 'Elige una ficha perdida para recuperarla ahora, o pulsa Guardar estrella para practicar el rescate en tu siguiente turno.'
        : 'Elige la ficha que quieres recuperar con la estrella guardada.' };
      const destinations = rules.rescueTargets(game);
      return point('Coloca tu ficha recuperada en una casilla azul libre. Los Realistas recuperan en las rojas.', destinations[0], destinations);
    }
    if (rules.canUseSavedRescue(game, 'I')) {
      return { text: 'Ya es tu siguiente turno. Toca el botón de la estrella guardada para recuperar tu ficha.', target: 'savedRescue' };
    }
    if (game.players.I.savedRescues.length) return { text: 'Guardaste la estrella. Estará disponible en tu siguiente turno propio.' };
    const ally = rules.piece(game, 'I1').cell;
    if (!selection) return point('Toca tu ficha azul. Alcanzar una estrella del extremo rival te permite recuperar una ficha perdida.', ally);
    const star = rules.STARS.I[0];
    return point('Mueve tu ficha a la estrella marcada del lado rojo para ganar un rescate.', star, [ally, star]);
  }

  function step(rules, practice, selection = null, powerArmed = false) {
    const { chapter: { id, ally, rival }, game } = practice;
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
    if (id === 'search') {
      if (game.phase !== 'reveal') {
        const name = rules.CARDS[game.players.I.hand[0]].name;
        return done(`¡Encontraste ${name}! Exploración te dio +1 y la carta elegida ocupó su misma ranura al acabar el combate.`);
      }
      if (game.battle.played.I.length) return watch('Tu elección queda reservada. Podrás usarla desde el siguiente combate.');
      return cardStep('Exploración suma 1 de fuerza y te deja elegir una carta de tu mazo. Actívala y prueba Refuerzo mayor para un próximo ataque.', 'search');
    }
    if (id === 'decisive') {
      if (game.phase !== 'reveal') {
        return done('¡Golpe decisivo! Venciste aunque tu rival tenía más fuerza. Si ambos usan uno, se anulan. Dos Golpes decisivos al ganar permiten eliminar una segunda ficha rival.');
      }
      if (game.battle.played.I.length) return watch('Tu rival usará Refuerzo mayor. Mira cómo Golpe decisivo se impone a su fuerza al resolverse el combate.');
      return cardStep('Activa Golpe decisivo para eliminar a la ficha rival al resolver el combate, aunque su fuerza sea mayor.', 'decisive');
    }
    if (id === 'cannon') return cannonStep(rules, game, selection);
    if (id === 'rescue') return rescueStep(rules, game, selection);
    if (id === 'win') {
      if (game.phase === 'end') return done('¡Victoria! Eliminaste la última ficha rival. Al terminar la ronda 12 o agotarse el tiempo, se comparan primero las fichas que quedan.');
      if (game.phase === 'turn') {
        if (!selection) return point('Tu rival tiene una sola ficha. Toca tu ficha azul para preparar el último ataque.', ally);
        return point('Toca la última ficha roja para atacarla.', rival, [ally, rival]);
      }
      if (scriptedAction(rules, practice)) return watch('Se están resolviendo las jugadas restantes del combate.');
      return cardStep('Activa Refuerzo para sumar 1 de fuerza. En este ejemplo, las demás jugadas se pasarán automáticamente.', 'boost');
    }
    if (game.phase !== 'reveal') return done('¡Combo! Tus dos Refuerzos sumaron 2 de fuerza y el combo añadió 1 más. Puedes activar hasta dos cartas por combate.');
    if (scriptedAction(rules, practice)) return watch('El rival pasa su oportunidad de jugar carta.');
    const second = game.battle.played.I.length === 1;
    return cardStep(second
      ? 'Ya sumaste 1 de fuerza. Activa el segundo Refuerzo para formar un combo.'
      : 'Estás en combate. Toca un Refuerzo de tu reserva y pulsa Activar para sumar 1 de fuerza.', 'boost');
  }

  const tutorial = { chapters, start, step, scriptedAction };
  if (typeof module === 'object') module.exports = tutorial;
  else window.RealesIdealesTutorial = tutorial;
})();
