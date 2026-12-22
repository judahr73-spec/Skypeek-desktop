const { app, BrowserWindow, shell, session, ipcMain, Notification } = require('electron');
const fs = require('fs');
const path = require('path');
const { setup: setupPushReceiver } = require('firebase-electron');

// Set the App User Model ID before any window or notification exists so
// Windows matches toasts to the SkyPeek Start Menu shortcut instead of
// labeling them "Electron".
if (process.platform === 'win32') {
  app.setAppUserModelId('com.skypeek.desktop');
}

// Cloudflare Turnstile fix (Dec 9, 2026): the sign-in bot check failed in the
// desktop app with "Bot verification could not load" even though it works in
// a real browser. Root cause: the old code patched the user agent per-session
// (session.setUserAgent), but the Turnstile challenge iframe's own requests
// still went out with Electron's native UA, so Cloudflare saw two different
// user agents inside one challenge and rejected it as a spoof. The fix is to
// set the identity once, process-wide, with app.userAgentFallback before any
// session exists, so every request path (document, subframe, worker, challenge
// traffic) sends the same stock-Chrome string. Never re-add a per-session or
// per-window setUserAgent override — that is what broke Turnstile.
const platformToken =
  process.platform === 'win32'
    ? 'Windows NT 10.0; Win64; x64'
    : process.platform === 'darwin'
      ? 'Macintosh; Intel Mac OS X 10_15_7'
      : 'X11; Linux x86_64';
