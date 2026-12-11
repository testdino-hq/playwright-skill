const { ipcRenderer } = require('electron');
ipcRenderer.on('app:notification', (_e, detail) => {
  window.addEventListener('DOMContentLoaded', () => {});
  const show = () => { document.getElementById('note').textContent = `${detail.message} Version ${detail.version}`; };
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', show); else show();
});
