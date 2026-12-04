'use strict';

const progression = window.RealesIdealesProgression;
const ROOM_CODE = /^[A-Z2-9]{4,5}$/;

window.RealesIdealesOnline = function createOnline({ characterArt, heroArt, powerArt, characterName, sides, roster, powers, modes, defaultCharacter,
  onMatch, onNotice, onLost, createLoadout, onOffline, onPrepare, prepareRoom, prepareMatch, onSettings, getProgressProfile, getGold = () => 0 }) {
  const byId = id => document.getElementById(id);
  const lobby = byId('online-lobby');
  const transition = byId('online-transition');
  const transitionTitle = byId('wr-transition-title');
  const transitionCount = byId('wr-transition-count');
  const transitionCancel = byId('wr-transition-cancel');
  const directory = byId('online-directory');
  const setup = byId('online-setup');
  const roomZone = byId('online-room-zone');
  const roomsSection = roomZone.querySelector('.online-rooms');
  const setupHome = setup.parentElement;
  const modeChoices = byId('online-mode-choices');
  const aiChoice = byId('online-mode-ai');
  const playerChoice = byId('online-mode-player');
  const arenaPoster = 'assets/escenario/campo-andino-poster.webp';
  const createForm = byId('online-create-form');
  const offlineForm = byId('offline-match-form');
  const setupTitle = byId('online-setup-title');
  const joinForm = byId('online-join-form');
  const joinConfirm = byId('online-join-confirm');
  const joinSelected = byId('online-join-selected');
  const menu = byId('online-menu');
  const menuItems = byId('online-menu-items');
  const avatar = byId('online-avatar');
  const frames = window.RealesIdealesMarcos;
  const frameField = byId('online-frame-field');
  const frameSide = byId('online-frame-side');
  const frameOptions = byId('online-frame-options');
  const chatForm = byId('online-chat-form');
  const chatInput = byId('online-chat-message');
  const chatLog = byId('online-chat-log');
  const playersList = byId('online-players-list');
  const lobbySession = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const roomPanel = byId('war-room');
  const nameInput = byId('online-name');
  const codeInput = byId('online-code');
  const status = byId('online-status');
  const roomsNode = byId('online-rooms');
  const roomPages = byId('online-room-pages');
  const roomPrev = byId('online-room-prev');
  const roomNext = byId('online-room-next');
  const roomPageStatus = byId('online-room-page-status');
  const ROOMS_PER_PAGE = 3;
  const roomModeIcons = {
    classic: 'clasico',
    'no-specials': 'no-especiales',
    'no-time': 'no-tiempo',
    'sudden-death': 'muerte-subita',
  };
  const profileRankCard = byId('online-profile-rank');
  const api = /^https?:$/.test(location.protocol) && ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://' + location.hostname + ':8080'
    : document.querySelector('meta[name="multiplayer-api"]').content;
  const sessionKey = 'reales-ideales-sala';
  const nameKey = 'reales-ideales-jugador';
  let seat = null;
  let room = null;
  let choice = null;
  let faction = null;
  let version = -1;
  let timeout = null;
  let generation = 0;
  let pending = false;
  let listings = [];
  let selected = '';
  let filter = 'all';
  let roomPage = 0;
  let setupMode = '';
  let offlineReturn = '';
  let createFaction = 'I';
  let offlineSide = 'I';
  let aiRoom = null;
  let preview = null;
  let previewTimer = null;
  let serverOffset = 0;
  let localNotice = '';
  let lobbyFocus = null;
  let socialSignature = '';
  let sendingChat = false;
  let directorySignature = '';
  let disconnected = false;
  let rivalMissing = false;
  let roomMessages = [];
  let snapshotAutoStart = null;
  let snapshotCountdown = null;
  let roomEntry = null;
  let matchEntry = null;
  let readyFlow = null;

  let savedName = '';
  let savedAvatar = 'otorongo';
  let savedFrame = 'clasico';
  let selectedFrame = savedFrame;
  try {
    savedName = localStorage.getItem(nameKey) ?? '';
    savedAvatar = localStorage.getItem(nameKey + '-avatar') === 'llama' ? 'llama' : 'otorongo';
    savedFrame = frames.normalize(localStorage.getItem(nameKey + '-marco'));
  } catch { /* sin almacenamiento */ }
  nameInput.value = savedName;
  avatar.value = savedAvatar;

  try { createFaction = localStorage.getItem(nameKey + '-bando') === 'R' ? 'R' : 'I'; } catch { /* sin almacenamiento */ }
  const offlinePicker = createLoadout(byId('offline-loadout'), { onFaction: selectOfflineFaction });
  const offlineRivalPicker = createLoadout(byId('offline-rival-loadout'));
  const offlineNote = byId('offline-faction-note');
  function opposite(side) { return side === 'I' ? 'R' : 'I'; }
  function selectOfflineFaction(faction, reset = false) {
    offlineSide = faction === 'coin' ? (Math.random() < .5 ? 'R' : 'I') : faction;
    offlineNote.hidden = faction !== 'coin';
    offlineNote.textContent = faction === 'coin' ? 'La moneda te asignó ' + sides[offlineSide] + '.' : '';
    offlinePicker.render({ side: offlineSide, faction, value: reset ? {} : undefined });
    offlineRivalPicker.render({ side: opposite(offlineSide), value: reset ? {} : undefined });
  }
  function rememberFaction(side) {
    createFaction = side;
    try { localStorage.setItem(nameKey + '-bando', side); } catch { /* sin almacenamiento */ }
  }

  // === Sala de espera compartida ===
  const sala = window.RealesIdealesSala({
    characterName, heroArt, powerArt, sides, roster, powers, modes, progression: window.RealesIdealesProgression,
    onCharacter: animal => changeLoadout({ character: animal }),
    onPower: power => changeLoadout({ power }),
    onFaction: chooseFaction,
    onMode: chooseMode,
    onReady: toggleReady,
    onStart: startCombat,
    onChat: sendRoomChat,
    onLeave: () => back(),
    onInvite: invite,
  });
  // Secuencia de inicio: 1 s de cinta «LISTO», 5 s de cuenta y pantalla del logo (mínimo 1,5 s).
  const READY_LED_MS = 1000;
  const READY_COUNT_S = 5;
  const LOADING_MIN_MS = 1500;
  const LOADING_FADE_MS = 320;
  const versusBand = document.querySelector('.wr-versus');
  let loadingSince = 0;
  function setVersusReady(on) {
    if (versusBand) versusBand.dataset.ready = String(Boolean(on));
  }
  function reducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  function showTransition(title, count = 0, loading = false) {
    transition.dataset.countdown = String(count > 0);
    transition.dataset.loading = String(loading);
    delete transition.dataset.leaving;
    if (!loading) loadingSince = 0;
    else if (!loadingSince) loadingSince = Date.now();
    if (transitionTitle.textContent !== title) transitionTitle.textContent = title;
    transitionCount.hidden = transitionCancel.hidden = !count;
    transitionCancel.disabled = pending;
    if (count && transitionCount.textContent !== String(count)) transitionCount.textContent = count;
    if (!transition.open) transition.showModal();
  }

  function closeTransition() {
    if (transition.open) transition.close();
    transitionCount.hidden = transitionCancel.hidden = true;
    delete transition.dataset.leaving;
    loadingSince = 0;
  }
  // Mantiene el logo al menos 1,5 s y lo retira con un fundido.
  function finishLoading() {
    const wait = loadingSince ? Math.max(0, LOADING_MIN_MS - (Date.now() - loadingSince)) : 0;
    return new Promise(resolve => setTimeout(resolve, wait)).then(() => {
      if (!transition.open) return;
      transition.dataset.leaving = 'true';
      return new Promise(resolve => setTimeout(resolve, reducedMotion() ? 0 : LOADING_FADE_MS));
    }).then(closeTransition);
  }

  function enterPreparedRoom(players, render) {
    if (roomEntry) return;
    showTransition('Cargando sala…');
    const entry = roomEntry = prepareRoom(players);
    entry.then(() => {
      if (roomEntry !== entry) return;
      roomEntry = null;
      showSala();
      closeTransition();
      render();
    });
  }

  function clearReadyFlow() {
    if (readyFlow) clearInterval(readyFlow.timer);
    readyFlow = null;
    setVersusReady(false);
  }

  function syncReadyFlow() {
    if (readyFlow?.local) return;
    if (!snapshotCountdown) {
      if (readyFlow) {
        clearReadyFlow();
        closeTransition();
      }
      return;
    }
    if (snapshotCountdown.id !== readyFlow?.id) {
      clearReadyFlow();
      const flow = readyFlow = { id: snapshotCountdown.id, deadline: snapshotCountdown.at + serverOffset };
      flow.timer = setInterval(tickReadyFlow, 100);
    }
    tickReadyFlow();
  }

  function tickReadyFlow() {
    const flow = readyFlow;
    if (!flow) return;
    const left = flow.deadline - Date.now();
    setVersusReady(true);
    if (left > READY_COUNT_S * 1000) return;
    if (left > 0) {
      showTransition('La partida está a punto de empezar', Math.min(READY_COUNT_S, Math.ceil(left / 1000)));
      return;
    }
    if (flow.local) {
      launchAiMatch(flow);
      return;
    }
    showTransition(flow.sent ? 'Esperando al rival…' : 'Cargando partida…', 0, true);
    if (!flow.assets) {
      flow.assets = prepareMatch().then(() => { flow.prepared = true; });
    }
    if (!flow.prepared || flow.sending || flow.sent || !seat || Date.now() < (flow.retryAt ?? 0)) return;
    flow.sending = true;
    request('/' + seat.code + '/loaded', { countdown: flow.id }).then(snapshot => {
      if (readyFlow !== flow) return;
      flow.sent = true;
      accept(snapshot);
    }).catch(() => {
      flow.retryAt = Date.now() + 700;
    }).finally(() => { flow.sending = false; });
  }

  function playOnlineSnapshot(snapshot) {
    if (matchEntry) {
      matchEntry.snapshot = snapshot;
      return;
    }
    if (!lobby.open) {
      onMatch(snapshot);
      return;
    }
    const prepared = readyFlow?.assets;
    clearReadyFlow();
    roomEntry = null;
    showTransition('Cargando partida…', 0, true);
    const entry = matchEntry = { snapshot };
    (prepared ?? prepareMatch()).then(() => {
      if (matchEntry !== entry) return;
      matchEntry = null;
      lobby.close();
      onMatch(entry.snapshot);
      return finishLoading();
    });
  }

  function cancelReadyFlow() {
    if (!readyFlow || Date.now() >= readyFlow.deadline) return;
    if (readyFlow.local) {
      clearReadyFlow();
      closeTransition();
      if (aiRoom) sala.render(aiView());
      return;
    }
    if (!pending) toggleReady();
  }

  transitionCancel.addEventListener('click', cancelReadyFlow);
  transition.addEventListener('cancel', event => {
    event.preventDefault();
    cancelReadyFlow();
  });

  function systemNote(text) {
    aiRoom.messages.push({ system: true, text });
    if (aiRoom.messages.length > 30) aiRoom.messages.shift();
  }
  function aiView() {
    const me = { name: savedName || 'Tú', xp: getProgressProfile().xp, side: aiRoom.side,
      character: aiRoom.character, power: aiRoom.power, frame: savedFrame, ready: Boolean(readyFlow?.local), host: true };
    const rivalSide = opposite(aiRoom.side);
    const rival = { name: 'IA', ai: true, side: rivalSide, character: defaultCharacter(rivalSide),
      power: 'random', ready: true, xp: null };
    return {
      kind: 'ai', mode: aiRoom.mode, me, rival, canEditMode: true, canReady: true,
      allReady: true, canStart: !readyFlow?.local, pending: false,
      factionChoices: ['I', 'R'], factionLocked: false, factionNote: '',
      messages: aiRoom.messages, chat: false, notice: '',
    };
  }
  function openAiRoom() {
    aiRoom = { side: createFaction, character: defaultCharacter(createFaction), power: 'fire',
      mode: aiRoom?.mode ?? 'classic', messages: [] };
    systemNote('Sala contra la IA en Montañas del Duelo.');
    systemNote('La IA (' + sides[opposite(aiRoom.side)] + ') está ¡Lista!');
    const { me, rival } = aiView();
    enterPreparedRoom([me, rival], () => sala.render(aiView()));
  }
  function showSala() {
    setup.hidden = true;
    placeSetup(false);
    directory.hidden = true;
    setupMode = '';
    lobby.dataset.view = 'sala';
    message('');
    if (!sala.visible) sala.show();
  }
  function hideSala() {
    roomEntry = null;
    if (readyFlow?.local) clearReadyFlow();
    sala.hide();
    delete lobby.dataset.view;
    aiRoom = null;
  }
  function changeLoadout(change) {
    if (aiRoom) {
      Object.assign(aiRoom, change);
      sala.render(aiView());
      return;
    }
    if (!seat || !room) return;
    const me = room.players.find(player => player.side === seat.side);
    if (me?.ready) return;
    preview = { ...currentLoadout(), ...change };
    rememberSeat({ ...seat, loadout: preview });
    renderRoom();
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      if (!seat || faction && !faction.assignment) return;
      request('/' + seat.code + '/loadout', preview).then(accept).catch(error => message(error.message, true));
    }, 250);
  }
  function chooseFaction(choice) {
    if (aiRoom) {
      if (choice === aiRoom.side || !['I', 'R'].includes(choice)) return;
      rememberFaction(choice);
      Object.assign(aiRoom, { side: choice, character: defaultCharacter(choice) });
      systemNote('Juegas con los ' + sides[choice] + '. La IA dirige a los ' + sides[opposite(choice)] + '.');
      sala.render(aiView());
      return;
    }
    if (['I', 'R'].includes(choice)) rememberFaction(choice);
    preview = null;
    updateRoom('faction', { faction: choice });
  }
  function chooseMode(next) {
    if (!modes[next]) return;
    if (aiRoom) {
      if (aiRoom.mode === next) return;
      aiRoom.mode = next;
      systemNote('Modo de juego: ' + modes[next].name + '.');
      sala.render(aiView());
      return;
    }
    updateRoom('mode', { mode: next });
  }
  function toggleReady() {
    if (readyFlow?.local) {
      cancelReadyFlow();
      return;
    }
    if (!seat || !room || pending || faction && !faction.assignment && !faction.choice) return;
    const me = room.players.find(player => player.side === seat.side);
    clearTimeout(previewTimer);
    updateRoom('ready', { ...currentLoadout(), ready: !me.ready });
  }
  async function startCombat() {
    if (aiRoom) {
      if (readyFlow) return;
      const flow = readyFlow = { id: 'ai', local: true, room: aiRoom,
        deadline: Date.now() + READY_LED_MS + READY_COUNT_S * 1000 };
      flow.timer = setInterval(tickReadyFlow, 100);
      sala.render(aiView());
      tickReadyFlow();
      return;
    }
    updateRoom('start', {});
  }
  async function launchAiMatch(flow) {
    clearInterval(flow.timer);
    if (flow.started) return;
    flow.started = true;
    const current = flow.room;
    const aiSide = opposite(current.side);
    const loadouts = {
      [current.side]: { character: current.character, power: current.power },
      [aiSide]: { character: defaultCharacter(aiSide), power: 'random' },
    };
    const { side, mode } = current;
    showTransition('Cargando partida…', 0, true);
    await prepareMatch();
    if (readyFlow !== flow || aiRoom !== current) return;
    clearReadyFlow();
    closeLobby();
    onOffline('ai', side, loadouts, mode);
    await finishLoading();
  }
  async function sendRoomChat(text) {
    if (!seat) return false;
    try {
      accept(await request('/' + seat.code + '/chat', { text }));
      return true;
    } catch (error) {
      message(error.message, true);
      return false;
    }
  }
  async function invite() {
    if (!seat) return;
    const url = new URL(location.href);
    url.searchParams.set('sala', seat.code);
    try {
      await navigator.clipboard.writeText(url.href);
      localNotice = 'Invitación copiada.';
    } catch {
      localNotice = 'Comparte el código ' + seat.code + '.';
    }
    renderRoom();
    setTimeout(() => { localNotice = ''; if (seat && room?.state === 'waiting') renderRoom(); }, 4000);
  }
  function currentLoadout() {
    const me = room?.players.find(player => player.side === seat?.side);
    const base = { character: me?.character ?? defaultCharacter(seat?.side ?? 'I'), power: me?.power ?? 'fire' };
    const merged = { ...base, ...(preview ?? {}) };
    if (!roster[seat?.side]?.includes(merged.character)) merged.character = defaultCharacter(seat?.side ?? 'I');
    if (!powers[merged.power]) merged.power = 'fire';
    return merged;
  }

  function appendRankDisplay(host, xp, compact = false) {
    const rank = progression.getProgress(xp);
    host.classList.add('online-rank-display');
    if (compact) host.classList.add('compact');
    const emblem = element('span', 'rank-insignia');
    emblem.innerHTML = progression.badgeSvg(rank.level);
    const copy = element('span', 'online-rank-copy');
    const heading = element('span', 'online-rank-heading');
    heading.append(element('b', '', 'Niv. ' + rank.level), element('strong', '', rank.name));
    const bar = element('span', 'rank-progress');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', String(rank.progressPercent));
    bar.setAttribute('aria-label', 'Progreso hacia el siguiente grado');
    const fill = element('span');
    fill.style.width = rank.progressPercent + '%';
    bar.append(fill);
    const detail = element('small', '', rank.isMax ? 'Rango máximo'
      : rank.xp.toLocaleString('es-EC') + ' / ' + rank.nextXp.toLocaleString('es-EC')
        + ' XP · faltan ' + rank.remaining.toLocaleString('es-EC') + ' XP');
    copy.append(heading, bar, detail);
    host.replaceChildren(emblem, copy);
    return host;
  }
  function rankDisplay(xp, compact = false) {
    return appendRankDisplay(element('div', 'online-rank-display' + (compact ? ' compact' : '')), xp, compact);
  }

  function message(text, error = false) {
    if (status.textContent !== text) status.textContent = text;
    status.dataset.error = String(error);
    status.hidden = !text;
  }
  function element(tag, className = '', text = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }
  function rememberSeat(value) {
    seat = value;
    try {
      if (seat) sessionStorage.setItem(sessionKey, JSON.stringify(seat));
      else sessionStorage.removeItem(sessionKey);
    } catch { /* sin almacenamiento */ }
  }
  function resetPoll() {
    clearTimeout(timeout);
    generation++;
  }
  function nextPoll(ms) {
    clearTimeout(timeout);
    timeout = setTimeout(refresh, ms);
  }
  async function request(path, body, token = seat?.token, resource = 'rooms') {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    let response;
    try {
      response = await fetch(api + '/api/' + resource + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(8500),
      });
    } catch {
      throw new Error('Se perdió la conexión con el servidor.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error ?? 'El servidor no está disponible.'), { status: response.status });
    return data;
  }
  function playerName() {
    nameInput.setCustomValidity(nameInput.value.trim() ? '' : 'Escribe tu nombre de jugador.');
    if (!nameInput.reportValidity()) return '';
    savedName = nameInput.value.trim();
    savedAvatar = avatar.value;
    try {
      localStorage.setItem(nameKey, savedName);
      localStorage.setItem(nameKey + '-avatar', savedAvatar);
    } catch { /* sin almacenamiento */ }
    return savedName;
  }
  function isOpen(listing) {
    return listing.state === 'waiting' && listing.players.some(player => !player.name);
  }
  function lobbyImage(src) {
    const img = element('img');
    img.alt = '';
    img.src = src;
    img.loading = 'lazy';
    return img;
  }
  function renderDirectory(rooms = listings) {
    listings = rooms;
    const visible = filter === 'open' ? rooms.filter(isOpen) : rooms;
    const pageCount = Math.ceil(visible.length / ROOMS_PER_PAGE);
    roomPage = Math.max(0, Math.min(roomPage, pageCount - 1));
    const first = roomPage * ROOMS_PER_PAGE;
    const pageRooms = visible.slice(first, first + ROOMS_PER_PAGE);
    if (!pageRooms.some(listing => listing.code === selected && isOpen(listing))) selected = '';
    joinSelected.disabled = pending || !selected;
    roomPages.hidden = !visible.length;
    roomPrev.disabled = roomPage === 0;
    roomNext.disabled = roomPage >= pageCount - 1;
    const pageLabel = pageCount ? (roomPage + 1) + ' / ' + pageCount : '';
    if (roomPageStatus.textContent !== pageLabel) roomPageStatus.textContent = pageLabel;
    byId('online-room-count').textContent = visible.length ? String(visible.length) : '';
    const signature = JSON.stringify([pageRooms, filter, roomPage]);
    if (signature === directorySignature) {
      for (const tile of roomsNode.querySelectorAll('button[data-code]')) {
        tile.setAttribute('aria-pressed', String(tile.dataset.code === selected));
      }
      return;
    }
    directorySignature = signature;
    const focusedCode = document.activeElement?.dataset.code;
    const cards = pageRooms.map((listing, index) => {
      const count = listing.players.filter(player => player.name).length;
      const open = isOpen(listing);
      const tile = element('button', 'online-room-tile');
      tile.type = 'button';
      tile.disabled = !open;
      tile.dataset.code = listing.code;
      tile.setAttribute('aria-pressed', String(selected === listing.code));

      const header = element('span', 'online-tile-header');
      const number = element('b', 'online-tile-number', String(first + index + 1));
      const name = element('strong', 'online-tile-name', listing.name);
      name.title = listing.name;
      header.append(number, name);

      const body = element('span', 'online-tile-body');
      const state = element('span', 'online-tile-state');
      state.dataset.state = listing.state === 'playing' ? 'playing' : 'waiting';
      state.append(element('strong', '', listing.state === 'playing' ? 'Jugando' : 'En espera'),
        element('small', 'online-tile-capacity', count + '/2'));
      const map = lobbyImage(arenaPoster);
      map.className = 'online-tile-map';
      map.alt = 'Montañas del Duelo';
      map.title = 'Montañas del Duelo';
      const mode = element('span', 'online-tile-mode');
      mode.append(element('span', 'online-tile-mode-label', 'Modo'));
      // Las cuatro modalidades son excluyentes: se muestra solo la elegida por el anfitrión.
      const modeId = Object.hasOwn(roomModeIcons, listing.mode) ? listing.mode : 'classic';
      const modeArt = lobbyImage('assets/sala/ui/icono-modo-' + roomModeIcons[modeId] + '.png');
      modeArt.className = 'online-tile-mode-icon';
      modeArt.alt = modes[modeId].name;
      modeArt.title = modes[modeId].name;
      mode.append(modeArt);
      body.append(state, map, mode);
      tile.append(header, body);
      tile.addEventListener('click', () => {
        selected = listing.code;
        renderDirectory();
      });
      return tile;
    });
    roomsNode.replaceChildren(...(cards.length ? cards : [
      element('p', 'online-empty', filter === 'open' ? 'No hay salas disponibles' : 'Aún no hay salas'),
    ]));
    if (focusedCode) cards.find(tile => tile.dataset.code === focusedCode && !tile.disabled)?.focus();
  }
  function changeRoomPage(delta) {
    roomPage += delta;
    selected = '';
    renderDirectory();
    roomsNode.scrollTop = 0;
  }
  roomPrev.addEventListener('click', () => changeRoomPage(-1));
  roomNext.addEventListener('click', () => changeRoomPage(1));
  function toggleMenu(open) {
    menuItems.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
  }
  function renderFrameOptions() {
    for (const button of frameOptions.children) {
      button.dataset.side = frameSide.value;
      button.querySelector('img').src = frames.art(frameSide.value, button.dataset.frame);
      button.setAttribute('aria-pressed', String(button.dataset.frame === selectedFrame));
    }
  }
  for (const [id, label] of Object.entries(frames.themes)) {
    const button = element('button');
    button.type = 'button';
    button.dataset.frame = id;
    const img = element('img');
    img.alt = '';
    img.width = 120;
    img.height = 40;
    button.append(img, element('span', '', label));
    frameOptions.append(button);
  }
  frameSide.addEventListener('change', renderFrameOptions);
  frameOptions.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    selectedFrame = frames.normalize(button.dataset.frame);
    renderFrameOptions();
  });

  const shopRoot = byId("avatar-shop");
  const avatarShop = window.RealesIdealesAvatarShop({root:shopRoot,frames,heroArt,roster,defaultCharacter,characterName,
    getEquipped:()=>savedFrame, getGold,
    onEquip: id=>{savedFrame=selectedFrame=frames.normalize(id);try{localStorage.setItem(nameKey+"-marco",savedFrame);}catch{/* sin almacenamiento */}}});

  // Solo el selector de modalidad y el formulario de creación flotan sobre Salas.
  // El chat, su borrador, los conectados y el dock conservan sus nodos y eventos.
  function placeSetup(floating) {
    setup.classList.toggle('online-create-popup', floating);
    roomZone.classList.toggle('has-create-popup', floating);
    roomsSection.inert = floating;
    if (floating && setup.parentElement !== roomZone) roomZone.append(setup);
    if (!floating && setup.parentElement !== setupHome) setupHome.insertBefore(setup, roomPanel);
  }
  function showSetup(mode) {
    if (mode === 'ai') {
      openAiRoom();
      return;
    }
    if (!setupMode) lobbyFocus = document.activeElement;
    setupMode = mode;
    setup.dataset.mode = mode;
    toggleMenu(false);
    const floating = (mode === 'mode' || mode === 'create') && !seat && !aiRoom;
    placeSetup(floating);
    directory.hidden = Boolean((mode && !floating) || seat || aiRoom);
    setup.hidden = !mode;
    setup.scrollTop = 0;
    if (!mode) {
      lobbyFocus?.focus({ preventScroll: true });
      lobbyFocus = null;
      return;
    }
    const pickingMode = mode === 'mode';
    const offline = mode === 'local';
    const shopping = mode === 'avatars';
    shopRoot.hidden = !shopping;
    modeChoices.hidden = !pickingMode;
    byId('online-name-label').hidden = nameInput.hidden = pickingMode || offline || shopping;
    createForm.hidden = mode !== 'create';
    offlineForm.hidden = !offline;
    joinForm.hidden = mode !== 'code';
    joinConfirm.hidden = mode !== 'join';
    byId('online-save-name').hidden = mode !== 'profile';
    byId('online-avatar-field').hidden = mode !== 'profile';
    frameField.hidden = mode !== 'profile';
    setupTitle.textContent = {
      mode: 'Crear partida', create: 'Contra otro jugador', code: 'Entrar con código',
      join: 'Entrar a la sala', profile: 'Mi perfil', avatars: 'Tienda de avatares', local: 'En este dispositivo',
    }[mode];
    if (offline) {
      selectOfflineFaction('I', true);
      onPrepare();
    }
    profileRankCard.hidden = mode !== 'profile' && !shopping;
    if (shopping) { avatarShop.open(createFaction); appendRankDisplay(profileRankCard, getProgressProfile().xp); setup.scrollTop = 0; }
    if (mode === 'profile') {
      selectedFrame = savedFrame;
      frameSide.value = createFaction;
      renderFrameOptions();
      appendRankDisplay(profileRankCard, getProgressProfile().xp);
    }
    (pickingMode ? aiChoice : offline || shopping ? setupTitle : nameInput).focus({ preventScroll: true });
    if (offline || mode === 'create') lobby.querySelector('.online-shell').scrollTop = 0;
  }
  async function joinListing() {
    if (!selected) return;
    if (!savedName) {
      showSetup('join');
      return;
    }
    nameInput.value = savedName;
    await enter(selected);
  }
  function renderSocial(data) {
    const signature = JSON.stringify(data);
    if (signature === socialSignature) return;
    socialSignature = signature;
    const followChat = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 32;
    chatLog.replaceChildren(...data.messages.map(entry => {
      const line = element('li');
      line.append(element('strong', '', entry.name + ': '), document.createTextNode(entry.text));
      return line;
    }));
    if (followChat) chatLog.scrollTop = chatLog.scrollHeight;
    if (!data.messages.length) chatLog.append(element('li', 'online-muted', 'Aún no hay mensajes.'));
    playersList.replaceChildren(...data.players.map(player => {
      const row = element('li');
      const avatarArt = player.avatar === 'llama' ? 'llama' : 'otorongo';
      const rank = progression.getProgress(player.xp ?? 0);
      const insignia = element('span', 'online-player-insignia');
      insignia.innerHTML = progression.badgeSvg(rank.level);
      row.append(lobbyImage('assets/lobby/' + avatarArt + '.webp'), insignia,
        element('span', '', player.name), element('small', 'online-player-level', 'Niv. ' + rank.level));
      return row;
    }));
    if (!data.players.length) playersList.append(element('li', 'online-muted', 'Aún no hay jugadores identificados.'));
  }
  function social(messageText) {
    return request('', { session: lobbySession, name: savedName, avatar: savedAvatar,
      xp: getProgressProfile().xp, message: messageText }, null, 'lobby');
  }
  function renderRoom() {
    if (!seat || !room) return;
    const choosing = Boolean(faction && !faction.assignment);
    const meServer = room.players.find(player => player.side === seat.side);
    const rivalServer = room.players.find(player => player.side !== seat.side);
    const mine = currentLoadout();
    const describe = (player, own) => !player?.name ? { empty: true, side: choosing ? null : player?.side ?? null }
      : {
        name: player.name, xp: player.xp ?? 0, host: player.host, ready: player.ready,
        connected: player.connected, side: choosing ? null : player.side,
        frame: own ? savedFrame : frames.normalize(player.frame),
        character: own && !player.ready ? mine.character : player.character,
        power: own && !player.ready ? mine.power : player.power,
      };
    const me = describe(meServer, true);
    const rival = describe(rivalServer, false);
    if (choosing) {
      // Mientras se negocian los bandos se muestra como vista previa el bando que eligió este jugador.
      me.side = ['I', 'R'].includes(faction.choice) ? faction.choice : null;
      if (me.side && !roster[me.side].includes(me.character)) me.character = defaultCharacter(me.side);
    }
    if (!sala.visible) {
      const firstCharacter = me.host && !me.side ? { ...me, side: createFaction, character: mine.character } : me;
      enterPreparedRoom([firstCharacter, rival], renderRoom);
      return;
    }
    const allReady = !choosing && Boolean(meServer?.ready && rivalServer?.ready);
    const hostReady = room.players.some(player => player.host && player.ready);
    const factionPick = choosing ? faction.choice : null;
    const notice = localNotice || (!rivalServer?.name ? 'Esperando rival. Pulsa Invitar.'
      : choosing ? (faction.choice ? 'Tu rival elige bando.' : 'Toca un estandarte para elegir bando.')
        : !rivalServer.connected ? 'Tu rival está reconectando…'
          : hostReady && !meServer.host && !meServer.ready ? 'El anfitrión está listo.' : '');
    sala.render({
      kind: 'online', mode: room.mode ?? 'classic', me, rival, code: room.code,
      canEditMode: Boolean(meServer?.host), canReady: !choosing || Boolean(faction?.choice), allReady,
      canStart: !snapshotCountdown && allReady && Boolean(meServer?.host) && Boolean(rivalServer?.connected), pending,
      factionChoices: ['I', 'R', 'coin'], factionLocked: !choosing || Boolean(faction?.choice), factionPick,
      factionNote: choosing ? (faction.choice ? 'Elegiste ' + (faction.choice === 'coin' ? 'la moneda' : sides[faction.choice])
        + '. Si coinciden o alguien elige la moneda, se sortea.' : 'Elige tu bando. Si coinciden, la moneda decide.')
        : (faction?.assignment === 'coin' ? 'La moneda te asignó ' : 'Tu bando: ') + sides[seat.side] + '.',
      autoStartAt: snapshotAutoStart ? snapshotAutoStart + serverOffset : null,
      messages: (roomMessages ?? []).map(entry => ({ ...entry, own: !entry.system && entry.name === meServer?.name })),
      chat: true, notice,
    });
    syncReadyFlow();
  }
  function accept(snapshot) {
    if (!seat || snapshot.room.code !== seat.code || snapshot.version < version) return;
    if (snapshot.side !== seat.side) rememberSeat({ ...seat, side: snapshot.side });
    choice = snapshot.choice;
    faction = snapshot.faction ?? null;
    room = snapshot.room;
    roomMessages = snapshot.messages ?? [];
    snapshotAutoStart = snapshot.autoStartAt ?? null;
    snapshotCountdown = snapshot.countdown ?? null;
    if (snapshot.serverTime) serverOffset = Date.now() - snapshot.serverTime;
    const changedGame = snapshot.game && snapshot.version > version;
    version = snapshot.version;
    if (changedGame) {
      snapshot.receivedAt = Date.now();
      playOnlineSnapshot(snapshot);
    } else if (room.state === 'waiting') renderRoom();
    if (room.state === 'playing') {
      const missing = room.players.some(player => player.side !== seat.side && !player.connected);
      if (missing !== rivalMissing) onNotice(missing ? 'Tu rival está reconectando…' : 'Tu rival volvió a conectarse.');
      rivalMissing = missing;
    }
  }
  async function refresh() {
    if ((!seat && !lobby.open) || pending || room?.state === 'finished') return;
    const attempt = generation;
    let delay = seat ? 750 : 2500;
    try {
      const hadConnectionProblem = disconnected;
      if (seat) {
        const snapshot = await request('/' + seat.code + '?after=' + version);
        if (attempt !== generation) return;
        accept(snapshot);
        if (hadConnectionProblem && room.state === 'playing') onNotice('Conexión recuperada.');
      } else {
        const [result, updates] = await Promise.all([
          request(''),
          sendingChat ? null : social().catch(() => null),
        ]);
        if (attempt !== generation) return;
        renderDirectory(result.rooms);
        if (updates && !sendingChat) renderSocial(updates);
        if (!setupMode || !status.dataset.error || status.dataset.error === 'false') message('');
      }
      disconnected = false;
    } catch (error) {
      if (attempt !== generation) return;
      if (seat && (error.status === 403 || error.status === 404)) {
        clearSeat();
        if (!lobby.open) onLost();
        open(error.message);
        return;
      }
      if (!disconnected && !lobby.open) onNotice('Reconectando con la partida…');
      disconnected = true;
      delay = 2200;
      if (lobby.open) message(error.message + ' Reintentando…', true);
    } finally {
      if (attempt === generation && (seat || lobby.open) && room?.state !== 'finished') nextPoll(delay);
    }
  }
  function open(note = '') {
    if (!lobby.open) lobby.showModal();
    showSetup('');
    toggleMenu(false);
    directory.hidden = Boolean(seat);
    if (!seat) hideSala();
    if (!note) message('Conectando con el servidor…');
    else message(note, true);
    resetPoll();
    nextPoll(note ? 3500 : 0);
  }
  function clearSeat() {
    rememberSeat(null);
    room = null;
    choice = faction = null;
    preview = null;
    localNotice = '';
    roomMessages = [];
    snapshotAutoStart = snapshotCountdown = null;
    roomEntry = matchEntry = null;
    clearReadyFlow();
    closeTransition();
    version = -1;
    rivalMissing = false;
    resetPoll();
  }
  function setPending(value) {
    pending = value;
    aiChoice.disabled = playerChoice.disabled = value;
    createForm.querySelector('[type="submit"]').disabled = value;
    joinForm.querySelector('button').disabled = value;
    joinConfirm.disabled = value;
    joinSelected.disabled = value || !selected;
    if (seat && room && room.state === 'waiting') renderRoom();
  }
  async function enter(code = '') {
    if (pending || seat) return;
    const name = playerName();
    if (!name) return;
    const loadout = code ? undefined : { character: defaultCharacter(createFaction), power: 'fire' };
    resetPoll();
    setPending(true);
    showTransition('Cargando sala…');
    const attempt = generation;
    try {
      const snapshot = await request(code ? '/' + code + '/join' : '', {
        playerName: name, name: byId('online-room-name').value, factions: true, mode: 'classic', transitions: true,
        xp: getProgressProfile().xp, frame: savedFrame,
      });
      if (attempt !== generation) {
        request('/' + snapshot.room.code + '/leave', {}, snapshot.token).catch(() => {});
        return;
      }
      rememberSeat({ code: snapshot.room.code, token: snapshot.token, side: snapshot.side, loadout });
      const url = new URL(location.href);
      if (url.searchParams.has('sala')) {
        url.searchParams.delete('sala');
        history.replaceState(null, '', url);
      }
      accept(snapshot);
      if (!code && snapshot.faction) {
        const picked = await request('/' + seat.code + '/faction', { faction: createFaction });
        if (attempt === generation) accept(picked);
      }
    } catch (error) {
      if (attempt === generation) message(error.message, true);
    } finally {
      setPending(false);
      if (!seat && attempt === generation) closeTransition();
      if (attempt === generation) nextPoll(seat ? 700 : 3500);
    }
  }
  async function updateRoom(command, data) {
    if (!seat || pending) return;
    resetPoll();
    const attempt = generation;
    setPending(true);
    try {
      const snapshot = await request('/' + seat.code + '/' + command, data);
      if (attempt === generation) accept(snapshot);
    } catch (error) {
      if (attempt === generation) message(error.message, true);
    } finally {
      setPending(false);
      if (attempt === generation) nextPoll(650);
    }
  }
  function openMatchTypes() {
    open();
    showSetup('mode');
  }
  function openOffline(nextMode, returnTo = 'close') {
    if (!lobby.open) open();
    if (nextMode === 'ai') hideSala();
    offlineReturn = returnTo;
    showSetup(nextMode);
  }
  offlineForm.addEventListener('submit', event => {
    event.preventDefault();
    if (setupMode !== 'local') return;
    const loadouts = { [offlineSide]: offlinePicker.read(), [opposite(offlineSide)]: offlineRivalPicker.read() };
    closeLobby();
    onOffline('local', offlineSide, loadouts, 'classic');
  });
  function leave() {
    const old = seat;
    clearSeat();
    if (old) request('/' + old.code + '/leave', {}, old.token).catch(() => {});
  }
  function closeLobby() {
    if (!lobby.open) return;
    resetPoll();
    lobby.close();
  }
  function back() {
    if (seat) {
      leave();
      open();
    } else if (aiRoom) {
      const target = offlineReturn;
      hideSala();
      if (target === 'close') closeLobby();
      else {
        directory.hidden = false;
        showSetup(target || 'mode');
      }
    } else if (setupMode === 'local') {
      if (offlineReturn === 'close') closeLobby();
      else showSetup(offlineReturn);
    } else if (setupMode === 'create') {
      message('');
      showSetup('mode');
      playerChoice.focus();
    } else if (setupMode) {
      message('');
      showSetup('');
    } else if (!menuItems.hidden) {
      toggleMenu(false);
      menu.focus();
    } else {
      closeLobby();
    }
  }
  function resume() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
      if (saved && ROOM_CODE.test(saved.code) && typeof saved.token === 'string') rememberSeat(saved);
    } catch { /* sin almacenamiento */ }
    const invitation = new URL(location.href).searchParams.get('sala')?.toUpperCase();
    if (seat || ROOM_CODE.test(invitation ?? '')) {
      if (invitation) codeInput.value = invitation;
      open();
      if (!seat) showSetup('code');
    }
  }
  async function act(action, displayVersion) {
    if (!seat) return;
    const attempt = generation;
    try {
      const response = await request('/' + seat.code + '/action', { ...action, version: displayVersion });
      if (attempt === generation) accept(response);
    } catch (error) {
      if (attempt === generation) {
        onNotice(error.message);
        nextPoll(0);
      }
    }
  }
  for (const button of lobby.querySelectorAll('[data-online-panel]')) {
    button.addEventListener('click', () => showSetup(button.dataset.onlinePanel));
  }
  for (const button of lobby.querySelectorAll('[data-online-filter]')) {
    button.addEventListener('click', () => {
      filter = button.dataset.onlineFilter;
      roomPage = 0;
      selected = '';
      for (const tab of lobby.querySelectorAll('[data-online-filter]')) {
        tab.setAttribute('aria-pressed', String(tab === button));
      }
      renderDirectory();
    });
  }
  menu.addEventListener('click', () => toggleMenu(menuItems.hidden));
  lobby.addEventListener('click', event => {
    if (!menu.contains(event.target) && !menuItems.contains(event.target)) toggleMenu(false);
  });
  byId('online-settings').addEventListener('click', () => { toggleMenu(false); onSettings(); });
  aiChoice.addEventListener('click', () => openOffline('ai', 'mode'));
  playerChoice.addEventListener('click', () => {
    // Con un nombre guardado se crea la sala directamente; si no, se pide antes el nombre.
    if (savedName) {
      nameInput.value = savedName;
      enter();
    } else showSetup('create');
  });
  byId('online-setup-back').addEventListener('click', back);
  byId('online-save-name').addEventListener('click', () => {
    if (!playerName()) return;
    savedFrame = selectedFrame;
    try { localStorage.setItem(nameKey + '-marco', savedFrame); } catch { /* sin almacenamiento */ }
    showSetup('');
    resetPoll();
    nextPoll(0);
  });
  joinSelected.addEventListener('click', joinListing);
  joinConfirm.addEventListener('click', () => {
    if (selected) enter(selected);
    else message('Esta sala ya no está disponible.', true);
  });
  createForm.addEventListener('submit', event => { event.preventDefault(); enter(); });
  joinForm.addEventListener('submit', event => { event.preventDefault(); enter(codeInput.value.toUpperCase()); });
  chatForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!savedName) {
      showSetup('profile');
      return;
    }
    if (sendingChat || !chatInput.value.trim()) return;
    const chatText = chatInput.value;
    sendingChat = true;
    try {
      renderSocial(await social(chatText));
      if (chatInput.value === chatText) chatInput.value = '';
    } catch (error) {
      message(error.message, true);
    } finally {
      sendingChat = false;
    }
  });
  byId('online-close').addEventListener('click', () => { toggleMenu(false); back(); });
  lobby.addEventListener('cancel', event => { event.preventDefault(); back(); });
  byId('play-local').addEventListener('click', () => openOffline('local', ''));
  return { open, openMatchTypes, openOffline, leave, resume, act };
};
