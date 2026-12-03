'use strict';

// Cosméticos del avatar: catálogo, validación y capas de dibujo compartidas por la tienda,
// la sala de espera y el servidor. Son solo decorativos: no cambian ninguna regla del juego.
(function () {
  const symbols = {
    mountain: '<path d="M3 22 12 6l7 11 5-7 9 12Z" fill="#7bbbe9"/><path d="m8 13 4-7 4 7-4-2Z" fill="#fff6dc"/>',
    flag: '<path d="M8 30V4" stroke="#ffd77e" stroke-width="3"/><path d="M9 5h21v17l-10-4-11 4Z" fill="#ba3542" stroke="#ffd77e" stroke-width="1.6"/>',
    spark: '<path d="M18 2l3.8 10.2L32 16l-10.2 3.8L18 30l-3.8-10.2L4 16l10.2-3.8Z" fill="#8ae4ff" stroke="#ffe4a4" stroke-width="1.4"/>',
    glasses: '<path d="M3 13h12v9H6Q3 22 3 18Zm18 0h12v5q0 4-3 4h-9Z" fill="#192b56" stroke="#ffd477" stroke-width="2.5"/><path d="M15 15q3-4 6 0M1 12l3 2m28 0 3-2" fill="none" stroke="#ffd477" stroke-width="2.5"/>',
    hat: '<path d="M7 20 12 6q6-4 12 0l5 14" fill="#6e4593" stroke="#ffc973" stroke-width="2"/><ellipse cx="18" cy="23" rx="16" ry="5" fill="#50346d" stroke="#ffc973" stroke-width="2"/><path d="M9 16h18" stroke="#ffd477" stroke-width="4"/>',
    bandana: '<path d="M3 8q15 8 30 0l-4 10-11 11L7 18Z" fill="#c64a45" stroke="#ffd477" stroke-width="2"/><path d="m9 13 9 7 9-7" fill="none" stroke="#f8d18a" stroke-width="2"/>',
    cape: '<path d="M10 4q8 5 16 0l8 26-10-4-6 5-6-5-10 4Z" fill="#844eb4" stroke="#ffd477" stroke-width="2"/><path d="M12 10 8 25m16-15 4 15" stroke="#c293e4" stroke-width="2"/>',
    sticker: '<path d="m18 2 5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" fill="#ffcd55" stroke="#fff2bc" stroke-width="2"/><circle cx="14" cy="17" r="1.7"/><circle cx="22" cy="17" r="1.7"/><path d="M14 22q4 4 8 0" fill="none" stroke="#633919" stroke-width="1.8"/>',
    crown: '<path d="m3 9 8 7 7-12 7 12 8-7-4 18H7Z" fill="#f4b93b" stroke="#ffeba6" stroke-width="2"/><path d="m18 14 5 6-5 5-5-5Z" fill="#a66bff"/>',
    sun: '<circle cx="18" cy="18" r="7" fill="#ffc850" stroke="#fff1b5" stroke-width="2"/><path d="M18 1v7m0 20v7M1 18h7m20 0h7M6 6l5 5m14 14 5 5M6 30l5-5M25 11l5-5" stroke="#ffdc81" stroke-width="3" stroke-linecap="round"/>',
    moon: '<path d="M24 3A15 15 0 1 0 33 24 13 13 0 0 1 24 3Z" fill="#badbff" stroke="#fff0c4" stroke-width="1.8"/>',
  };
  const icon = key => '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">' + (symbols[key] ?? '') + '</svg>';

  const catalogue = Object.freeze({
    banderas: Object.freeze([
      { id: 'estandarte', name: 'Estandarte clásico', icon: 'flag', flag: true },
      { id: 'sol', name: 'Estandarte del Sol', icon: 'sun', flag: true },
      { id: 'luna', name: 'Estandarte lunar', icon: 'moon', flag: true },
    ]),
    efectos: Object.freeze([
      { id: 'fire', name: 'Llama eterna', art: 'assets/poderes/fire.webp' },
      { id: 'electric', name: 'Tormenta eléctrica', art: 'assets/poderes/electric.webp' },
      { id: 'frost', name: 'Aura de escarcha', art: 'assets/poderes/frost.webp' },
      { id: 'stars', name: 'Polvo de estrellas', icon: 'spark' },
    ]),
    accesorios: Object.freeze([
      { id: 'glasses', name: 'Lentes dorados', icon: 'glasses' },
      { id: 'hat', name: 'Sombrero de gala', icon: 'hat' },
      { id: 'bandana', name: 'Bandana andina', icon: 'bandana' },
      { id: 'cape', name: 'Capa flotante', icon: 'cape' },
      { id: 'sticker', name: 'Sticker estelar', icon: 'sticker' },
    ]),
    deluxe: Object.freeze([
      { id: 'sol', name: 'Guardián del Sol', icon: 'sun' },
      { id: 'luna', name: 'Centinela lunar', icon: 'moon' },
      { id: 'crown', name: 'Soberano de los Andes', icon: 'crown' },
    ]),
  });
  // Ranura guardada para cada categoría de un solo artículo.
  const slots = Object.freeze({ banderas: 'bandera', efectos: 'efecto', deluxe: 'deluxe' });
  const find = (category, id) => catalogue[category].find(item => item.id === id) ?? null;
  const pick = (category, id) => typeof id === 'string' && find(category, id) ? id : null;

  function normalize(value) {
    const source = value && typeof value === 'object' ? value : {};
    const wanted = Array.isArray(source.accesorios) ? source.accesorios : [];
    return {
      bandera: pick('banderas', source.bandera),
      efecto: pick('efectos', source.efecto),
      accesorios: catalogue.accesorios.map(item => item.id).filter(id => wanted.includes(id)),
      deluxe: pick('deluxe', source.deluxe),
    };
  }
  const isEmpty = value => {
    const look = normalize(value);
    return !look.bandera && !look.efecto && !look.deluxe && look.accesorios.length === 0;
  };
  const has = (value, category, id) => {
    const look = normalize(value);
    return category === 'accesorios' ? look.accesorios.includes(id) : look[slots[category]] === id;
  };
  // Pone o quita un artículo y devuelve un aspecto nuevo.
  function toggle(value, category, id) {
    const look = normalize(value);
    if (!find(category, id)) return look;
    if (category === 'accesorios') {
      return normalize({ ...look, accesorios: look.accesorios.includes(id)
        ? look.accesorios.filter(key => key !== id) : [...look.accesorios, id] });
    }
    return normalize({ ...look, [slots[category]]: look[slots[category]] === id ? null : id });
  }
  const flagArt = side => 'assets/sala/ui/estandarte-' + (side === 'R' ? 'realista' : 'idealista') + '.png';

  // Capas de dibujo. «back» va detrás del personaje y «front» delante; ambas se colocan sobre
  // una figura con la proporción del arte de cuerpo entero (2:3).
  function layers(side, value) {
    const look = normalize(value);
    let back = '';
    let front = '';
    if (look.deluxe) back += '<span class="cosm-deluxe-glow" data-deluxe="' + look.deluxe + '"></span>';
    if (look.efecto) back += '<span class="cosm-aura" data-effect="' + look.efecto + '"></span>';
    if (look.bandera) {
      const banner = find('banderas', look.bandera);
      back += '<span class="cosm-flag"><img src="' + flagArt(side) + '" alt="">'
        + (banner.id === 'estandarte' ? '' : icon(banner.icon)) + '</span>';
    }
    if (look.accesorios.includes('cape')) back += '<span class="cosm-wear cosm-wear-cape">' + icon('cape') + '</span>';
    for (const id of look.accesorios) {
      if (id !== 'cape') front += '<span class="cosm-wear cosm-wear-' + id + '">' + icon(find('accesorios', id).icon) + '</span>';
    }
    if (look.efecto) front += '<span class="cosm-sparkles" data-effect="' + look.efecto + '"><i></i><i></i><i></i></span>';
    if (look.deluxe) front += '<span class="cosm-deluxe">' + icon(find('deluxe', look.deluxe).icon) + '</span>';
    return { back, front };
  }
  // Nombres legibles de lo equipado, para títulos y lectores de pantalla.
  function describe(value) {
    const look = normalize(value);
    return [
      look.deluxe && find('deluxe', look.deluxe).name,
      look.bandera && find('banderas', look.bandera).name,
      look.efecto && find('efectos', look.efecto).name,
      ...look.accesorios.map(id => find('accesorios', id).name),
    ].filter(Boolean);
  }

  const api = Object.freeze({ catalogue, symbols, icon, normalize, isEmpty, has, toggle, find, flagArt, layers, describe });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.RealesIdealesCosmeticos = api;
})();
