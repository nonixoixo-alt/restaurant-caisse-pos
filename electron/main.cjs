const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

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

// ---------------------------------------------------------------------------
// RAW (ESC/POS) PRINTING
// Sends bytes straight to the Windows printer queue (datatype RAW), so the
// printer itself handles big text, bold and the paper cutter. The paper never
// runs long because there is no "page" - only the lines we send.
// ---------------------------------------------------------------------------
const RAW_PRINT_PS1 = String.raw`param([string]$PrinterName, [string]$FilePath)
$src = @"
using System;
using System.Runtime.InteropServices;
public class RawPrinter {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public class DOCINFO {
    [MarshalAs(UnmanagedType.LPWStr)] public string pDocName;
    [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile;
    [MarshalAs(UnmanagedType.LPWStr)] public string pDataType;
  }
  [DllImport("winspool.drv", EntryPoint="OpenPrinterW", SetLastError=true, CharSet=CharSet.Unicode)]
  public static extern bool OpenPrinter(string name, out IntPtr h, IntPtr defaults);
  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool ClosePrinter(IntPtr h);
  [DllImport("winspool.drv", EntryPoint="StartDocPrinterW", SetLastError=true, CharSet=CharSet.Unicode)]
  public static extern bool StartDocPrinter(IntPtr h, int level, [In] DOCINFO di);
  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool EndDocPrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool StartPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool EndPagePrinter(IntPtr h);
  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool WritePrinter(IntPtr h, IntPtr p, int count, out int written);

  public static string Send(string printer, byte[] bytes) {
    IntPtr h;
    if (!OpenPrinter(printer, out h, IntPtr.Zero)) return "OpenPrinter failed (" + Marshal.GetLastWin32Error() + ") for: " + printer;
    string err = null;
    DOCINFO di = new DOCINFO();
    di.pDocName = "POS Ticket";
    di.pDataType = "RAW";
    if (StartDocPrinter(h, 1, di)) {
      if (StartPagePrinter(h)) {
        IntPtr p = Marshal.AllocCoTaskMem(bytes.Length);
        Marshal.Copy(bytes, 0, p, bytes.Length);
        int written;
        if (!WritePrinter(h, p, bytes.Length, out written)) err = "WritePrinter failed (" + Marshal.GetLastWin32Error() + ")";
        Marshal.FreeCoTaskMem(p);
        EndPagePrinter(h);
      } else { err = "StartPagePrinter failed (" + Marshal.GetLastWin32Error() + ")"; }
      EndDocPrinter(h);
    } else { err = "StartDocPrinter failed (" + Marshal.GetLastWin32Error() + ")"; }
    ClosePrinter(h);
    return err;
  }
}
"@
Add-Type -TypeDefinition $src
$bytes = [System.IO.File]::ReadAllBytes($FilePath)
$result = [RawPrinter]::Send($PrinterName, $bytes)
if ($result) { [Console]::Error.WriteLine($result); exit 1 }
exit 0
`;

async function resolvePrinterName(name) {
  if (name) return name;
  try {
    const printers = await mainWindow.webContents.getPrintersAsync();
    const def = printers.find((p) => p.isDefault) || printers[0];
    return def ? def.name : '';
  } catch (_) {
    return '';
  }
}

async function sendRawToPrinter(deviceName, buffer) {
  if (process.platform !== 'win32') {
    return { success: false, error: 'Impression ESC/POS directe disponible uniquement sous Windows.' };
  }
  const printerName = await resolvePrinterName(deviceName);
  if (!printerName) return { success: false, error: 'Aucune imprimante trouvée.' };

  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const binFile = path.join(os.tmpdir(), `pos-raw-${stamp}.bin`);
  const psFile = path.join(os.tmpdir(), `pos-raw-${stamp}.ps1`);

  try {
    fs.writeFileSync(binFile, buffer);
    fs.writeFileSync(psFile, RAW_PRINT_PS1, 'utf8');
  } catch (err) {
    return { success: false, error: err.message };
  }

  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', psFile, '-PrinterName', printerName, '-FilePath', binFile],
      { windowsHide: true, timeout: 20000 },
      (err, _stdout, stderr) => {
        try { fs.unlinkSync(binFile); } catch (_) {}
        try { fs.unlinkSync(psFile); } catch (_) {}
        if (err) {
          resolve({ success: false, error: (stderr || err.message || 'Échec ESC/POS').toString().trim() });
        } else {
          resolve({ success: true });
        }
      }
    );
  });
}

// IPC Handler: Print to the selected Windows thermal printer
//  - payload starting with "ESCPOS:" => raw ESC/POS bytes (base64)
//  - anything else                  => HTML printed through the Windows driver
ipcMain.handle('print-ticket', async (_event, htmlContent, options) => {
  options = options || {};

  if (typeof htmlContent === 'string' && htmlContent.startsWith('ESCPOS:')) {
    const buffer = Buffer.from(htmlContent.slice('ESCPOS:'.length), 'base64');
    return sendRawToPrinter(options.deviceName, buffer);
  }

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

      printWindow.webContents.on('did-finish-load', async () => {
        const printOptions = {
          silent: options.silent !== false,
          printBackground: true,
          deviceName: options.deviceName || '',
          landscape: !!options.landscape,
          margins: { marginType: 'none' },
        };

        // Exact page height = content height, so the paper does not run long.
        if (options.paperWidthMm && !options.landscape) {
          try {
            const heightPx = await printWindow.webContents.executeJavaScript(
              'Math.ceil(document.documentElement.scrollHeight)'
            );
            printOptions.pageSize = {
              width: Math.round(options.paperWidthMm * 1000), // microns
              height: Math.round(heightPx * 264.583) + 2000, // px -> microns (+2mm)
            };
          } catch (_) {
            /* keep default page size */
          }
        }

        printWindow.webContents.print(printOptions, (success, failureReason) => {
          printWindow.close();
          if (success) {
            resolve({ success: true });
          } else {
            resolve({ success: false, error: failureReason || "Échec d'impression sur l'imprimante Windows." });
          }
        });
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
