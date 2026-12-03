(() => {
  const promptCard = document.getElementById('installPrompt');
  const installButtons = [
    document.getElementById('installTitleButton'),
    document.getElementById('installHomeButton')
  ];
  const confirmButton = document.getElementById('confirmInstall');
  const dismissButton = document.getElementById('dismissInstallPrompt');
  let installEvent = null;

  const setInstallAvailable = available => {
    installButtons.forEach(button => { button.hidden = !available });
  };

  installButtons.forEach(button => {
    button.addEventListener('click', () => { promptCard.hidden = false });
  });
  dismissButton.addEventListener('click', () => { promptCard.hidden = true });
  confirmButton.addEventListener('click', async () => {
    if (!installEvent) return;
    const event = installEvent;
    installEvent = null;
    setInstallAvailable(false);
    promptCard.hidden = true;
    event.prompt();
    await event.userChoice;
  });
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    setInstallAvailable(true);
    promptCard.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    setInstallAvailable(false);
    promptCard.hidden = true;
  });

  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js')
      .catch(error => console.error('Could not register the app service worker:', error));
  }
})();
