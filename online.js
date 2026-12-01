'use strict';

const progression = window.RealesIdealesProgression;

window.RealesIdealesOnline = function createOnline({ characterArt, characterName, sides, onMatch, onNotice, onLost, createLoadout, onOffline, onPrepare, onSettings, getProgressProfile }) {
  const byId = id => document.getElementById(id);
  const lobby = byId('online-lobby');
  const directory = byId('online-directory');
  const setup = byId('online-setup');
  const modeChoices = byId('online-mode-choices');
  const aiChoice = byId('online-mode-ai');
  const playerChoice = byId('online-mode-player');
  const arenaPoster = modeChoices.querySelector('img').getAttribute('src');
  const createForm = byId('online-create-form');
  const offlineForm = byId('offline-match-form');
  const roomForm = byId('room-match-form');
  const setupTitle = byId('online-setup-title');
  const joinForm = byId('online-join-form');
  const joinConfirm = byId('online-join-confirm');
  const joinSelected = byId('online-join-selected');
  const menu = byId('online-menu');
  const menuItems = byId('online-menu-items');
  const avatar = byId('online-avatar');
  const chatForm = byId('online-chat-form');
  const chatInput = byId('online-chat-message');
  const chatLog = byId('online-chat-log');
  const playersList = byId('online-players-list');
  const lobbySession = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const roomPanel = byId('online-room');
  const nameInput = byId('online-name');
  const codeInput = byId('online-code');
  const ready = byId('online-ready');
  const status = byId('online-status');
  const roomsNode = byId('online-rooms');
  const offlineRankCard = byId('offline-rank-card');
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
  let setupMode = '';
  let offlineReturn = '';
  let createFaction = 'I';
  let offlineSide = 'I';
  let lobbyFocus = null;
  let socialSignature = '';
  let sendingChat = false;
  let directorySignature = '';
  let seatsSignature = '';
  let disconnected = false;
  let rivalMissing = false;

  let savedName = '';
  let savedAvatar = 'otorongo';
  try {
    savedName = localStorage.getItem(nameKey) ?? '';
    savedAvatar = localStorage.getItem(nameKey + '-avatar') === 'llama' ? 'llama' : 'otorongo';
  } catch { /* sin almacenamiento */ }
  nameInput.value = savedName;
  avatar.value = savedAvatar;

  const createPicker = createLoadout(byId('create-loadout'), { onFaction: faction => {
    createFaction = faction;
    createPicker.render({ side: faction === 'R' ? 'R' : 'I', faction });
  } });
  const offlinePicker = createLoadout(byId('offline-loadout'), {
    onFaction: selectOfflineFaction,
    onChange: renderOfflineMatchup,
  });
  const offlineRivalPicker = createLoadout(byId('offline-rival-loadout'));
  const offlineAiPicker = createLoadout(byId('offline-ai-loadout'));
  const roomPicker = createLoadout(byId('room-loadout'), {
    onFaction: faction => updateRoom('faction', { faction }),
    onChange: loadout => { if (seat) rememberSeat({ ...seat, loadout }); },
  });
  const offlineNote = byId('offline-faction-note');
  const offlinePowerRule = byId('offline-power-rule');
  const offlinePowerNote = byId('offline-power-rule-note');
  const offlinePowerOptions = byId('offline-loadout').querySelector('.loadout-powers');
  const offlineCoinButton = byId('offline-loadout').querySelector('[data-faction="coin"]');
  function opposite(side) { return side === 'I' ? 'R' : 'I'; }
  function renderOfflineMatchup() {
    if (setupMode !== 'ai') return;
    const aiSide = opposite(offlineSide);
    const player = offlinePicker.read();
    const rival = offlineAiPicker.read();
    const humanAvatar = byId('offline-human-avatar');
    const aiAvatar = byId('offline-ai-avatar');
    humanAvatar.src = characterArt(offlineSide, player.character);
    humanAvatar.alt = (characterName?.(offlineSide, player.character) ?? player.character) + ', ' + sides[offlineSide];
    byId('offline-human-seat').dataset.side = offlineSide;
    byId('offline-human-summary').textContent =
      sides[offlineSide] + ' · ' + (characterName?.(offlineSide, player.character) ?? player.character);
    aiAvatar.src = characterArt(aiSide, rival.character);
    aiAvatar.alt = (characterName?.(aiSide, rival.character) ?? rival.character) + ', ' + sides[aiSide];
    byId('offline-ai-seat').dataset.side = aiSide;
    byId('offline-ai-seat').dataset.ready = 'true';
    byId('offline-ai-summary').textContent =
      sides[aiSide] + ' · ' + (characterName?.(aiSide, rival.character) ?? rival.character);
    byId('offline-ai-power').textContent =
      'Poder: ' + (offlinePowerRule.value === 'fire' ? 'Fuego Victorioso' : 'Aleatorio');
  }
  function syncOfflinePowerRule() {
    const rule = offlinePowerRule.value;
    offlinePowerOptions.hidden = setupMode === 'ai' && rule !== 'free';
    offlinePowerNote.textContent = rule === 'random'
      ? 'Ambos bandos recibirán un poder aleatorio al comenzar.'
      : rule === 'fire'
        ? 'Ambos bandos usarán Fuego Victorioso durante esta partida.'
        : 'Elige tu poder; la IA recibirá uno al azar.';
    renderOfflineMatchup();
  }
  function selectOfflineFaction(faction, reset = false) {
    offlineSide = faction === 'coin' ? (Math.random() < .5 ? 'R' : 'I') : faction;
    offlineNote.hidden = faction !== 'coin';
    offlineNote.textContent = faction === 'coin' ? 'La moneda te asignó ' + sides[offlineSide] + '.' : '';
    offlinePicker.render({ side: offlineSide, faction, value: reset ? {} : undefined });
    if (setupMode === 'local') offlineRivalPicker.render({ side: opposite(offlineSide), value: reset ? {} : undefined });
    if (setupMode === 'ai') {
      const aiSide = opposite(offlineSide);
      offlineAiPicker.render({
        side: aiSide, faction: aiSide, disabled: true,
        value: { character: aiSide === 'R' ? 'tigrillo' : 'mono', power: 'random' },
      });
      renderOfflineMatchup();
    }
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
    if (!rooms.some(listing => listing.code === selected && isOpen(listing))) selected = '';
    const visible = filter === 'open' ? rooms.filter(isOpen) : rooms;
    const signature = JSON.stringify([visible, filter]);
    joinSelected.disabled = pending || !selected;
    if (signature === directorySignature) {
      for (const tile of roomsNode.querySelectorAll('button[data-code]')) {
        tile.setAttribute('aria-pressed', String(tile.dataset.code === selected));
      }
      return;
    }
    directorySignature = signature;
    const focusedCode = document.activeElement?.dataset.code;
    byId('online-room-count').textContent = visible.length ? String(visible.length) : '';
    const cards = visible.map(listing => {
      const count = listing.players.filter(player => player.name).length;
      const open = isOpen(listing);
      const tile = element('button', 'online-room-tile');
      tile.type = 'button';
      tile.disabled = !open;
      tile.dataset.code = listing.code;
      tile.setAttribute('aria-pressed', String(selected === listing.code));
      const info = element('span', 'online-tile-info');
      tile.append(lobbyImage(arenaPoster));
      info.append(element('strong', '', listing.name));
      const state = element('span', 'online-tile-state', listing.state === 'playing' ? 'En partida'
        : open ? 'En espera' : 'Preparando reto');
      state.dataset.open = String(open);
      state.append(element('b', '', count + '/2'));
      info.append(state);
      tile.append(info);
      tile.addEventListener('click', () => {
        selected = listing.code;
        renderDirectory();
      });
      return tile;
    });
    roomsNode.replaceChildren(...(cards.length ? cards : [
      element('p', 'online-empty', filter === 'open' ? 'No hay salas disponibles' : 'Aún no hay salas'),
    ]));
    if (focusedCode) cards.find(tile => tile.dataset.code === focusedCode)?.focus();
  }
  function toggleMenu(open) {
    menuItems.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
  }
  function showSetup(mode) {
    if (!setupMode) lobbyFocus = document.activeElement;
    setupMode = mode;
    setup.dataset.mode = mode;
    toggleMenu(false);
    directory.hidden = Boolean(mode || seat);
    setup.hidden = !mode;
    if (!mode) {
      lobbyFocus?.focus({ preventScroll: true });
      lobbyFocus = null;
      return;
    }
    const pickingMode = mode === 'mode';
    const offline = mode === 'ai' || mode === 'local';
    modeChoices.hidden = !pickingMode;
    byId('online-name-label').hidden = nameInput.hidden = pickingMode || offline;
    createForm.hidden = mode !== 'create';
    offlineForm.hidden = !offline;
    byId('offline-ai-matchup').hidden = mode !== 'ai';
    byId('offline-ai-rules').hidden = mode !== 'ai';
    offlineCoinButton.hidden = mode === 'ai';
    joinForm.hidden = mode !== 'code';
    joinConfirm.hidden = mode !== 'join';
    byId('online-save-name').hidden = mode !== 'profile';
    byId('online-avatar-field').hidden = mode !== 'profile';
    setupTitle.textContent = {
      mode: 'Crear partida', create: 'Contra otro jugador', code: 'Entrar con código',
      join: 'Entrar a la sala', profile: 'Mi perfil', ai: 'Contra la IA', local: 'En este dispositivo',
    }[mode];
    if (mode === 'create') {
      createPicker.render({ side: createFaction === 'R' ? 'R' : 'I', faction: createFaction });
      onPrepare();
    }
    if (offline) {
      byId('offline-first-player').hidden = byId('offline-second-player').hidden = mode !== 'local';
      offlineRankCard.hidden = mode !== 'ai';
      if (mode === 'ai') appendRankDisplay(offlineRankCard, getProgressProfile().xp);
      offlineForm.querySelector('[type="submit"]').textContent = mode === 'ai' ? '¡Estoy listo!' : 'Empezar';
      selectOfflineFaction('I', true);
      syncOfflinePowerRule();
      onPrepare();
    }
    profileRankCard.hidden = mode !== 'profile';
    if (mode === 'profile') appendRankDisplay(profileRankCard, getProgressProfile().xp);
    (pickingMode ? aiChoice : offline ? setupTitle : nameInput).focus({ preventScroll: true });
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
  function renderRoomPicker(entering = false) {
    if (!seat || !room || room.state !== 'waiting') return;
    const me = room.players.find(player => player.side === seat.side);
    const choosing = Boolean(faction && !faction.assignment);
    const side = choosing && ['I', 'R'].includes(faction.choice) ? faction.choice : seat.side;
    roomPicker.render({
      side,
      faction: choosing ? faction.choice : side,
      lockFaction: !choosing || Boolean(faction.choice),
      disabled: pending || me.ready,
      value: me.ready ? choice : entering ? (seat.loadout ?? choice) : undefined,
    });
    ready.disabled = pending || choosing;
    ready.textContent = me.ready ? 'Cambiar selección'
      : choosing ? (faction.choice ? 'Esperando bandos' : 'Elige tu bando') : 'Estoy listo';
  }
  function renderRoom() {
    const entering = roomPanel.hidden;
    directory.hidden = true;
    setup.hidden = true;
    setupMode = '';
    roomPanel.hidden = false;
    byId('online-room-title').textContent = room.name;
    byId('online-room-code').textContent = room.code;
    if (entering) {
      byId('online-room-title').focus({ preventScroll: true });
      lobby.querySelector('.online-shell').scrollTop = 0;
    }
    const hasRival = room.players.some(player => player.side !== seat.side && player.name);
    const choosingFaction = Boolean(faction && !faction.assignment);
    renderRoomPicker(entering);
    if (entering) onPrepare();
    const signature = JSON.stringify([room.players, choosingFaction, seat.side]);
    if (signature !== seatsSignature) {
      seatsSignature = signature;
      byId('online-seats').replaceChildren(...room.players.map(player => {
        const tile = element('article', 'online-seat');
        if (!choosingFaction) tile.dataset.side = player.side;
        tile.dataset.ready = String(Boolean(player.ready && player.connected));
        tile.append(element('h4', '', choosingFaction ? 'Bando por definir' : sides[player.side]));
        if (player.name) {
          const ownSeat = player.side === seat.side;
          const image = element('img');
          image.alt = '';
          if (!choosingFaction) {
            image.src = characterArt(player.side, player.character);
            tile.append(image);
          }
          tile.append(element('strong', '', player.name + (ownSeat ? ' (tú)' : '')),
            rankDisplay(player.xp ?? 0),
            element('p', '', !player.connected ? 'Reconectando…' : player.ready ? 'Listo'
              : choosingFaction ? 'Eligiendo bando' : 'Eligiendo equipo'));
        } else tile.append(element('p', '', 'Lugar libre'));
        return tile;
      }));
    }
    message(!hasRival ? 'Esperando a otro jugador. Comparte el enlace para invitarlo.'
      : choosingFaction ? (faction.choice ? 'Esperando la elección de tu rival.' : 'Si coinciden o alguien elige la moneda, se sortean los bandos.')
        : (faction?.assignment === 'coin' ? 'La moneda te asignó ' : 'Tu bando es ') + sides[seat.side] + '.');
  }
  function accept(snapshot) {
    if (!seat || snapshot.room.code !== seat.code || snapshot.version < version) return;
    if (snapshot.side !== seat.side) rememberSeat({ ...seat, side: snapshot.side });
    choice = snapshot.choice;
    faction = snapshot.faction ?? null;
    room = snapshot.room;
    if (snapshot.game && snapshot.version > version) {
      version = snapshot.version;
      if (lobby.open) lobby.close();
      onMatch(snapshot);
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
    if (!room) roomPanel.hidden = true;
    if (!note) message('Conectando con el servidor…');
    else message(note, true);
    resetPoll();
    nextPoll(note ? 3500 : 0);
  }
  function clearSeat() {
    rememberSeat(null);
    room = null;
    choice = faction = null;
    version = -1;
    seatsSignature = '';
    rivalMissing = false;
    resetPoll();
  }
  function setPending(value) {
    pending = value;
    aiChoice.disabled = playerChoice.disabled = value;
    createForm.querySelector('[type="submit"]').disabled = value;
    createPicker.render({ side: createFaction === 'R' ? 'R' : 'I', faction: createFaction, disabled: value });
    joinForm.querySelector('button').disabled = value;
    joinConfirm.disabled = value;
    joinSelected.disabled = value || !selected;
    renderRoomPicker();
  }
  async function enter(code = '') {
    if (pending || seat) return;
    const name = playerName();
    if (!name) return;
    const loadout = code ? undefined : createPicker.read();
    resetPoll();
    setPending(true);
    const attempt = generation;
    try {
      const snapshot = await request(code ? '/' + code + '/join' : '', {
        playerName: name, name: byId('online-room-name').value, factions: true,
        xp: getProgressProfile().xp,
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
  function changeReady(event) {
    event.preventDefault();
    if (!seat || !room || pending || faction && !faction.assignment) return;
    const me = room.players.find(player => player.side === seat.side);
    updateRoom('ready', { ...roomPicker.read(), ready: !me.ready });
  }
  function openMatchTypes() {
    open();
    showSetup('mode');
  }
  function openOffline(nextMode, returnTo = 'close') {
    if (!lobby.open) open();
    offlineReturn = returnTo;
    showSetup(nextMode);
  }
  offlinePowerRule.addEventListener('change', syncOfflinePowerRule);
  offlineForm.addEventListener('submit', event => {
    event.preventDefault();
    const nextMode = setupMode;
    if (nextMode !== 'ai' && nextMode !== 'local') return;
    const loadouts = { [offlineSide]: offlinePicker.read() };
    if (nextMode === 'local') {
      loadouts[opposite(offlineSide)] = offlineRivalPicker.read();
    } else {
      const aiSide = opposite(offlineSide);
      const aiLoadout = offlineAiPicker.read();
      const rule = offlinePowerRule.value;
      loadouts[aiSide] = { character: aiLoadout.character, power: 'random' };
      if (rule === 'random') loadouts[offlineSide].power = 'random';
      if (rule === 'fire') {
        loadouts[offlineSide].power = 'fire';
        loadouts[aiSide].power = 'fire';
      }
    }
    closeLobby();
    onOffline(nextMode, offlineSide, loadouts);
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
    } else if (setupMode === 'ai' || setupMode === 'local') {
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
      if (saved && /^[A-Z2-9]{5}$/.test(saved.code) && typeof saved.token === 'string') rememberSeat(saved);
    } catch { /* sin almacenamiento */ }
    const invitation = new URL(location.href).searchParams.get('sala')?.toUpperCase();
    if (seat || /^[A-Z2-9]{5}$/.test(invitation ?? '')) {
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
  playerChoice.addEventListener('click', () => showSetup('create'));
  byId('online-setup-back').addEventListener('click', back);
  byId('online-save-name').addEventListener('click', () => {
    if (!playerName()) return;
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
  roomForm.addEventListener('submit', changeReady);
  byId('online-close').addEventListener('click', () => { toggleMenu(false); back(); });
  byId('online-leave').addEventListener('click', back);
  lobby.addEventListener('cancel', event => { event.preventDefault(); back(); });
  byId('play-local').addEventListener('click', () => openOffline('local', ''));
  byId('online-invite').addEventListener('click', async () => {
    if (!seat) return;
    const url = new URL(location.href);
    url.searchParams.set('sala', seat.code);
    try {
      await navigator.clipboard.writeText(url.href);
      message('Invitación copiada. Envíala a tu rival.');
    } catch {
      message('Comparte el código ' + seat.code + ' para que tu rival se una.');
    }
  });
  return { open, openMatchTypes, openOffline, leave, resume, act };
};