app.userAgentFallback = `Mozilla/5.0 (${platformToken}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;

const TRUSTED_ORIGIN = 'https://skypeekweather.com';
const ALLOWED_EXACT_HOSTS = new Set([
  'skypeekweather.com',
  'www.skypeekweather.com',
  'challenges.cloudflare.com',
  'accounts.google.com',
  'accounts.youtube.com',
  'myaccount.google.com',
  'gds.google.com',
  'consent.google.com',
  'ogs.google.com',
  'google.com',
  'www.google.com',
  'appleid.apple.com',
  'appleid.cdn-apple.com',
  'idmsa.apple.com'
]);

const ALLOWED_HOST_SUFFIXES = [
  '.skypeekweather.com',
  '.challenges.cloudflare.com',
  '.googleapis.com',
  '.gstatic.com',
  '.firebaseapp.com',
  '.web.app',
  '.supabase.co',
  '.lovable.app'
];

const ICON_PATH = path.join(__dirname, 'icon.ico');
const NOTIFICATION_ICON_PATH = path.join(__dirname, 'icon.png');
let mainWindow = null;

function isAllowedInAppUrl(rawUrl) {
  if (!rawUrl || rawUrl === 'about:blank') {
    return true;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_EXACT_HOSTS.has(host)) {
      return true;
    }
    return ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

function isTrustedOrigin(url) {
  try {
    const origin = new URL(url).origin;
    return origin === TRUSTED_ORIGIN || origin === 'https://www.skypeekweather.com';
  } catch {
    return false;
  }
}

function openExternalIfHttp(url) {
  if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
    shell.openExternal(url);
  }
}

function attachNavigationGuards(webContents) {
  // Keep OAuth popups (Google/Apple/Firebase/Supabase) in-app so auth completes in Electron
  webContents.setWindowOpenHandler(({ url }) => {
    if (!isAllowedInAppUrl(url)) {
      openExternalIfHttp(url);
      return { action: 'deny' };
    }
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        autoHideMenuBar: false,
        icon: ICON_PATH,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          spellcheck: false,
          devTools: true
        }
      }
    };
  });

  webContents.on('did-create-window', (childWindow) => {
    childWindow.removeMenu();
    attachNavigationGuards(childWindow.webContents);
  });

  webContents.on('will-navigate', (event, url) => {
    if (!isAllowedInAppUrl(url)) {
      event.preventDefault();
      openExternalIfHttp(url);
    }
  });
}

function attachDevToolsShortcut(webContents) {
  webContents.on('before-input-event', (event, input) => {
    const isF12 = input.key === 'F12';
    const isCtrlShiftI = input.control && input.shift && input.key.toLowerCase() === 'i';
    if (!isF12 && !isCtrlShiftI) return;

    event.preventDefault();
    if (webContents.isDevToolsOpened()) {
      webContents.closeDevTools();
    } else {
      webContents.openDevTools({ mode: 'detach' });
    }
  });
}

app.on('web-contents-created', (event, webContents) => {
  attachDevToolsShortcut(webContents);
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: true,
    autoHideMenuBar: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: false,
      devTools: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: ICON_PATH
  });

  // Set up Firebase push notifications (must be called before did-finish-load)
  setupPushReceiver(mainWindow.webContents);

  // Show window smoothly once initial render is ready, with a fallback if loading fails
  let shown = false;
  const showWindow = () => {
    if (!shown && mainWindow && !mainWindow.isDestroyed()) {
      shown = true;
      mainWindow.show();
    }
  };
  mainWindow.once('ready-to-show', showWindow);

  // Load the website
  mainWindow.loadURL(`${TRUSTED_ORIGIN}/`);

  // Log loading errors to console and ensure window is visible on failure
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error(`Failed to load URL: ${errorCode} - ${errorDescription}`);
    showWindow();
  });

  // Remove the menu bar, while retaining F12/Ctrl+Shift+I DevTools shortcuts
  mainWindow.removeMenu();

  // Security & Auth: Keep trusted app and OAuth flows in-app; open other external links in browser
  attachNavigationGuards(mainWindow.webContents);

  // Flag file to track first launch for notification registration
  const FLAG_FILE = app.getPath('userData');
  const FIRST_LAUNCH_FLAG = path.join(FLAG_FILE, 'first-launch-done');

  // Show welcome notification on first launch
  const alreadyRegistered = fs.existsSync(FIRST_LAUNCH_FLAG);
  if (!alreadyRegistered) {
    (async () => {
      const welcomeMsg = process.platform === 'win32'
        ? 'SkyPeek notifications are enabled'
        : process.platform === 'darwin'
          ? 'SkyPeek notifications are enabled'
          : 'SkyPeek notifications are enabled';
      const notification = new Notification({
        title: 'SkyPeek',
        body: welcomeMsg,
        icon: NOTIFICATION_ICON_PATH,
        silent: false
      });
      notification.show();
      fs.writeFileSync(FIRST_LAUNCH_FLAG, JSON.stringify({ date: Date.now() }));
      console.log('SkyPeek registered with Windows notification settings');
    })();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Native notifications: the renderer delegates display here because the
// HTML5 Notification API in Electron never registers the app with Windows
// notification settings (SkyPeek does not appear there, toasts are dropped).
ipcMain.on('skypeek:show-notification', (event, payload) => {
  try {
    const senderUrl = event.senderFrame ? event.senderFrame.url : event.sender.getURL();
    if (!isTrustedOrigin(senderUrl)) return;
    if (!Notification.isSupported()) return;
    const title = typeof payload?.title === 'string' && payload.title
      ? payload.title.slice(0, 200)
      : 'SkyPeek';
    const body = typeof payload?.body === 'string' ? payload.body.slice(0, 500) : '';
    const notification = new Notification({ title, body, icon: NOTIFICATION_ICON_PATH });
    notification.on('click', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
        const url = typeof payload?.url === 'string' ? payload.url : '';
        if (url) {
          const target = url.startsWith('http') ? url : new URL(url, TRUSTED_ORIGIN).toString();
          if (isTrustedOrigin(target)) mainWindow.loadURL(target);
        }
      }
    });
    notification.show();
  } catch (error) {
    console.error('Failed to show native notification', error);
  }
});

// A push message that fails to decrypt must not crash the whole app with a
// main-process error dialog (seen Dec 11, 2026 when registration lacked a
// vapidKey). Drop those messages; rethrow anything else.
process.on('uncaughtException', (error) => {
  const message = error && error.message ? error.message : '';
  if (
    message.includes('ERR_CRYPTO_ECDH_INVALID_PUBLIC_KEY') ||
    message.includes('crypto-key is missing') ||
    message.includes('salt is missing') ||
    message.includes('Unsupported state or unable to authenticate data')
  ) {
    console.warn('Push message dropped as it could not be decrypted:', message);
    return;
  }
  throw error;
});

// Ensure only a single instance of SkyPeek runs at a time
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
    // NOTE: no per-session setUserAgent here on purpose — the user agent is set
    // process-wide via app.userAgentFallback at the top of this file. A
    // per-session override is what broke Cloudflare Turnstile (see top comment).

    // Security: Restrict sensitive web permissions to trusted origins only.
    session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
      if (permission === 'notifications') {
        return isTrustedOrigin(requestingOrigin);
      }
      if (permission === 'geolocation' || permission === 'geolocation-approximate') {
        return isTrustedOrigin(requestingOrigin);
      }
      return false;
    });

    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
      if (permission === 'notifications') {
        const requestingUrl = details && details.requestingUrl ? details.requestingUrl : webContents.getURL();
        callback(isTrustedOrigin(requestingUrl));
      } else if (permission === 'geolocation' || permission === 'geolocation-approximate') {
        const requestingUrl = details && details.requestingUrl ? details.requestingUrl : webContents.getURL();
        callback(isTrustedOrigin(requestingUrl));
      } else {
        callback(false);
      }
    });

    createWindow();

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
