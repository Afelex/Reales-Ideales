'use strict';

(function attachProgression(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.RealesIdealesProgression = api;
})(typeof window !== 'undefined' ? window : null, function createProgression() {
  const RANKS = Object.freeze([
    ['Recluta', 0],
    ['Soldado', 50],
    ['Soldado de Primera', 110],
    ['Cabo', 180],
    ['Cabo Primero', 260],
    ['Sargento Segundo', 350],
    ['Sargento Primero', 450],
    ['Sargento Mayor', 560],
    ['Suboficial Segundo', 680],
    ['Suboficial Primero', 810],
    ['Suboficial Mayor', 950],
    ['Subteniente', 1100],
    ['Teniente', 1260],
    ['Capitán', 1430],
    ['Mayor', 1610],
    ['Teniente Coronel', 1800],
    ['Coronel', 2000],
    ['General de Brigada', 2210],
    ['General de División', 2430],
    ['Gran Mariscal', 2660],
  ].map(([name, xp], index) => Object.freeze({ level: index + 1, name, xp })));

  const MAX_XP = RANKS[RANKS.length - 1].xp;
  const REWARDS = Object.freeze({ win: 30, draw: 25, lose: 20, abandon: 0 });
  // Oro de prueba local, separado de las monedas del marcador de combate.
  const GOLD_REWARDS = Object.freeze({ win: 20, draw: 15, lose: 10, abandon: 0 });

  function normalizeXp(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? Math.max(0, Math.min(MAX_XP, Math.floor(numeric))) : 0;
  }

  function normalizeCount(value) {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
  }

  function normalizeProfile(value) {
    const source = value && typeof value === 'object' ? value : {};
    const processedMatches = Array.isArray(source.processedMatches)
      ? source.processedMatches.filter(id => typeof id === 'string' && id.length <= 120).slice(-250)
      : [];
    return {
      xp: normalizeXp(source.xp),
      gold: Math.min(Number.MAX_SAFE_INTEGER, normalizeCount(source.gold)),
      matches: normalizeCount(source.matches),
      wins: normalizeCount(source.wins),
      draws: normalizeCount(source.draws),
      losses: normalizeCount(source.losses),
      processedMatches: [...new Set(processedMatches)],
    };
  }

  function getProgress(value) {
    const xp = normalizeXp(value);
    let index = 0;
    for (let i = 1; i < RANKS.length; i++) {
      if (xp < RANKS[i].xp) break;
      index = i;
    }
    const current = RANKS[index];
    const next = RANKS[index + 1] ?? null;
    const span = next ? next.xp - current.xp : 0;
    const progress = next ? Math.max(0, Math.min(1, (xp - current.xp) / span)) : 1;
    return {
      xp,
      level: current.level,
      name: current.name,
      emblem: current.level <= 5 ? 'chevrons'
        : current.level <= 11 ? 'bars'
          : current.level <= 15 ? 'stars'
            : current.level <= 19 ? 'laurels' : 'marshal',
      emblemCount: current.level <= 5 ? current.level
        : current.level <= 11 ? current.level - 5
          : current.level <= 15 ? current.level - 11
            : current.level <= 19 ? current.level - 15 : 5,
      currentXp: current.xp,
      nextXp: next ? next.xp : MAX_XP,
      nextName: next ? next.name : null,
      remaining: next ? next.xp - xp : 0,
      progress,
      progressPercent: Math.round(progress * 100),
      isMax: !next,
    };
  }

  function rewardForResult(result) {
    return Object.hasOwn(REWARDS, result) ? REWARDS[result] : 0;
  }

  function addMatch(profile, matchId, result, { goldEligible = true } = {}) {
    const current = normalizeProfile(profile);
    const id = typeof matchId === 'string' ? matchId.slice(0, 120) : '';
    if (!id || current.processedMatches.includes(id)) {
      return { profile: current, amount: 0, goldAmount: 0, duplicate: Boolean(id), result };
    }

    const amount = Math.min(rewardForResult(result), MAX_XP - current.xp);
    const goldReward = goldEligible && Object.hasOwn(GOLD_REWARDS, result) ? GOLD_REWARDS[result] : 0;
    const goldAmount = Math.min(goldReward, Number.MAX_SAFE_INTEGER - current.gold);
    const next = {
      ...current,
      xp: current.xp + amount,
      gold: current.gold + goldAmount,
      matches: current.matches + (result === 'abandon' ? 0 : 1),
      wins: current.wins + (result === 'win' ? 1 : 0),
      draws: current.draws + (result === 'draw' ? 1 : 0),
      losses: current.losses + (result === 'lose' ? 1 : 0),
      processedMatches: [...current.processedMatches, id].slice(-250),
    };
    return {
      profile: next,
      amount,
      goldAmount,
      duplicate: false,
      result,
      before: getProgress(current.xp),
      after: getProgress(next.xp),
    };
  }

  function starPoints(cx, cy, outer = 6, inner = 2.7) {
    return Array.from({ length: 10 }, (_, index) => {
      const radius = index % 2 ? inner : outer;
      const angle = -Math.PI / 2 + index * Math.PI / 5;
      return (cx + Math.cos(angle) * radius).toFixed(2) + ',' + (cy + Math.sin(angle) * radius).toFixed(2);
    }).join(' ');
  }

  // Cada insignia usa ids propios: si se repitieran, una copia oculta dejaría sin degradado a las demás.
  let badgeCount = 0;
  function badgeSvg(level) {
    const rank = Math.max(1, Math.min(20, Math.floor(Number(level) || 1)));
    const uid = rank + '-' + (++badgeCount).toString(36);
    const gold = 'url(#rank-gold-' + uid + ')';
    let mark = '';

    if (rank <= 5) {
      const count = rank;
      const spacing = count === 1 ? 0 : 25 / (count - 1);
      const start = 32 - ((count - 1) * spacing) / 2;
      mark = Array.from({ length: count }, (_, index) => {
        const y = start + index * spacing;
        return '<path d="M19 ' + y.toFixed(1) + ' L32 ' + (y + 8).toFixed(1) + ' L45 ' + y.toFixed(1)
          + '" fill="none" stroke="' + gold + '" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>';
      }).join('');
    } else if (rank <= 11) {
      const count = rank - 5;
      mark = Array.from({ length: count }, (_, index) => {
        const y = 17 + index * (28 / Math.max(1, count - 1));
        return '<rect x="20" y="' + (y - 1.8).toFixed(1) + '" width="24" height="3.6" rx="1.8" fill="' + gold + '"/>';
      }).join('');
      mark += '<path d="M32 11 L35 15 L32 19 L29 15 Z" fill="#fff0ae" opacity=".9"/>';
    } else if (rank <= 15) {
      const count = rank - 11;
      const positions = count === 1 ? [32] : count === 2 ? [24, 40]
        : count === 3 ? [19, 32, 45] : [16, 27, 37, 48];
      mark = positions.map(x => '<polygon points="' + starPoints(x, 32, 6.3, 2.8) + '" fill="' + gold
        + '" stroke="#fff0ae" stroke-width="1"/>').join('');
    } else if (rank <= 19) {
      const count = rank - 15;
      const positions = count === 1 ? [32] : count === 2 ? [24, 40]
        : count === 3 ? [19, 32, 45] : [16, 27, 37, 48];
      const leaves = [-1, 1].map(side => Array.from({ length: 5 }, (_, index) => {
        const y = 45 - index * 6;
        const x = 32 + side * (10 + index * 2.2);
        const rotate = side * (35 + index * 8);
        return '<ellipse cx="' + x.toFixed(1) + '" cy="' + y + '" rx="2.5" ry="5" transform="rotate('
          + rotate + ' ' + x.toFixed(1) + ' ' + y + ')" fill="' + gold + '"/>';
      }).join('')).join('');
      mark = leaves + positions.map(x => '<polygon points="' + starPoints(x, 30, 5.8, 2.5) + '" fill="' + gold
        + '" stroke="#fff0ae" stroke-width=".9"/>').join('');
    } else {
      const positions = [13, 22.5, 32, 41.5, 51];
      mark = '<path d="M15 43 L19 26 L27 33 L32 20 L37 33 L45 26 L49 43 Z" fill="' + gold
        + '" stroke="#fff0ae" stroke-width="1.4" stroke-linejoin="round"/>'
        + positions.map(x => '<polygon points="' + starPoints(x, 17, 4.4, 1.9) + '" fill="#fff0ae"/>').join('')
        + '<path d="M16 48 Q32 57 48 48" fill="none" stroke="' + gold + '" stroke-width="3.5" stroke-linecap="round"/>';
    }

    return '<svg class="rank-badge-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">'
      + '<defs><linearGradient id="rank-shield-' + uid + '" x1="0" y1="0" x2="1" y2="1">'
      + '<stop stop-color="#477db1"/><stop offset=".55" stop-color="#183d68"/><stop offset="1" stop-color="#10243f"/>'
      + '</linearGradient><linearGradient id="rank-gold-' + uid + '" x1="0" y1="0" x2="0" y2="1">'
      + '<stop stop-color="#fff1a8"/><stop offset=".45" stop-color="#f8c64d"/><stop offset="1" stop-color="#a85c13"/>'
      + '</linearGradient></defs>'
      + '<path d="M32 3 L54 12 L52 37 Q49 51 32 61 Q15 51 12 37 L10 12 Z" fill="url(#rank-shield-' + uid
      + ')" stroke="' + gold + '" stroke-width="4" stroke-linejoin="round"/>'
      + '<path d="M32 8 L49 15 L47.5 36 Q45 47 32 55 Q19 47 16.5 36 L15 15 Z" fill="none" stroke="#fff3c4" stroke-opacity=".36" stroke-width="1.4"/>'
      + '<path d="M17 13 L32 7 L47 13" fill="none" stroke="#ffffff" stroke-opacity=".42" stroke-width="1.8" stroke-linecap="round"/>'
      + mark + '</svg>';
  }

  return Object.freeze({
    RANKS, MAX_XP, REWARDS, GOLD_REWARDS,
    normalizeXp, normalizeProfile, getProgress, rewardForResult, addMatch, badgeSvg,
  });
});
