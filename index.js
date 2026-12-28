const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const AutoLaunch = require('auto-launch');
const axios = require('axios');  // Import axios for API requests

app.setPath('userData', path.join(app.getPath('userData'), 'CustomCache'));

let loginWindow;
let timeout;

// Function to create the login window
function createLoginWindow() {
  loginWindow = new BrowserWindow({
    width: 400,
    height: 500,
    resizable: false,
    transparent: false,
    frame: false,
    alwaysOnTop: true,
    fullscreen: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    skipTaskbar: true,
  });

  loginWindow.setAlwaysOnTop(true, 'screen-saver');
  loginWindow.loadFile('login.html');

  // Focus the login window if the user clicks outside
  setInterval(() => {
    if (!loginWindow.isFocused()) {
      loginWindow.focus();
    }
  }, 1000);

  loginWindow.on('blur', () => {
    loginWindow.focus();
  });
}

// Handle login (PIN validation) using API
ipcMain.on('login', async (event, pin) => {
  try {
    // Make API call to validate PIN
    const response = await axios.post('https://posgolf.site/api/pin-login', { pin });

    if (response.data.message === 'Success') {
      // Successful login
      var timeouts = response.data.pin.validity_duration;
      loginWindow.hide();
      startTimeout(timeouts); // Start the session timeout
    } else {
      event.sender.send('login-failed', 'Invalid PIN');
    }
  } catch (error) {
    console.error('Login API Error:', error);
    event.sender.send('login-failed', 'Failed to connect to the server');
  }
});

ipcMain.on('logout', () => {
  if (loginWindow) {
    loginWindow.show(); // Show the login window again
  }
  clearTimeout(timeout); // Clear the session timeout
});

// Start the session timeout
function startTimeout(timeouts) {
  clearTimeout(timeout);

  timeout = setTimeout(() => {
    // After timeout, logout the user and show the login window
    if (loginWindow) {
      loginWindow.show();
    }
  }, timeouts * 60 * 1000); // 5 minutes in milliseconds
}

// App ready
app.on('ready', () => {
  createLoginWindow();

  const autoLauncher = new AutoLaunch({
    name: 'My Electron App',
    isHidden: true,
  });

  autoLauncher.isEnabled()
    .then((isEnabled) => {
      if (!isEnabled) {
        autoLauncher.enable();
      }
    })
    .catch((err) => {
      console.error('Error enabling auto-launch:', err);
    });
});

// Quit the app when all windows are closed
app.on('window-all-closed', () => {
  app.quit();
});
