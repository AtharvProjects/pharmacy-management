const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

// Set database path for production
if (app.isPackaged) {
  const userDataPath = app.getPath('userData');
  process.env.DB_PATH = path.join(userDataPath, 'pharmacy.db');
}

// Start backend
try {
  // In production, server is in 'resources/app/server' or 'server' depending on packaging
  // We require it so it runs in the main process
  const serverPath = app.isPackaged 
    ? path.join(__dirname, '..', 'server', 'index.js')
    : path.join(__dirname, '..', 'server', 'index.js');
  
  if (fs.existsSync(serverPath)) {
    require(serverPath);
    console.log('Server started from:', serverPath);
  } else {
    console.error('Server file not found at:', serverPath);
  }
} catch (err) {
  console.error('Failed to start server:', err);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    title: 'Shree Samarth Medical',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // For simple ipc if needed, but we use HTTP
    },
    autoHideMenuBar: true
  });

  if (app.isPackaged) {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  } else {
    // Wait for Vite
    setTimeout(() => {
      win.loadURL('http://localhost:5173');
    }, 1000);
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
