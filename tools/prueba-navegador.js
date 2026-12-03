'use strict';

// Prueba real de navegador para la sala de espera, los modos, la experiencia y el multijugador.
// Requiere Playwright con Chromium (no forma parte de `npm test`):
//   node tools/prueba-navegador.js [carpeta-de-capturas]
// Levanta en este proceso un servidor estático (puerto 8000) y el servidor de salas (puerto 8080)
// con un reloj que la prueba puede adelantar, para comprobar los 120 s de inactividad y las desconexiones.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createMultiplayerServer } = require('../server/multiplayer');

const root = path.join(__dirname, '..');
const shots = path.resolve(process.argv[2] ?? path.join(root, 'docs', 'capturas'));
const base = 'http://localhost:8000/index.html';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png',
  '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
let skew = 0;
// Las pruebas de permisos provocan a propósito respuestas 403/409; no son errores de la app.
let expectedHttpErrors = 0;
const results = [];
const consoleErrors = [];

function staticServer() {
  return http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const file = path.join(root, decodeURIComponent(url.pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  });
}

async function step(name, action) {
  const started = Date.now();
  try {
    await action();
    results.push(['ok', name, Date.now() - started]);
    console.log('ok   ', name);
  } catch (error) {
    results.push(['FALLO', name, Date.now() - started, error.message]);
    console.log('FALLO', name, '-', error.message.split('\n').slice(0, 4).join(' | '));
  }
}

async function newPage(browser, { name, width = 390, height = 844, progress } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(([playerName, xp]) => {
    if (playerName) localStorage.setItem('reales-ideales-jugador', playerName);
    if (xp != null && !localStorage.getItem('reales-ideales-progresion-v1')) {
      localStorage.setItem('reales-ideales-progresion-v1', JSON.stringify({ xp, processedMatches: [] }));
    }
  }, [name ?? null, progress ?? null]);
  const page = await context.newPage();
  page.on('pageerror', error => consoleErrors.push((name ?? 'ia') + ': ' + error.message));
  page.on('console', message => {
    if (expectedHttpErrors && /status of (403|409)/.test(message.text())) {
      expectedHttpErrors--;
      return;
    }
    if (message.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(message.text())) {
      consoleErrors.push((name ?? 'ia') + ': ' + message.text());
    }
  });
  await page.goto(base);
  return page;
}

async function openCombat(page) {
  if (await page.isHidden('#play-options')) await page.click('#play-menu');
  await page.waitForSelector('#play-options:not([hidden])');
  await page.click('#play-online');
  await page.waitForSelector('#online-lobby[open]');
}

async function openAiRoom(page) {
  await openCombat(page);
  await page.click('[data-online-panel="mode"]');
  await page.waitForSelector('#online-mode-ai:visible');
  await page.click('#online-mode-ai');
  await page.waitForSelector('#war-room:not([hidden])');
}

async function startAi(page, mode) {
  await page.click(`label[data-mode="${mode}"]`);
  await page.click('#wr-go');
  await page.waitForFunction(() => document.body.classList.contains('playing') && !document.getElementById('match-intro').dataset.cue);
}

const appState = page => page.evaluate(() => ({
  mode: game?.mode, phase: game?.phase, turn: game?.turn, reason: game?.reason, winner: game?.winner,
  humanSide, onlineSide, clockHidden: document.getElementById('match-clock').hidden,
  clock: document.getElementById('match-clock-value').textContent,
  decisionTimer: !document.getElementById('turn-timer').classList.contains('no-decision'),
  started, ended,
}));
const xpOf = page => page.evaluate(() => JSON.parse(localStorage.getItem('reales-ideales-progresion-v1') ?? '{}').xp ?? 0);

async function advanceServer(seconds, pages) {
  for (let left = seconds; left > 0; left -= 5) {
    skew += Math.min(5, left) * 1000;
    await Promise.all(pages.map(page => page.waitForTimeout(350)));
  }
}

