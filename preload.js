const { contextBridge, ipcRenderer } = require('electron');

const START_NOTIFICATION_SERVICE = 'PUSH_RECEIVER:::START_NOTIFICATION_SERVICE';
const NOTIFICATION_SERVICE_STARTED = 'PUSH_RECEIVER:::NOTIFICATION_SERVICE_STARTED';
const NOTIFICATION_SERVICE_ERROR = 'PUSH_RECEIVER:::NOTIFICATION_SERVICE_ERROR';
const NOTIFICATION_RECEIVED = 'PUSH_RECEIVER:::NOTIFICATION_RECEIVED';
const TOKEN_UPDATED = 'PUSH_RECEIVER:::TOKEN_UPDATED';

console.log('SkyPeek Desktop Bridge Loaded');

contextBridge.exposeInMainWorld('electronPush', {
  register: (credentials) => {
    if (typeof credentials === 'string') {
      console.warn('electronPush.register called with old senderId format — expected { appId, apiKey, projectId, vapidKey }');
      return;
    }
    ipcRenderer.send(START_NOTIFICATION_SERVICE, credentials);
  },
  onTokenReceived: (callback) => {
    ipcRenderer.on(TOKEN_UPDATED, (_, token) => callback(token));
  },
  onMessageReceived: (callback) => {
    ipcRenderer.on(NOTIFICATION_RECEIVED, (_, notification) => callback(notification));
  },
  onError: (callback) => {
    ipcRenderer.on(NOTIFICATION_SERVICE_ERROR, (_, error) => callback(error));
  },
  // Ask the main process to show a native OS notification. The renderer's
  // HTML5 Notification API does not register the app with Windows
  // notification settings, so toasts silently never appear.
  showNotification: (payload) => {
    ipcRenderer.send('skypeek:show-notification', payload);
  },
});

// Listen for permission request from web contents
ipcRenderer.on('skypeek:request-notification-permission', async () => {
  try {
    // Request permission from main process - shows system dialog
    Notification.requestPermission();
  } catch (error) {
    console.error('Failed to request notification permission:', error);
  }
});
