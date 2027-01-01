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
import http from "http";
import https from "https";
import { unzipSync } from "fflate";

// needed in case process is undefined under Linux
const platform = process.platform || os.platform();

const DEFAULT_TITLEBAR_OVERLAY_HEIGHT = 36;
const DEFAULT_TITLEBAR_OVERLAY_COLOR = "#00000000";
const DEFAULT_TITLEBAR_OVERLAY_SYMBOL_COLOR = "#f4f2ed";

const currentDir = fileURLToPath(new URL(".", import.meta.url));

let mainWindow: BrowserWindow | undefined;

function buildWindowFrameState(win: BrowserWindow) {
  return {
    isElectron: true,
    platform,
    isMaximized: win.isMaximized(),
    isFullScreen: win.isFullScreen(),
    overlayHeight: DEFAULT_TITLEBAR_OVERLAY_HEIGHT,
  };
}

function getBlendedWindowOptions(): Pick<
  Electron.BrowserWindowConstructorOptions,
  "backgroundColor" | "titleBarStyle" | "titleBarOverlay"
> {
  if (platform === "darwin") {
    return {
      backgroundColor: "#000000",
      titleBarStyle: "hiddenInset",
    };
  }

  return {
    backgroundColor: "#000000",
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: DEFAULT_TITLEBAR_OVERLAY_COLOR,
      symbolColor: DEFAULT_TITLEBAR_OVERLAY_SYMBOL_COLOR,
      height: DEFAULT_TITLEBAR_OVERLAY_HEIGHT,
    },
  };
}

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
    ...getBlendedWindowOptions(),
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

  const emitWindowFrameState = () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      return;
    }

    mainWindow.webContents.send(
      "window-frame:state-changed",
      buildWindowFrameState(mainWindow),
    );
  };

  mainWindow.on("maximize", emitWindowFrameState);
  mainWindow.on("unmaximize", emitWindowFrameState);
  mainWindow.on("enter-full-screen", emitWindowFrameState);
  mainWindow.on("leave-full-screen", emitWindowFrameState);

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

ipcMain.handle("window-frame:get-state", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;

  if (!win) {
    return {
      isElectron: true,
      platform,
      isMaximized: false,
      isFullScreen: false,
      overlayHeight: DEFAULT_TITLEBAR_OVERLAY_HEIGHT,
    };
  }

  return buildWindowFrameState(win);
});

ipcMain.handle("window-frame:minimize", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;

  if (win) {
    win.minimize();
  }
});

ipcMain.handle("window-frame:toggle-maximize", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;

  if (!win) {
    return;
  }

  if (win.isMaximized()) {
    win.unmaximize();
  } else {
    win.maximize();
  }
});

ipcMain.handle("window-frame:close", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;

  if (win) {
    win.close();
  }
});

ipcMain.handle(
  "window-frame:set-overlay",
  (
    event,
    options?: { color?: string; symbolColor?: string; height?: number },
  ) => {
    if (platform === "darwin") {
      return;
    }

    const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;

    if (!win || typeof win.setTitleBarOverlay !== "function") {
      return;
    }

    win.setTitleBarOverlay({
      color: options?.color ?? DEFAULT_TITLEBAR_OVERLAY_COLOR,
      symbolColor: options?.symbolColor ?? DEFAULT_TITLEBAR_OVERLAY_SYMBOL_COLOR,
      height: options?.height ?? DEFAULT_TITLEBAR_OVERLAY_HEIGHT,
    });
  },
);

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

ipcMain.handle(
  "write-text-file",
  async (_event, filePath: string, content: string) => {
    if (!filePath || typeof content !== "string") {
      throw new Error("Invalid file path or content");
    }

    await fs.promises.writeFile(filePath, content, "utf-8");
    return { path: filePath };
  },
);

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

function requestWithOptionalIgnoreSsl(
  targetUrl: string,
  options: {
    accept?: string;
    timeoutMs: number;
    ignoreSsl?: boolean;
  },
  redirectsLeft = 5,
): Promise<{ ok: boolean; status: number; buffer: Buffer }> {
  const parsed = new URL(targetUrl);

  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.username ||
    parsed.password
  ) {
    throw new Error("Unsupported URL");
  }

  if (!options.ignoreSsl) {
    return fetch(parsed.href, {
      headers: options.accept ? { Accept: options.accept } : undefined,
      signal: AbortSignal.timeout(options.timeoutMs),
    }).then(async (response) => {
      const buffer = Buffer.from(await response.arrayBuffer());

      return {
        ok: response.ok,
        status: response.status,
        buffer,
      };
    });
  }

  return new Promise((resolve, reject) => {
    const isHttps = parsed.protocol === "https:";
    const transport = isHttps ? https : http;
    const req = transport.request(
      parsed,
      {
        method: "GET",
        headers: options.accept ? { Accept: options.accept } : undefined,
        timeout: options.timeoutMs,
        ...(isHttps ? { rejectUnauthorized: false } : {}),
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;

        if (
          location &&
          [301, 302, 303, 307, 308].includes(status) &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = new URL(location, parsed).href;
          requestWithOptionalIgnoreSsl(
            nextUrl,
            options,
            redirectsLeft - 1,
          ).then(resolve, reject);
          return;
        }

        const chunks: Buffer[] = [];

        res.on("data", (chunk: Buffer | Uint8Array) => {
          chunks.push(Buffer.from(chunk));
        });

        res.on("end", () => {
          resolve({
            ok: status >= 200 && status < 300,
            status,
            buffer: Buffer.concat(chunks),
          });
        });

        res.on("error", reject);
      },
    );

    req.on("timeout", () => {
      req.destroy(new Error("Request timed out"));
    });

    req.on("error", reject);
    req.end();
  });
}

