'use strict';
// Tienda de avatares. No procesa pagos ni simula saldo de dinero real: durante la prueba todo es gratis.
(function () {
  const cosm = window.RealesIdealesCosmeticos;
  const { icon, catalogue } = cosm;
  const categories = [
    ['fondos', 'Fondos', 'mountain'], ['banderas', 'Banderas', 'flag'],
    ['efectos', 'Efectos', 'spark'], ['accesorios', 'Accesorios', 'glasses'],
    ['deluxe', 'Modelos Deluxe', 'crown'],
  ];
  const descriptions = {
    fondos: 'El marco hexagonal de tu tarjeta en la sala de espera.',
    banderas: 'Un estandarte detrás de tu personaje.',
    efectos: 'Un aura brillante alrededor de tu personaje. Solo decora: no da ventajas.',
    accesorios: 'Puedes llevar varios a la vez: lentes, sombrero, bandana, capa y sticker.',
    deluxe: 'Brillo y emblema de lujo para tu personaje.',
  };

  window.RealesIdealesAvatarShop = function ({ root, frames, heroArt, roster, defaultCharacter, characterName,
    onEquip, getEquipped, getCosmetics, onCosmetics, getRank }) {
    root.innerHTML = '<div class="av-shop-wallet" aria-label="Tu progreso"></div>'
      + '<div class="av-shop-top"><div class="av-shop-preview-wrap"><div class="av-shop-preview" role="img">'
      + '<img class="av-shop-frame" alt=""><span class="cosm-figure"><span class="cosm-back"></span>'
      + '<img class="av-shop-hero" alt=""><span class="cosm-front"></span></span>'
      + '</div><span class="av-shop-preview-caption">Vista previa</span></div>'
      + '<nav class="av-shop-tabs" aria-label="Categorías de avatares"></nav></div>'
      + '<div class="av-shop-selects"><label>Bando<select class="av-shop-side"><option value="I">Idealistas</option><option value="R">Realistas</option></select></label><label>Personaje<select class="av-shop-character"></select></label></div>'
      + '<div class="av-shop-section"><h4 class="av-shop-heading"></h4><p class="av-shop-desc"></p><div class="av-shop-grid"></div></div>'
      + '<p class="av-shop-notice" role="status" aria-live="polite"></p>'
      + '<div class="av-shop-buttons"><button class="av-shop-save" type="button">Equipar lo que pruebas</button>'
      + '<button class="av-shop-clear" type="button">Volver a lo equipado</button></div>'
      + '<small class="av-shop-disclaimer">Todo es gratis mientras la tienda está en prueba. No se hacen compras ni cobros. '
      + 'Lo que equipas se ve en la sala de espera, también para tu rival.</small>';
    const q = selector => root.querySelector(selector);
    const tabs = q('.av-shop-tabs'), grid = q('.av-shop-grid'), sideSelect = q('.av-shop-side');
    const charSelect = q('.av-shop-character'), notice = q('.av-shop-notice'), preview = q('.av-shop-preview');
    let category = 'fondos', side = 'I', animal = defaultCharacter('I'), frame = 'clasico';
    let look = cosm.normalize({});
    const say = message => { notice.textContent = message; };
    const label = item => item.name;
    const same = (a, b) => JSON.stringify(cosm.normalize(a)) === JSON.stringify(cosm.normalize(b));

    function renderWallet() {
      const rank = getRank();
      const wallet = q('.av-shop-wallet');
      wallet.innerHTML = '<span>Nivel <b></b></span><span><b></b></span><span>XP <b></b></span>';
      const [level, name, xp] = wallet.querySelectorAll('b');
      level.textContent = String(rank.level);
      name.textContent = rank.name;
      xp.textContent = Number(rank.xp).toLocaleString('es-EC');
    }
    function renderCharacters() {
      charSelect.replaceChildren();
      for (const id of roster[side]) {
        const option = document.createElement('option');
        option.value = id; option.textContent = characterName(side, id); charSelect.append(option);
      }
      if (!roster[side].includes(animal)) animal = defaultCharacter(side);
      charSelect.value = animal;
    }
    function renderPreview() {
      preview.dataset.side = side;
      q('.av-shop-frame').src = frames.art(side, frame);
      const art = heroArt(side, animal);
      const hero = q('.av-shop-hero');
      hero.src = art.src;
      q('.cosm-figure').dataset.full = String(art.full);
      const { back, front } = cosm.layers(side, look);
      q('.cosm-back').innerHTML = back;
      q('.cosm-front').innerHTML = front;
      const worn = cosm.describe(look);
      preview.setAttribute('aria-label', 'Vista previa: ' + characterName(side, animal) + ', marco ' + frames.themes[frame]
        + (worn.length ? ', con ' + worn.join(', ') : ''));
      const dirty = !same(look, getCosmetics()) || frame !== getEquipped();
      q('.av-shop-save').disabled = !dirty;
      q('.av-shop-clear').disabled = !dirty;
      q('.av-shop-preview-caption').textContent = dirty ? 'Vista previa (sin guardar)' : 'Tu avatar equipado';
    }
    const items = () => category === 'fondos'
      ? Object.entries(frames.themes).map(([id, name]) => ({ id, name, art: frames.art(side, id) }))
      : catalogue[category];
    const isPreviewing = item => category === 'fondos' ? frame === item.id : cosm.has(look, category, item.id);
    const isEquipped = item => category === 'fondos' ? getEquipped() === item.id : cosm.has(getCosmetics(), category, item.id);

    function renderGrid() {
      for (const btn of tabs.children) btn.setAttribute('aria-pressed', String(btn.dataset.category === category));
      const [, title, glyph] = categories.find(entry => entry[0] === category);
      q('.av-shop-heading').innerHTML = icon(glyph) + '<span>' + title + '</span>';
      q('.av-shop-desc').textContent = descriptions[category];
      grid.replaceChildren();
      for (const item of items()) {
        const card = document.createElement('article');
        card.className = 'av-shop-card';
        const trying = isPreviewing(item);
        const equipped = isEquipped(item);
        card.dataset.active = String(trying);
        card.dataset.equipped = String(equipped);
        const thumb = document.createElement('button');
        thumb.type = 'button';
        thumb.className = 'av-shop-thumb';
        thumb.setAttribute('aria-label', (trying ? 'Quitar de la vista previa: ' : 'Probar: ') + label(item));
        thumb.setAttribute('aria-pressed', String(trying));
        if (category === 'deluxe') {
          const img = document.createElement('img'); img.src = heroArt(side, animal).src; img.alt = ''; thumb.append(img);
          const mark = document.createElement('span'); mark.className = 'av-shop-deluxe-mark'; mark.innerHTML = icon(item.icon); thumb.append(mark);
        } else if (item.art || item.flag) {
          const img = document.createElement('img'); img.src = item.flag ? cosm.flagArt(side) : item.art; img.alt = ''; thumb.append(img);
          if (item.flag && item.id !== 'estandarte') {
            const mark = document.createElement('span'); mark.className = 'av-shop-flag-mark'; mark.innerHTML = icon(item.icon); thumb.append(mark);
          }
        } else thumb.innerHTML = icon(item.icon);
        const title = document.createElement('strong'); title.textContent = item.name;
        const meta = document.createElement('small');
        meta.textContent = equipped ? '✔ Equipado' : trying ? 'Probando' : 'Gratis';
        const action = document.createElement('button');
        action.type = 'button';
        action.className = 'av-shop-action';
        if (category === 'fondos') {
          action.textContent = equipped ? 'Equipado' : 'Equipar';
          action.disabled = equipped;
        } else action.textContent = equipped ? 'Quitar' : 'Equipar';
        action.setAttribute('aria-label', action.textContent + ': ' + item.name);
        action.addEventListener('click', () => equip(item));
        thumb.addEventListener('click', () => tryOn(item));
        card.append(thumb, title, meta, action);
        grid.append(card);
      }
    }
    function tryOn(item) {
      if (category === 'fondos') frame = item.id;
      else look = cosm.toggle(look, category, item.id);
      const on = isPreviewing(item);
      say(on ? 'Probando ' + item.name + '. Pulsa «Equipar» para guardarlo.' : item.name + ' fuera de la vista previa.');
      renderPreview(); renderGrid();
    }
    function equip(item) {
      if (category === 'fondos') {
        frame = item.id;
        onEquip(item.id);
        say(item.name + ' equipado. Se verá en la sala de espera.');
      } else {
        const next = cosm.toggle(getCosmetics(), category, item.id);
        onCosmetics(next);
        const on = cosm.has(next, category, item.id);
        if (cosm.has(look, category, item.id) !== on) look = cosm.toggle(look, category, item.id);
        say(on ? item.name + ' equipado. Se verá en la sala de espera.' : item.name + ' quitado.');
      }
      renderPreview(); renderGrid();
    }
    for (const [id, title, glyph] of categories) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.category = id;
      btn.innerHTML = icon(glyph) + '<span>' + title + '</span>';
      btn.addEventListener('click', () => { category = id; renderGrid(); });
      tabs.append(btn);
    }
    sideSelect.addEventListener('change', () => { side = sideSelect.value; renderCharacters(); renderPreview(); renderGrid(); });
    charSelect.addEventListener('change', () => { animal = charSelect.value; renderPreview(); if (category === 'deluxe') renderGrid(); });
    q('.av-shop-save').addEventListener('click', () => {
      onEquip(frame);
      onCosmetics(look);
      say('¡Listo! Tu avatar quedó equipado.');
      renderPreview(); renderGrid();
    });
    q('.av-shop-clear').addEventListener('click', () => {
      look = cosm.normalize(getCosmetics());
      frame = getEquipped();
      say('Vista previa igual a lo que tienes equipado.');
      renderPreview(); renderGrid();
    });
    return {
      open(initialSide, initialCharacter) {
        side = initialSide === 'R' ? 'R' : 'I';
        animal = roster[side].includes(initialCharacter) ? initialCharacter : defaultCharacter(side);
        sideSelect.value = side;
        category = 'fondos';
        frame = getEquipped();
        look = cosm.normalize(getCosmetics());
        say(cosm.isEmpty(look) ? 'Toca un artículo para probarlo y pulsa «Equipar» para guardarlo.'
          : 'Llevas puesto: ' + cosm.describe(look).join(', ') + '.');
        renderWallet(); renderCharacters(); renderPreview(); renderGrid();
      },
    };
  };
})();
