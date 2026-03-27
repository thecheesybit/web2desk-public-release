const { app, BrowserWindow, globalShortcut, ipcMain, shell } = require('electron');
const path = require('path');
const { appTitle, websiteUrl, iconFile } = require('./config');

async function createWindow() {
  const getIconPath = () =>
    path.join(__dirname, 'build',
      process.platform === 'darwin' ? 'icon.icns' :
      process.platform === 'win32'  ? iconFile : 'icon.png');

  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: appTitle,
    icon: getIconPath(),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadURL(websiteUrl).catch(err => {
    console.error('Failed to load URL:', err.message);
  });

  mainWindow.webContents.on('page-title-updated', event => {
    event.preventDefault();
    mainWindow.setTitle(appTitle);
  });

  if (process.platform === 'darwin' || process.platform === 'win32') {
    mainWindow.setContentProtection(true);
  }

  mainWindow.webContents.on('devtools-opened', () => {
    mainWindow.webContents.closeDevTools();
  });

  mainWindow.setMenuBarVisibility(false);

  const registerShortcuts = () => {
    const shortcuts = [
      'PrintScreen', 'Alt+PrintScreen', 'Super+Shift+S',
      'Super+PrintScreen', 'Command+Shift+3',
      'Command+Shift+4', 'Command+Shift+5'
    ];
    shortcuts.forEach(shortcut => {
      globalShortcut.register(shortcut, () => {
        if (mainWindow?.isDestroyed?.()) return;
        mainWindow.webContents.send('trigger-protection');
      });
    });
  };

  registerShortcuts();
  mainWindow.on('focus', registerShortcuts);
  mainWindow.on('blur', () => globalShortcut.unregisterAll());
}

app.whenReady().then(createWindow);

app.on('will-quit', () => globalShortcut.unregisterAll());

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (!BrowserWindow.getAllWindows().length) createWindow();
});

ipcMain.on('open-external', (event, url) => shell.openExternal(url));
