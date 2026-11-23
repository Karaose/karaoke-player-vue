import {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  shell,
  protocol,
  session,
} from "electron";
import path from "path";
import os from "os";
import { fileURLToPath } from "url";
import fs from "fs";

// needed in case process is undefined under Linux
const platform = process.platform || os.platform();

const currentDir = fileURLToPath(new URL(".", import.meta.url));

let mainWindow: BrowserWindow | undefined;

protocol.registerSchemesAsPrivileged([
  {
    scheme: "kasset",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);

function setupYoutubeEmbedReferrer(ses: Electron.Session) {
  ses.webRequest.onBeforeSendHeaders(
    { urls: ["https://www.youtube.com/embed/*", "https://www.youtube-nocookie.com/embed/*"] },
    (details, callback) => {
      const headers = { ...details.requestHeaders };
      const refererKey = Object.keys(headers).find((key) => key.toLowerCase() === "referer");
      const referer = refererKey ? headers[refererKey] : undefined;
      if (
        mainWindow &&
        details.webContentsId === mainWindow.webContents.id &&
        (!referer || referer.startsWith("file:"))
      ) {
        // Packaged file:// pages have no HTTP referrer. Identify the app with
        // the same application ID configured in quasar.config.ts.
        if (refererKey) delete headers[refererKey];
        headers.Referer = "https://karaose/";
      }
      callback({ requestHeaders: headers });
    },
  );
}

function setupCustomProtocol(ses: Electron.Session) {
  // Use Chromium's native file loader so large videos retain byte-range seeking
  // and looping on the Electron version packaged with this app.
  ses.protocol.registerFileProtocol("kasset", (request, callback) => {
    try {
      const url = new URL(request.url);
      if (url.hostname !== "local") {
        callback({ error: -6 });
        return;
      }
      const filePath = path.resolve(decodeURIComponent(url.pathname.slice(1)));
      callback({ path: filePath, mimeType: getContentType(filePath) });
    } catch (error) {
      console.error("Error loading local media:", error);
      callback({ error: -6 });
    }
  });
}

function getContentType(filePath: string) {
  const extname = path.extname(filePath).toLowerCase();
  switch (extname) {
    case ".m4v":
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".mov":
      return "video/quicktime";
    case ".ogv":
      return "video/ogg";
    case ".mp3":
      return "audio/mpeg";
    case ".wav":
      return "audio/wav";
    case ".ogg":
      return "audio/ogg";
    case ".m4a":
      return "audio/mp4";
    case ".aac":
      return "audio/aac";
    case ".flac":
      return "audio/flac";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    default:
      return "application/octet-stream";
  }
}

async function createWindow(partition: string) {
  mainWindow = new BrowserWindow({
    icon: path.resolve(currentDir, "icons/icon.png"),
    width: 1000,
    height: 600,
    maximizable: true,
    useContentSize: true,
    webPreferences: {
      backgroundThrottling: false,
      contextIsolation: true,
      sandbox: false,
      partition,
      preload: path.resolve(
        currentDir,
        path.join(
          process.env.QUASAR_ELECTRON_PRELOAD_FOLDER,
          "electron-preload" + process.env.QUASAR_ELECTRON_PRELOAD_EXTENSION,
        ),
      ),
    },
  });

  mainWindow.setMenu(null);
  mainWindow.maximize();

  if (process.env.DEV) {
    await mainWindow.loadURL(process.env.APP_URL);
  } else {
    await mainWindow.loadFile("index.html");
  }

  if (process.env.DEBUGGING) {
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.webContents.on("devtools-opened", () => {
      mainWindow?.webContents.closeDevTools();
    });
  }

  mainWindow.on("closed", () => {
    mainWindow = undefined;
  });
}

app.whenReady().then(() => {
  console.log("Registering protocol...");

  const partition = "persist:karaoseapp";
  const ses = session.fromPartition(partition);

  setupCustomProtocol(ses);
  setupYoutubeEmbedReferrer(ses);
  createWindow(partition);
});

app.on("window-all-closed", () => {
  if (platform !== "darwin") {
    app.quit();
  }
});

ipcMain.on("close-app", () => {
  app.quit();
});

ipcMain.handle("get-app-path", async () => {
  const appDir = process.resourcesPath;
  return appDir;
});

ipcMain.handle("create-folder", async (event, folderPath) => {
  try {
    await fs.promises.mkdir(folderPath, { recursive: true });
    return { success: true };
  } catch (error) {
    console.error("Error creating folder:", error);
    throw error;
  }
});

ipcMain.handle("pick-directory", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"],
  });
  return result.filePaths[0] || null;
});

ipcMain.handle("open-directory", async (event, dirPath) => {
  try {
    if (!dirPath || !fs.existsSync(dirPath)) {
      throw new Error("Directory does not exist");
    }

    const items = fs.readdirSync(dirPath, { withFileTypes: true });
    const contents = items.map((item) => ({
      name: item.name,
      path: path.join(dirPath, item.name),
      isDirectory: item.isDirectory(),
      isFile: item.isFile(),
    }));

    return contents;
  } catch (error) {
    console.error("Error reading directory:", error);
    throw error;
  }
});

ipcMain.handle("open-file", async (event, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error("File does not exist");
    }

    await shell.openPath(filePath);
    return { success: true };
  } catch (error) {
    return { success: false, error: "Error opening file" };
  }
});

ipcMain.handle("read-file", async (event, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error("File does not exist");
    }

    const content = await fs.promises.readFile(filePath);
    return { content, path: filePath, buffer: Buffer.from(content) };
  } catch (error) {
    return null;
  }
});

ipcMain.handle("read-text-file", async (event, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error("File does not exist");
    }

    const content = await fs.promises.readFile(filePath, "utf-8");
    return { content, path: filePath };
  } catch (error) {
    throw error;
  }
});

ipcMain.handle("get-file-url", async (event, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      throw new Error("File does not exist");
    }

    const orgFileUrl = path.resolve(filePath);
    const encodedPath = encodeURIComponent(orgFileUrl);

    const fileUrl = `kasset://local/${encodedPath}`;

    return { url: fileUrl, path: filePath };
  } catch (error) {
    throw error;
  }
});

ipcMain.handle("fetch-json", async (_event, targetUrl: string) => {
  if (typeof targetUrl !== "string") {
    throw new Error("Invalid URL");
  }

  const parsed = new URL(targetUrl);

  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password
  ) {
    throw new Error("Unsupported URL");
  }

  const response = await fetch(parsed.href, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20000),
  });

  const text = await response.text();

  return {
    ok: response.ok,
    status: response.status,
    text,
  };
});
