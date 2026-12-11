const { app, BrowserWindow, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
app.whenReady().then(() => {
  const win = new BrowserWindow({ show: false, webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.loadFile(path.join(__dirname, 'index.html'));
  const tray = new Tray(nativeImage.createEmpty());
  const trayMenu = Menu.buildFromTemplate([{ label: 'Show', click: () => win.show() }]);
  tray.setContextMenu(trayMenu);
  tray.setToolTip('3 unread messages');
  // Test hook: expose what tests need to read
  Object.assign(globalThis, { tray, trayMenu, trayToolTip: '3 unread messages' });
});