async function main() {
  fs.mkdirSync(shots, { recursive: true });
  const files = staticServer().listen(8000);
  const rooms = createMultiplayerServer({ now: () => Date.now() + skew }).listen(8080);
  const browser = await chromium.launch();
  try {
    // === Contra la IA ===
    const page = await newPage(browser, { name: 'Alfredo', progress: 0 });
    await step('Portada, ¡Jugar!, menú principal, Combate y Crear partida contra la IA', async () => {
      assert.equal(await page.isVisible('#inicio'), true);
      await openAiRoom(page);
      assert.equal(await page.isVisible('#online-mode-ai'), false, 'la sala no repite Contra la IA');
      assert.equal(await page.isVisible('.online-header'), false, 'la sala no muestra el logo');
    });
    await step('Los estandartes eligen Realistas e Idealistas y actualizan el bando de la IA', async () => {
      await page.getByRole('button', { name: 'Elegir Realistas', exact: true }).click();
      assert.equal(await page.getAttribute('#wr-me', 'data-side'), 'R');
      await page.getByRole('button', { name: 'Elegir Idealistas', exact: true }).click();
      assert.equal(await page.getAttribute('#wr-rival', 'data-side'), 'R');
      await page.getByRole('button', { name: 'Elegir Realistas', exact: true }).click();
      assert.equal(await page.getAttribute('#wr-me', 'data-side'), 'R');
      assert.equal(await page.getAttribute('#wr-rival', 'data-side'), 'I');
      assert.match(await page.textContent('#wr-rival .wr-hero-caption'), /Nube · Idealistas/);
      await page.screenshot({ path: path.join(shots, 'e2e-ia-realistas.png') });
    });
    await step('Cambiar de personaje con la ventana emergente', async () => {
      await page.click('#wr-me .wr-hero');
      assert.equal(await page.isVisible('#wr-pop-change'), true);
      await page.click('#wr-pop-change');
      await page.click('#wr-character-grid .wr-pick >> nth=1');
      assert.match(await page.textContent('#wr-me .wr-hero-caption'), /Chispa|Tizón/);
      await page.click('#wr-change');
      await page.click('#wr-character-grid .wr-pick >> nth=4');
      assert.match(await page.textContent('#wr-me .wr-hero-caption'), /Copo · Realistas/);
      assert.match(await page.getAttribute('#wr-me .wr-hero-art', 'src'), /assets\/sala\/personajes\/realista-cuy/);
    });
    await step('Seleccionar un Especial', async () => {
      await page.click('#wr-special');
      await page.click('#wr-special-grid [data-power="electric"]');
      assert.match(await page.getAttribute('#wr-me .wr-hero-power img', 'src'), /electric/);
    });
    await step('Las cuatro modalidades se seleccionan de una en una; No Especiales bloquea Especial', async () => {
      for (const mode of ['no-specials', 'no-time', 'sudden-death', 'classic']) {
        await page.click(`label[data-mode="${mode}"]`);
        const checked = await page.$$eval('input[name="wr-mode"]:checked', inputs => inputs.map(input => input.value));
        assert.deepEqual(checked, [mode]);
        assert.equal(await page.isDisabled('#wr-special'), mode === 'no-specials');
      }
    });
    await step('La sala contra la IA muestra el nombre y arranca con un solo botón', async () => {
      assert.equal((await page.textContent('#wr-me .wr-name-text')).trim(), 'Alfredo');
      assert.equal((await page.textContent('#wr-rival .wr-name-text')).trim(), 'IA');
      assert.equal(await page.isVisible('#online-ready'), false);
      assert.equal(await page.isVisible('#wr-go'), true);
      assert.equal((await page.textContent('#wr-go')).trim(), 'Empezar');
      assert.equal(await page.isVisible('.wr-start-hint'), true);
      assert.equal(await page.locator('.wr-map-flag').count(), 0);
      await page.screenshot({ path: path.join(shots, 'e2e-ia-sala-duelo.png') });
    });
    await step('Clásico: el combate empieza con el personaje, el poder y 10 minutos', async () => {
      await page.click('#wr-go', { force: true });
      await page.waitForFunction(() => document.body.classList.contains('playing'));
      const state = await appState(page);
      assert.equal(state.mode, 'classic');
      assert.equal(state.humanSide, 'R');
      assert.equal(state.clock, '10:00');
      assert.equal(await page.evaluate(() => game.characters.R), 'cuy');
      assert.equal(await page.evaluate(() => game.players.R.power), 'electric');
    });

    const [noSpecials, noTime, sudden] = await Promise.all([1, 2, 3].map(() => newPage(browser, { progress: 240 })));
    await step('No Especiales impide realmente los poderes (también a la IA)', async () => {
      await openAiRoom(noSpecials);
      await startAi(noSpecials, 'no-specials');
      const check = await noSpecials.evaluate(() => {
        game.players.I.charge = 3;
        render();
        return {
          options: game.pieces.filter(p => p.side === 'I' && p.cell).some(p => rules.specialOptions(game, p.id).length),
          button: document.getElementById('special-fire').dataset.banned,
          ai: game.pieces.filter(p => p.side === 'R' && p.cell).some(p => rules.specialOptions({ ...game, turn: 'R' }, p.id).length),
        };
      });
      assert.deepEqual(check, { options: false, button: 'true', ai: false });
      await noSpecials.screenshot({ path: path.join(shots, 'e2e-no-especiales.png') });
    });
    await step('No Tiempo y Muerte súbita (60 s de juego) en paralelo, con la experiencia ganada', async () => {
      await openAiRoom(noTime);
      await startAi(noTime, 'no-time');
      await openAiRoom(sudden);
      await startAi(sudden, 'sudden-death');
      const first = await appState(sudden);
      assert.equal(first.clock, '1:00');
      assert.equal(first.clockHidden, false);
      const before = await xpOf(sudden);
      await sudden.waitForFunction(() => !document.getElementById('end-screen').hidden, null, { timeout: 120_000 });
      const finished = await appState(sudden);
      assert.equal(finished.reason, 'límite de tiempo');
      const seconds = (finished.ended - finished.started) / 1000;
      assert.ok(seconds >= 59 && seconds <= 62, 'duró ' + seconds + ' s');
      const after = await xpOf(sudden);
      const expected = !finished.winner ? 25 : finished.winner === finished.humanSide ? 30 : 20;
      assert.equal(after - before, expected);
      await sudden.waitForTimeout(2200);
      await sudden.screenshot({ path: path.join(shots, 'e2e-final-muerte-subita.png') });
      // No Tiempo: tras más de 40 s sin decidir, sigue siendo el mismo turno y no hay reloj general.
      const calm = await appState(noTime);
      assert.equal(calm.mode, 'no-time');
      assert.equal(calm.clockHidden, true);
      assert.equal(calm.decisionTimer, false);
      assert.equal(calm.turn, 'I');
      assert.equal(calm.phase, 'turn');
    });
    await step('La experiencia persiste al recargar y no se duplica', async () => {
      const xp = await xpOf(sudden);
      await sudden.evaluate(() => maybeShowEnd());
      assert.equal(await xpOf(sudden), xp);
      await sudden.reload();
      assert.equal(await xpOf(sudden), xp);
      await openAiRoom(sudden);
      const label = await sudden.textContent('#wr-me .wr-xpbar small');
      assert.ok(label.startsWith(String(xp)), label);
    });
    await step('Regresar al lobby y empezar una nueva partida desde las estadísticas', async () => {
      await noTime.evaluate(() => { rules.forfeit(game, 'R'); render(); });
      await noTime.waitForSelector('#end-screen:not([hidden])');
      await noTime.click('#end-ok');
      await noTime.click('#stats-lobby');
      await noTime.waitForSelector('#online-directory:not([hidden])');
      await noTime.click('#online-close');
      await noTime.evaluate(() => { document.getElementById('online-lobby').close(); });
      await openAiRoom(noTime);
      await startAi(noTime, 'classic');
      assert.equal((await appState(noTime)).phase, 'turn');
    });

    // === Contra otro jugador ===
    const host = await newPage(browser, { name: 'Snoopy', progress: 445 });
    const guest = await newPage(browser, { name: 'Morthalx', progress: 1820 });
    let code = '';
    const token = p => p.evaluate(() => JSON.parse(sessionStorage.getItem('reales-ideales-sala')).token);
    const post = (p, command, body) => p.evaluate(async ([c, cmd, b]) => {
      const response = await fetch('http://localhost:8080/api/rooms/' + c + '/' + cmd, { method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + JSON.parse(sessionStorage.getItem('reales-ideales-sala')).token },
        body: JSON.stringify(b) });
      return response.status;
    }, [code, command, body]);
    await step('Crear una sala e ingresar desde otro cliente con el código de cuatro caracteres', async () => {
      await openCombat(host);
      await host.click('[data-online-panel="mode"]');
      await host.click('#online-mode-player');
      await host.waitForSelector('#war-room:not([hidden]) #wr-code:not([hidden])');
      code = (await host.textContent('#online-room-code')).trim();
      assert.match(code, /^[A-HJ-NP-Z2-9]{4}$/);
      await host.screenshot({ path: path.join(shots, 'e2e-online-plaza-libre.png') });
      await openCombat(guest);
      await guest.click('#online-menu');
      await guest.click('[data-online-panel="code"]');
      await guest.fill('#online-code', code.toLowerCase());
      await guest.click('#online-join-form button');
      await guest.waitForSelector('#war-room:not([hidden])');
      assert.ok(await token(guest));
      await host.waitForSelector('#wr-code', { state: 'hidden' });
    });
    await step('Sincronización de bandos, personajes y modos', async () => {
      await guest.getByRole('button', { name: 'Elegir Realistas', exact: true }).click();
      await host.waitForFunction(() => document.getElementById('wr-rival').dataset.side === 'R', null, { timeout: 8000 });
      assert.equal(await guest.getByRole('button', { name: 'Elegir Realistas', exact: true }).isDisabled(), true);
      await guest.click('#wr-change');
      await guest.click('#wr-character-grid .wr-pick >> nth=7');
      await host.waitForFunction(() => /Misu/.test(document.querySelector('#wr-rival .wr-hero-caption').textContent), null, { timeout: 8000 });
      await host.click('label[data-mode="no-specials"]');
      await guest.waitForFunction(() => document.querySelector('input[value="no-specials"]').checked, null, { timeout: 8000 });
      assert.equal(await guest.isDisabled('input[value="classic"]'), true);
      assert.equal(await guest.isDisabled('#wr-special'), true);
      // 1820 XP = nivel 16, Teniente Coronel; el anfitrión ve el grado de su rival.
      assert.match(await guest.textContent('#wr-me .wr-rank'), /Teniente Coronel/);
      assert.match(await host.textContent('#wr-rival .wr-rank'), /Teniente Coronel/);
    });
    await step('Permisos exclusivos del anfitrión validados por el servidor', async () => {
      expectedHttpErrors += 2;
      assert.equal(await post(guest, 'mode', { mode: 'classic' }), 403);
      assert.equal(await post(guest, 'start', {}), 403);
    });
    await step('Ambos deben confirmar; Empezar solo aparece para el anfitrión', async () => {
      await host.click('#online-ready');
      await host.waitForTimeout(900);
      assert.equal(await host.isVisible('#wr-go'), false);
      expectedHttpErrors += 1;
      assert.equal(await post(host, 'start', {}), 409);
      await guest.click('#online-ready');
      await host.waitForSelector('#wr-go:visible', { timeout: 8000 });
      await guest.waitForFunction(() => document.querySelector('#online-ready').textContent === 'Listo', null, { timeout: 8000 });
      assert.equal(await guest.isVisible('#wr-go'), false);
      assert.equal(await host.isVisible('#wr-unready'), true);
      await host.click('#wr-unready');
      await host.waitForFunction(() => document.querySelector('#online-ready').textContent === 'Confirmar');
      await host.click('#online-ready');
      await host.waitForSelector('#wr-go:visible', { timeout: 8000 });
      assert.equal(await guest.evaluate(() => document.body.classList.contains('playing')), false);
      await host.screenshot({ path: path.join(shots, 'e2e-online-anfitrion-listos.png') });
      await guest.screenshot({ path: path.join(shots, 'e2e-online-invitado-listos.png') });
      await host.click('#wr-go', { force: true });
      await Promise.all([host, guest].map(p => p.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 8000 })));
      const [a, b] = await Promise.all([appState(host), appState(guest)]);
      assert.equal(a.mode, 'no-specials');
      assert.equal(b.mode, 'no-specials');
      assert.equal(await guest.evaluate(() => game.characters.R), 'gato');
    });
    await step('Desconexión en partida: el rival gana por abandono y recibe su experiencia', async () => {
      const before = await xpOf(host);
      const hostSide = (await appState(host)).onlineSide;
      await guest.context().close();
      await advanceServer(85, [host]);
      await host.waitForSelector('#end-screen:not([hidden])', { timeout: 15_000 });
      const state = await appState(host);
      assert.equal(state.reason, 'abandono');
      assert.equal(state.winner, hostSide);
      assert.equal(await xpOf(host) - before, 30);
      await host.waitForTimeout(2200);
      await host.screenshot({ path: path.join(shots, 'e2e-online-victoria-abandono.png') });
      await host.click('#end-ok');
      await host.click('#stats-lobby');
      await host.waitForSelector('#online-directory:not([hidden])');
    });

    const host2 = await newPage(browser, { name: 'Killa', progress: 10 });
    const guest2 = await newPage(browser, { name: 'Inti', progress: 60 });
    await step('Inicio automático tras 120 s de inactividad del invitado conectado', async () => {
      await openCombat(host2);
      await host2.click('[data-online-panel="mode"]');
      await host2.click('#online-mode-player');
      await host2.waitForSelector('#wr-code:not([hidden])');
      code = (await host2.textContent('#online-room-code')).trim();
      await openCombat(guest2);
      await guest2.click('#online-menu');
      await guest2.click('[data-online-panel="code"]');
      await guest2.fill('#online-code', code);
      await guest2.click('#online-join-form button');
      await guest2.waitForSelector('#war-room:not([hidden])');
      // El invitado no toca nada (ni siquiera elige bando); el anfitrión confirma.
      await host2.click('#online-ready');
      await host2.waitForSelector('#wr-go-note[data-urgent="true"]', { timeout: 8000 });
      assert.match(await host2.textContent('#wr-go-note'), /Empieza solo en [12]:\d\d/);
      await guest2.waitForFunction(() => /Confirma/.test(document.getElementById('wr-go-note').textContent), null, { timeout: 8000 });
      await guest2.screenshot({ path: path.join(shots, 'e2e-online-cuenta-regresiva.png') });
      await advanceServer(100, [host2, guest2]);
      assert.equal(await host2.evaluate(() => document.body.classList.contains('playing')), false, 'no empieza antes de 120 s');
      await advanceServer(25, [host2, guest2]);
      await Promise.all([host2, guest2].map(p => p.waitForFunction(() => document.body.classList.contains('playing'), null, { timeout: 10_000 })));
      assert.equal(await guest2.evaluate(() => onlineSide), 'R', 'el invitado recibe el bando contrario');
      assert.equal(await guest2.evaluate(() => game.characters.R), 'cuy', 'el invitado recibe un personaje válido por defecto');
    });

    const host3 = await newPage(browser, { name: 'Tupac' });
    const guest3 = await newPage(browser, { name: 'Sisa' });
    await step('Desconexión en la sala: se libera la plaza y no hay inicio automático', async () => {
      await openCombat(host3);
      await host3.click('[data-online-panel="mode"]');
      await host3.click('#online-mode-player');
      await host3.waitForSelector('#wr-code:not([hidden])');
      code = (await host3.textContent('#online-room-code')).trim();
      await openCombat(guest3);
      await guest3.click('#online-menu');
      await guest3.click('[data-online-panel="code"]');
      await guest3.fill('#online-code', code);
      await guest3.click('#online-join-form button');
      await guest3.waitForSelector('#war-room:not([hidden])');
      await guest3.context().close();
      await advanceServer(140, [host3]);
      await host3.waitForFunction(() => document.getElementById('wr-rival').dataset.empty === 'true', null, { timeout: 8000 });
      assert.match(await host3.textContent('#wr-chat-log'), /Sisa perdió la conexión/);
      assert.equal(await host3.evaluate(() => document.body.classList.contains('playing')), false);
    });
  } finally {
    await browser.close();
    files.close();
    rooms.close();
  }
  console.log('\nErrores de consola:', consoleErrors.length ? consoleErrors : 'ninguno');
  const failed = results.filter(result => result[0] !== 'ok');
  console.log(`\n${results.length - failed.length}/${results.length} recorridos superados.`);
  process.exitCode = failed.length || consoleErrors.length ? 1 : 0;
}

main();
