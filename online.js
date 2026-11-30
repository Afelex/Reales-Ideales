'use strict';

window.RealesIdealesOnline = function createOnline({ characterArt, sides, onMatch, onNotice, onLost, onLocal }) {
  const byId = id => document.getElementById(id);
  const lobby = byId('online-lobby');
  const directory = byId('online-directory');
  const roomPanel = byId('online-room');
  const nameInput = byId('online-name');
  const codeInput = byId('online-code');
  const character = byId('online-character');
  const power = byId('online-power');
  const ready = byId('online-ready');
  const status = byId('online-status');
  const roomsNode = byId('online-rooms');
  const api = /^https?:$/.test(location.protocol) && ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://' + location.hostname + ':8080'
    : document.querySelector('meta[name="multiplayer-api"]').content;
  const sessionKey = 'reales-ideales-sala';
  const nameKey = 'reales-ideales-jugador';
  let seat = null;
  let room = null;
  let version = -1;
  let timeout = null;
  let generation = 0;
  let pending = false;
  let directorySignature = '';
  let seatsSignature = '';
  let disconnected = false;
  let rivalMissing = false;

  try { nameInput.value = localStorage.getItem(nameKey) ?? ''; } catch { /* sin almacenamiento */ }

  function message(text, error = false) {
    if (status.textContent !== text) status.textContent = text;
    status.dataset.error = String(error);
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
  async function request(path, body, token = seat?.token) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    let response;
    try {
      response = await fetch(api + '/api/rooms' + path, {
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
    const name = nameInput.value.trim();
    try { localStorage.setItem(nameKey, name); } catch { /* sin almacenamiento */ }
    return name;
  }
  function renderDirectory(rooms) {
    const signature = JSON.stringify(rooms);
    if (signature === directorySignature) return;
    directorySignature = signature;
    byId('online-room-count').textContent = rooms.length === 1 ? '1 sala' : rooms.length + ' salas';
    const cards = rooms.map(listing => {
      const count = listing.players.filter(player => player.name).length;
      const open = listing.state === 'waiting' && count < 2;
      const tile = element('article', 'online-room-tile');
      tile.dataset.open = String(open);
      const info = element('div', 'online-tile-info');
      const description = element('p', '', listing.state === 'playing' ? 'En partida'
        : open ? 'Buscando rival' : 'Preparando duelo');
      description.append(' · ', element('span', '', count + '/2'));
      info.append(description);
      if (open) {
        const join = element('button', 'secondary', 'Unirse');
        join.type = 'button';
        join.setAttribute('aria-label', 'Unirse a ' + listing.name);
        join.addEventListener('click', () => enter(listing.code));
        info.append(join);
      }
      tile.append(element('h4', '', listing.name), info);
      return tile;
    });
    roomsNode.replaceChildren(...cards.length ? cards
      : [element('p', 'online-empty', 'Aún no hay salas abiertas. Crea una para invitar a tu rival.')]);
  }
  function renderRoom() {
    directory.hidden = true;
    roomPanel.hidden = false;
    byId('online-room-title').textContent = room.name;
    byId('online-room-code').textContent = room.code;
    byId('online-close').textContent = '‹ Salas';
    const me = room.players.find(player => player.side === seat.side);
    const hasRival = room.players.some(player => player.side !== seat.side && player.name);
    character.disabled = power.disabled = me.ready;
    ready.textContent = me.ready ? 'Cambiar selección' : 'Estoy listo';
    const signature = JSON.stringify([room.players, character.value]);
    if (signature !== seatsSignature) {
      seatsSignature = signature;
      byId('online-seats').replaceChildren(...room.players.map(player => {
        const tile = element('article', 'online-seat');
        tile.dataset.side = player.side;
        tile.append(element('h4', '', sides[player.side]));
        if (player.name) {
          const ownSeat = player.side === seat.side;
          const image = element('img');
          image.alt = '';
          image.src = characterArt(player.side, ownSeat && !player.ready ? character.value : player.character);
          tile.append(image, element('strong', '', player.name + (ownSeat ? ' (tú)' : '')),
            element('p', '', !player.connected ? 'Reconectando…' : player.ready ? 'Listo' : 'Eligiendo equipo'));
        } else tile.append(element('p', '', 'Lugar libre'));
        return tile;
      }));
    }
    message(!hasRival ? 'Esperando a otro jugador. Comparte el enlace para invitarlo.'
      : 'El duelo comienza cuando ambos estén listos.');
  }
  function accept(snapshot) {
    if (!seat || snapshot.room.code !== seat.code || snapshot.version < version) return;
    if (!room) {
      character.value = snapshot.choice.character;
      power.value = snapshot.choice.power;
    }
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
        const result = await request('');
        if (attempt !== generation) return;
        renderDirectory(result.rooms);
        message('');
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
    byId('online-close').textContent = '‹ Volver';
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
    version = -1;
    seatsSignature = '';
    rivalMissing = false;
    resetPoll();
  }
  function setPending(value) {
    pending = value;
    byId('online-create-form').querySelector('button').disabled = value;
    byId('online-join-form').querySelector('button').disabled = value;
    ready.disabled = value;
    character.disabled = power.disabled = value || Boolean(room?.players.find(player => player.side === seat?.side)?.ready);
  }
  async function enter(code = '') {
    if (pending || seat) return;
    const name = playerName();
    if (!name) return;
    resetPoll();
    setPending(true);
    const attempt = generation;
    try {
      const snapshot = await request(code ? '/' + code + '/join' : '', {
        playerName: name, name: byId('online-room-name').value,
      });
      if (attempt !== generation) {
        request('/' + snapshot.room.code + '/leave', {}, snapshot.token).catch(() => {});
        return;
      }
      rememberSeat({ code: snapshot.room.code, token: snapshot.token, side: snapshot.side });
      const url = new URL(location.href);
      if (url.searchParams.has('sala')) {
        url.searchParams.delete('sala');
        history.replaceState(null, '', url);
      }
      accept(snapshot);
    } catch (error) {
      if (attempt === generation) message(error.message, true);
    } finally {
      setPending(false);
      if (attempt === generation) nextPoll(seat ? 700 : 3500);
    }
  }
  async function changeReady(event) {
    event.preventDefault();
    if (!seat || !room || pending) return;
    const me = room.players.find(player => player.side === seat.side);
    const attempt = generation;
    setPending(true);
    try {
      const snapshot = await request('/' + seat.code + '/ready', {
        ready: !me.ready, power: power.value, character: character.value,
      });
      if (attempt === generation) accept(snapshot);
    } catch (error) {
      if (attempt === generation) message(error.message, true);
    } finally {
      setPending(false);
      if (attempt === generation) nextPoll(650);
    }
  }
  function leave() {
    const old = seat;
    clearSeat();
    if (old) request('/' + old.code + '/leave', {}, old.token).catch(() => {});
  }
  function back() {
    if (seat) {
      leave();
      open();
    } else {
      resetPoll();
      lobby.close();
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
      if (!seat) nameInput.focus();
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
  byId('online-create-form').addEventListener('submit', event => { event.preventDefault(); enter(); });
  byId('online-join-form').addEventListener('submit', event => { event.preventDefault(); enter(codeInput.value.toUpperCase()); });
  byId('online-loadout').addEventListener('submit', changeReady);
  character.addEventListener('change', renderRoom);
  byId('online-close').addEventListener('click', back);
  byId('online-leave').addEventListener('click', back);
  lobby.addEventListener('cancel', event => { event.preventDefault(); back(); });
  byId('play-local').addEventListener('click', () => { back(); onLocal(); });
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
  return { open, leave, resume, act };
};
