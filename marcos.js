'use strict';

(function () {
  const themes = Object.freeze({
    clasico: 'Clásico',
    rayos: 'Rayos',
    castillo: 'Castillo',
    fuego: 'Fuego',
    espacio: 'Espacio',
    sol: 'Sol',
    luna: 'Luna',
  });
  const normalize = value => typeof value === 'string' && Object.hasOwn(themes, value) ? value : 'clasico';
  const art = (side, theme) => {
    const faction = side === 'R' ? 'realista' : 'idealista';
    const key = normalize(theme);
    return key === 'clasico' ? 'assets/sala/ui/marco-personaje-' + faction + '.webp'
      : 'assets/sala/marcos/' + faction + '-' + key + '.webp';
  };
  const frames = Object.freeze({ themes, normalize, art });
  if (typeof module !== 'undefined' && module.exports) module.exports = frames;
  else globalThis.RealesIdealesMarcos = frames;
})();
