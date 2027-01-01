import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  quitApp: () => {
    ipcRenderer.send('close-app');
  },
  getAppPath: () => {
    return ipcRenderer.invoke('get-app-path');
  },
  createFolder: (dir: string) => {
    return ipcRenderer.invoke('create-folder', dir);
  },
  openDirectory: (dir: string) => {
    return ipcRenderer.invoke('open-directory', dir);
  },
  pickDirectory: () => {
    return ipcRenderer.invoke('pick-directory');
  },
  openFile: (filePath: string) => {
    return ipcRenderer.invoke('open-file', filePath);
  },
  readFile: (filePath: string) => {
    return ipcRenderer.invoke('read-file', filePath);
  },
  readTextFile: (filePath: string) => {
    return ipcRenderer.invoke('read-text-file', filePath);
  },
  writeTextFile: (filePath: string, content: string) => {
    return ipcRenderer.invoke('write-text-file', filePath, content);
  },
  getFileURL: (filePath: string) => {
    return ipcRenderer.invoke('get-file-url', filePath);
  },
  fetchJson: (url: string, options?: { ignoreSsl?: boolean }) => {
    return ipcRenderer.invoke('fetch-json', url, options);
  },
  installSongZip: (payload: { url: string; targetDir: string; folderName: string; ignoreSsl?: boolean }) => {
    return ipcRenderer.invoke('install-song-zip', payload);
  }
});

contextBridge.exposeInMainWorld('windowFrame', {
  getState: () => {
    return ipcRenderer.invoke('window-frame:get-state');
  },
  minimize: () => {
    return ipcRenderer.invoke('window-frame:minimize');
  },
  toggleMaximize: () => {
    return ipcRenderer.invoke('window-frame:toggle-maximize');
  },
  close: () => {
    return ipcRenderer.invoke('window-frame:close');
  },
  setOverlay: (options: { color?: string; symbolColor?: string; height?: number }) => {
    return ipcRenderer.invoke('window-frame:set-overlay', options);
  },
  onStateChange: (callback: (state: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: unknown) => {
      callback(state);
    };

    ipcRenderer.on('window-frame:state-changed', listener);

    return () => {
      ipcRenderer.removeListener('window-frame:state-changed', listener);
    };
  },
});