ipcMain.handle(
  "fetch-json",
  async (
    _event,
    targetUrl: string,
    options?: { ignoreSsl?: boolean },
  ) => {
    if (typeof targetUrl !== "string") {
      throw new Error("Invalid URL");
    }

    const result = await requestWithOptionalIgnoreSsl(targetUrl, {
      accept: "application/json",
      timeoutMs: 20000,
      ignoreSsl: Boolean(options?.ignoreSsl),
    });

    return {
      ok: result.ok,
      status: result.status,
      text: result.buffer.toString("utf-8"),
    };
  },
);

function sanitizeFolderName(name: string): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\x00-\x1f]+/g, "-")
    .replace(/\.+$/g, "")
    .replace(/^-+|-+$/g, "")
    .trim();

  if (!cleaned || cleaned === "." || cleaned === "..") {
    return "song";
  }

  return cleaned.slice(0, 100);
}

function normalizeZipEntries(
  rawEntries: Record<string, Uint8Array>,
): Array<{ relativePath: string; bytes: Uint8Array }> {
  const files: Array<{ parts: string[]; bytes: Uint8Array }> = [];

  for (const [entryName, bytes] of Object.entries(rawEntries)) {
    const normalized = entryName.replace(/\\/g, "/");

    if (
      !normalized ||
      normalized.endsWith("/") ||
      normalized.startsWith("__MACOSX/")
    ) {
      continue;
    }

    const parts = normalized.split("/").filter(Boolean);

    if (
      parts.length === 0 ||
      parts.some((part) => part === "." || part === "..")
    ) {
      throw new Error("Invalid archive entry path");
    }

    files.push({ parts, bytes });
  }

  if (files.length === 0) {
    throw new Error("Archive contains no files");
  }

  const firstDir = files[0]?.parts.length && files[0].parts.length > 1
    ? files[0].parts[0]
    : null;

  const shouldStripRoot =
    Boolean(firstDir) &&
    files.every(
      (file) => file.parts.length > 1 && file.parts[0] === firstDir,
    );

  return files.map((file) => ({
    relativePath: (shouldStripRoot ? file.parts.slice(1) : file.parts).join("/"),
    bytes: file.bytes,
  }));
}

ipcMain.handle(
  "install-song-zip",
  async (
    _event,
    payload: {
      url: string;
      targetDir: string;
      folderName: string;
      ignoreSsl?: boolean;
    },
  ) => {
    if (
      !payload ||
      typeof payload.url !== "string" ||
      typeof payload.targetDir !== "string" ||
      typeof payload.folderName !== "string"
    ) {
      throw new Error("Invalid download request");
    }

    const targetDir = path.resolve(payload.targetDir);

    if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
      throw new Error("Songs directory does not exist");
    }

    const response = await requestWithOptionalIgnoreSsl(payload.url, {
      timeoutMs: 120000,
      ignoreSsl: Boolean(payload.ignoreSsl),
    });

    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`);
    }

    const zipBytes = new Uint8Array(response.buffer);
    const extracted = normalizeZipEntries(unzipSync(zipBytes));

    const safeFolder = sanitizeFolderName(payload.folderName);
    const destRoot = path.resolve(targetDir, safeFolder);

    if (!destRoot.startsWith(targetDir + path.sep)) {
      throw new Error("Invalid destination folder");
    }

    await fs.promises.mkdir(destRoot, { recursive: true });

    const writtenFiles: string[] = [];

    for (const entry of extracted) {
      const filePath = path.resolve(destRoot, entry.relativePath);

      if (!filePath.startsWith(destRoot + path.sep)) {
        throw new Error("Invalid archive entry path");
      }

      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      await fs.promises.writeFile(filePath, entry.bytes);
      writtenFiles.push(entry.relativePath);
    }

    return {
      success: true,
      installedPath: destRoot,
      folderName: safeFolder,
      files: writtenFiles,
    };
  },
);
