'use strict';

(() => {
  const actions = document.getElementById('app-actions');
  const install = document.getElementById('install-game');
  const fullscreen = document.getElementById('toggle-fullscreen');
  const fullscreenMode = matchMedia('(display-mode: fullscreen)');
  let installPrompt;

  function syncActions() {
    const manuallyFullscreen = Boolean(document.fullscreenElement);
    const installedFullscreen = fullscreenMode.matches && !manuallyFullscreen;
    install.hidden = !installPrompt;
    fullscreen.hidden = !(manuallyFullscreen || (document.fullscreenEnabled && !installedFullscreen));
    fullscreen.textContent = manuallyFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa';
    actions.hidden = install.hidden && fullscreen.hidden;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    syncActions();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = undefined;
    syncActions();
  });
  install.addEventListener('click', async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = undefined;
    syncActions();
    try { await prompt.prompt(); } catch { /* el menú del navegador sigue disponible */ }
  });

  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch { /* el navegador puede rechazar la solicitud */ }
    syncActions();
  });
  document.addEventListener('fullscreenchange', syncActions);
  fullscreenMode.addEventListener('change', syncActions);
  syncActions();

  if (window.isSecureContext && /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(error => {
      console.warn('No se pudo preparar el juego para usarlo sin conexión.', error);
    });
  }
})();
