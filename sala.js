'use strict';

// Sala de espera de combate: misma presentación para «Contra la IA» y «Contra otro jugador».
// Este módulo solo dibuja y emite intenciones; online.js decide qué está permitido y habla con el servidor.
window.RealesIdealesSala = function createSala({
  characterName, heroArt, powerArt, sides, roster, powers, modes, progression,
  onCharacter, onPower, onFaction, onMode, onReady, onStart, onChat, onLeave, onInvite,
}) {
  const byId = id => document.getElementById(id);
  const root = byId('war-room');
  const seats = { me: byId('wr-me'), rival: byId('wr-rival') };
  const pop = byId('wr-hero-pop');
  const characterDialog = byId('wr-character-dialog');
  const specialDialog = byId('wr-special-dialog');
  const characterGrid = byId('wr-character-grid');
  const specialGrid = byId('wr-special-grid');
  const readyButton = byId('online-ready');
  const goButton = byId('wr-go');
  const goNote = byId('wr-go-note');
  const unreadyButton = byId('wr-unready');
  const startHint = root.querySelector('.wr-start-hint');
  const specialButton = byId('wr-special');
  const changeButton = byId('wr-change');
  const chatLog = byId('wr-chat-log');
  const chatForm = byId('wr-chat-form');
  const chatInput = byId('wr-chat-input');
  const modeInputs = [...root.querySelectorAll('input[name="wr-mode"]')];
  // La invitación vive dentro del panel vacío del rival.
  seats.rival.append(byId('wr-code'));
  let view = null;
  let chatSignature = '';
  let countdown = null;
  const POWER_ORDER = ['fire', 'electric', 'frost', 'random'];

  function element(tag, className = '', text = '') {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  const number = value => Number(value).toLocaleString('es-EC');

  function fillXpBar(bar, rank) {
    const fill = bar.querySelector('i');
    const label = bar.querySelector('small');
    const percent = rank ? rank.progressPercent : 0;
    fill.style.width = percent + '%';
    fill.hidden = percent === 0;
    bar.setAttribute('aria-valuenow', String(percent));
    label.textContent = !rank ? '' : rank.isMax ? 'Rango máximo'
      : number(rank.xp) + ' / ' + number(rank.nextXp) + ' XP';
  }

  // Cosméticos equipados en la tienda de avatares: capas detrás y delante del personaje.
  function renderCosmetics(node, side, value, full) {
    const cosm = window.RealesIdealesCosmeticos;
    const look = side ? cosm.normalize(value) : cosm.normalize({});
    const key = side + ':' + JSON.stringify(look);
    const back = node.querySelector('.wr-cosm.cosm-back');
    const front = node.querySelector('.wr-cosm.cosm-front');
    back.dataset.full = front.dataset.full = String(Boolean(full));
    if (back.dataset.key === key) return;
    back.dataset.key = key;
    const layers = cosm.layers(side, look);
    back.innerHTML = layers.back;
    front.innerHTML = layers.front;
    const worn = cosm.describe(look);
    node.querySelector('.wr-hero-art').alt = worn.length ? 'Con ' + worn.join(', ') : '';
  }

  function renderSeat(node, player, { own }) {
    const side = player.side;
    node.dataset.side = side ?? 'none';
    const frames = window.RealesIdealesMarcos;
    const frame = frames.normalize(player.frame);
    if (side && frame !== 'clasico') {
      node.dataset.frame = frame;
      node.style.setProperty('--wr-frame-image', 'url("' + frames.art(side, frame) + '")');
    } else {
      delete node.dataset.frame;
      node.style.removeProperty('--wr-frame-image');
    }
    node.dataset.ready = String(Boolean(player.ready));
    node.dataset.empty = String(Boolean(player.empty));
    node.dataset.ai = String(Boolean(player.ai));
    node.dataset.offline = String(player.connected === false);
    const rank = player.xp == null ? null : progression.getProgress(player.xp);
    const insignia = node.querySelector('.wr-insignia');
    const level = rank?.level ?? 0;
    if (insignia.dataset.level !== String(level)) {
      insignia.dataset.level = String(level);
      insignia.innerHTML = rank ? progression.badgeSvg(rank.level) : '';
    }
    const levelNode = node.querySelector('.wr-level');
    levelNode.textContent = rank ? String(rank.level) : '';
    levelNode.hidden = !rank;
    node.querySelector('.wr-rank').textContent = player.ai ? 'Rival automático'
      : player.empty ? 'Plaza libre' : rank?.name ?? '';
    node.querySelector('.wr-host-chip').hidden = !player.host || view.kind === 'ai' || Boolean(player.empty);
    node.querySelector('.wr-plate-line').title = player.empty || player.ai ? ''
      : player.name + (rank ? ' · Nivel ' + rank.level + ' · ' + rank.name : '');
    const bar = node.querySelector('.wr-xpbar');
    bar.hidden = !rank;
    fillXpBar(bar, rank);
    const nameText = player.empty ? 'Plaza libre' : player.name;
    node.querySelector('.wr-name-text').textContent = nameText;
    node.querySelector('.wr-plate-line').dataset.long = String(nameText.length > 10);

    const hero = node.querySelector('.wr-hero');
    const art = node.querySelector('.wr-hero-art');
    const flag = node.querySelector('.wr-hero-flag');
    const caption = node.querySelector('.wr-hero-caption');
    const known = side && player.character && !player.empty;
    art.hidden = !known;
    if (known) {
      const source = heroArt(side, player.character);
      if (art.getAttribute('src') !== source.src) art.src = source.src;
      art.dataset.full = String(source.full);
    }
    renderCosmetics(node, known ? side : null, player.cosmetics, known && heroArt(side, player.character).full);
    const flagSide = side ?? (own ? 'R' : view.me.side === 'I' ? 'R' : 'I');
    const emblem = 'assets/clay/emblemas/' + (flagSide === 'I' ? 'idealista' : 'realista') + '.webp';
    const flagArt = flag.querySelector('img');
    if (flagArt.getAttribute('src') !== emblem) flagArt.src = emblem;
    const flagLabel = 'Elegir ' + sides[flagSide];
    flag.dataset.faction = flagSide;
    flag.disabled = view.factionLocked || view.pending || !view.factionChoices.includes(flagSide);
    flag.setAttribute('aria-label', flagLabel);
    flag.setAttribute('aria-pressed', String(flagSide === view.me.side));
    flag.title = flag.disabled ? sides[flagSide] : flagLabel;
    const name = known ? characterName(side, player.character) : '';
    caption.textContent = !side ? (player.empty ? 'Plaza libre' : 'Bando por definir')
      : name + ' · ' + sides[side];
    const powerBadge = node.querySelector('.wr-hero-power');
    const showPower = modes[view.mode].specials && player.power && known;
    powerBadge.hidden = !showPower;
    if (showPower) {
      powerBadge.querySelector('img').src = powerArt(player.power);
      powerBadge.title = powers[player.power].name;
    }
    hero.disabled = !own || view.pending || player.ready;
    hero.setAttribute('aria-label', own
      ? (name ? 'Tu personaje: ' + name + '. Pulsa para cambiar' : 'Elige tu personaje')
      : (name ? 'Personaje rival: ' + name : 'Plaza rival'));
    hero.setAttribute('aria-expanded', String(own && !pop.hidden));

    if (!own) {
      const stateText = player.empty ? 'Libre' : player.connected === false ? 'Sin conexión'
        : player.ready ? 'Listo' : 'Espera';
      node.querySelector('.wr-state-text').textContent = stateText;
      node.querySelector('.wr-state').setAttribute('aria-label', 'Estado del rival: ' + stateText);
    }
  }

  function renderModes() {
    for (const input of modeInputs) {
      input.checked = input.value === view.mode;
      input.disabled = !view.canEditMode || view.pending;
    }
    root.querySelector('#wr-modes').dataset.locked = String(!view.canEditMode);
    byId('wr-mode-note').textContent = modes[view.mode].description
      + (view.canEditMode ? '' : ' Solo el anfitrión elige el modo.');
  }

  function renderActions() {
    const me = view.me;
    const specials = modes[view.mode].specials;
    const canStart = view.canStart;
    const locked = view.pending || me.ready;
    readyButton.hidden = canStart;
    readyButton.textContent = me.ready ? 'Listo' : 'En espera';
    readyButton.setAttribute('aria-pressed', String(Boolean(me.ready)));
    readyButton.title = me.ready ? 'Pulsa para cancelar tu confirmación' : 'Confirma tu selección';
    readyButton.setAttribute('aria-label', me.ready ? readyButton.textContent + ': cancelar confirmación'
      : view.canReady ? 'Confirmar selección' : 'Espera a elegir bando');
    readyButton.disabled = view.pending || !view.canReady;
    goButton.hidden = !canStart;
    goButton.disabled = !canStart || view.pending;
    startHint.hidden = !canStart || view.pending;
    unreadyButton.hidden = view.kind !== 'online' || !canStart;
    unreadyButton.disabled = view.pending;
    changeButton.disabled = locked;
    specialButton.disabled = locked || !specials || !me.side;
    specialButton.dataset.banned = String(!specials);
    const note = byId('wr-special-note');
    note.textContent = specials ? 'Elige Fuego Victorioso, Asalto Eléctrico, Escarcha Especial o Aleatorio.'
      : 'No Especiales: los poderes están desactivados para ambos bandos.';
    updateGoNote();
  }

  function updateGoNote() {
    if (!view) return;
    let text = view.notice || (view.allReady && !view.canStart ? 'El anfitrión inicia el combate.' : '');
    if (view.autoStartAt) {
      const seconds = Math.max(0, Math.ceil((view.autoStartAt - Date.now()) / 1000));
      const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
      text = (view.me.host ? 'Empieza solo en ' : '¡Confirma! Empieza en ') + clock;
    }
    goNote.hidden = !text;
    if (goNote.textContent !== text) goNote.textContent = text;
    goNote.dataset.urgent = String(Boolean(view.autoStartAt));
  }

  function renderChat() {
    chatForm.hidden = !view.chat;
    const signature = JSON.stringify(view.messages);
    if (signature === chatSignature) return;
    chatSignature = signature;
    const follow = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 28;
    chatLog.replaceChildren(...view.messages.map(entry => {
      const line = element('li', entry.system ? 'system' : entry.own ? 'own' : 'rival');
      if (!entry.system) line.append(element('b', '', '[' + entry.name + ']'), ' ');
      line.append(document.createTextNode(entry.text));
      return line;
    }));
    if (follow) chatLog.scrollTop = chatLog.scrollHeight;
  }

  function renderFooter() {
    const rank = progression.getProgress(view.me.xp ?? 0);
    byId('wr-next-rank').textContent = rank.isMax ? 'Rango máximo' : rank.nextName;
    const text = byId('wr-remaining-text');
    text.replaceChildren();
    if (rank.isMax) text.textContent = 'Gran Mariscal';
    else text.append('Faltan ', element('b', '', number(rank.remaining) + ' XP'));
    fillXpBar(byId('wr-footer-bar'), rank);
  }

  function render(next) {
    view = next;
    root.dataset.kind = view.kind;
    root.dataset.mode = view.mode;
    renderSeat(seats.me, view.me, { own: true });
    renderSeat(seats.rival, view.rival, { own: false });
    renderModes();
    renderActions();
    renderChat();
    renderFooter();
    const code = byId('wr-code');
    // La invitación solo hace falta mientras la plaza rival está libre.
    code.hidden = !view.code || !view.rival.empty;
    if (view.code) byId('online-room-code').textContent = view.code;
    clearInterval(countdown);
    if (view.autoStartAt) countdown = setInterval(updateGoNote, 500);
    if (characterDialog.open) renderCharacterGrid();
  }

  function closePop() {
    pop.hidden = true;
    seats.me.querySelector('.wr-hero').setAttribute('aria-expanded', 'false');
  }

  function renderCharacterGrid() {
    const side = view.me.side;
    const tabs = byId('wr-faction-tabs');
    for (const tab of tabs.querySelectorAll('button')) {
      const faction = tab.dataset.faction;
      tab.hidden = !view.factionChoices.includes(faction);
      tab.disabled = view.factionLocked || view.pending;
      tab.setAttribute('aria-pressed', String(faction === (view.factionPick ?? side)));
    }
    const note = byId('wr-faction-note');
    note.hidden = !view.factionNote;
    note.textContent = view.factionNote ?? '';
    const names = side ? roster[side] : [];
    const signature = side + '|' + view.me.character + '|' + view.pending;
    if (characterGrid.dataset.signature === signature) return;
    characterGrid.dataset.signature = signature;
    characterGrid.replaceChildren(...(side ? names.map(animal => {
      const option = element('button', 'wr-pick');
      option.type = 'button';
      option.dataset.side = side;
      option.setAttribute('aria-pressed', String(animal === view.me.character));
      option.disabled = view.pending;
      const image = element('img');
      image.alt = '';
      image.src = heroArt(side, animal).src;
      image.width = 72; image.height = 108;
      option.append(image, element('span', 'wr-pick-name', characterName(side, animal)));
      option.addEventListener('click', () => {
        characterDialog.close();
        onCharacter(animal);
      });
      return option;
    }) : [element('p', 'wr-dialog-note', 'Primero elige tu bando.')]));
  }

  function renderSpecialGrid() {
    specialGrid.replaceChildren(...POWER_ORDER.map(key => {
      const option = element('button', 'wr-pick power');
      option.type = 'button';
      option.dataset.power = key;
      option.setAttribute('aria-pressed', String(key === view.me.power));
      const image = element('img');
      image.alt = '';
      image.src = powerArt(key);
      image.width = image.height = 96;
      const copy = element('span', 'wr-pick-copy');
      copy.append(element('strong', '', powers[key].name), element('small', '', powers[key].summary));
      option.append(element('span', 'wr-banner', ''), copy);
      option.firstChild.append(image);
      option.addEventListener('click', () => {
        specialDialog.close();
        onPower(key);
      });
      return option;
    }));
  }

  function openCharacters() {
    closePop();
    if (!view || view.me.ready) return;
    renderCharacterGrid();
    characterDialog.showModal();
  }

  seats.me.querySelector('.wr-hero').addEventListener('click', event => {
    event.stopPropagation();
    if (!view || view.me.ready) return;
    if (!pop.hidden) return closePop();
    const hero = seats.me.querySelector('.wr-hero');
    const box = hero.getBoundingClientRect();
    const base = root.getBoundingClientRect();
    pop.style.setProperty('--pop-x', (box.left - base.left + box.width * .5) + 'px');
    pop.style.setProperty('--pop-y', (box.top - base.top + box.height * .62) + 'px');
    pop.hidden = false;
    hero.setAttribute('aria-expanded', 'true');
    byId('wr-pop-change').focus({ preventScroll: true });
  });
  byId('wr-pop-change').addEventListener('click', openCharacters);
  changeButton.addEventListener('click', openCharacters);
  root.addEventListener('click', event => {
    if (!pop.contains(event.target)) closePop();
    const factionButton = event.target.closest('.wr-hero-flag, #wr-faction-tabs button');
    if (factionButton && !factionButton.disabled) onFaction(factionButton.dataset.faction);
  });
  root.addEventListener('keydown', event => { if (event.key === 'Escape' && !pop.hidden) { event.stopPropagation(); closePop(); } });
  specialButton.addEventListener('click', () => {
    if (!view || specialButton.disabled) return;
    renderSpecialGrid();
    specialDialog.showModal();
  });
  for (const input of modeInputs) {
    input.addEventListener('change', () => { if (input.checked) onMode(input.value); });
  }
  readyButton.addEventListener('click', () => onReady());
  unreadyButton.addEventListener('click', () => onReady());
  goButton.addEventListener('click', () => { if (view?.canStart) onStart(); });
  chatForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    Promise.resolve(onChat(text)).then(sent => { if (sent !== false && chatInput.value.trim() === text) chatInput.value = ''; });
  });
  byId('online-leave').addEventListener('click', () => onLeave());
  byId('online-invite').addEventListener('click', () => onInvite());
  // Los diálogos internos no deben cerrar la sala con Escape.
  for (const node of [characterDialog, specialDialog]) node.addEventListener('cancel', event => event.stopPropagation());

  return {
    render,
    show() {
      root.hidden = false;
      root.closest('dialog')?.setAttribute('data-view', 'sala');
      byId('wr-title').focus({ preventScroll: true });
      root.closest('.online-shell').scrollTop = 0;
    },
    hide() {
      root.hidden = true;
      root.closest('dialog')?.removeAttribute('data-view');
      clearInterval(countdown);
      closePop();
      for (const node of [characterDialog, specialDialog]) if (node.open) node.close();
      chatSignature = '';
      view = null;
    },
    get visible() { return !root.hidden; },
  };
};
