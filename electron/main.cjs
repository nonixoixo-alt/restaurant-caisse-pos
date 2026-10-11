const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;

// Ensure single instance for POS desktop app
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

function createWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');
  const hasIcon = fs.existsSync(iconPath);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    title: 'Restaurant Caisse POS',
    ...(hasIcon ? { icon: iconPath } : {}),
    autoHideMenuBar: true,
    backgroundColor: '#09090b',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Production vs Development detection
  // Packaged app ALWAYS loads dist/index.html directly without needing Vite or node
  const isPackaged = app.isPackaged;
  const isDev = !isPackaged && process.env.NODE_ENV !== 'production';

  if (!isDev) {
    const indexPath = path.join(__dirname, '../dist/index.html');
    mainWindow.loadFile(indexPath).catch((err) => {
      console.error('Failed to load dist/index.html:', err);
    });
  } else if (process.env.ELECTRON_START_URL) {
    mainWindow.loadURL(process.env.ELECTRON_START_URL);
  } else {
    mainWindow.loadURL('http://localhost:3000');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handler: Get list of installed Windows printers
ipcMain.handle('get-printers', async () => {
  if (!mainWindow) return [];
  try {
    const printers = await mainWindow.webContents.getPrintersAsync();
    return printers.map((p) => ({
      name: p.name,
      isDefault: p.isDefault,
      status: p.status,
    }));
  } catch (err) {
    console.error('Error fetching Windows printers:', err);
    return [];
  }
});

// IPC Handler: Print HTML silently to selected Windows thermal printer
ipcMain.handle('print-ticket', async (_event, htmlContent, options) => {
  return new Promise((resolve) => {
    try {
      // Create hidden off-screen print window
      const printWindow = new BrowserWindow({
        show: false,
        width: options.landscape ? 800 : 380,
        height: 600,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
        },
      });

      const fullHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            @page { margin: 0; size: ${options.landscape ? 'landscape' : 'auto'}; }
            body { margin: 0; padding: 0; font-family: 'Courier New', monospace; }
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
        </html>
      `;

      printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(fullHtml)}`);

      printWindow.webContents.on('did-finish-load', () => {
        printWindow.webContents.print(
          {
            silent: options.silent !== false,
            printBackground: true,
            deviceName: options.deviceName || '',
            landscape: !!options.landscape,
            margins: { marginType: 'none' },
          },
          (success, failureReason) => {
            printWindow.close();
            if (success) {
              resolve({ success: true });
            } else {
              resolve({ success: false, error: failureReason || "Échec d'impression sur l'imprimante Windows." });
            }
          }
        );
      });

      printWindow.webContents.on('did-fail-load', (_e, code, desc) => {
        printWindow.close();
        resolve({ success: false, error: desc || `Erreur chargement code ${code}` });
      });
    } catch (err) {
      resolve({ success: false, error: err.message });
    }
  });
});
