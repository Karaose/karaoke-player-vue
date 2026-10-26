const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

function fixture(phone = false) {
  const store = new Map(),
    folders = new Map(),
    configs = new Map(),
    reads = [];
  const normalize = (path) => path.replaceAll("\\", "/");
  function compile(file, requireMock) {
    const exports = {};
    const code = ts.transpileModule(
      fs.readFileSync(file, "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
        },
      },
    ).outputText;
    new Function("exports", "require", "window", code)(
      exports,
      requireMock,
      { electronAPI: api },
    );
    return exports;
  }
  const api = {
    getAppPath: async () => "D:/app",
    openDirectory: async (input) => {
      const path = normalize(input);
      reads.push(path);
      if (!folders.has(path))
        throw new Error("Folder missing: " + path);
      return folders.get(path).map((name) => ({
        name: name.replace(/\/$/, ""),
        path: path + "/" + name.replace(/\/$/, ""),
        isDirectory: name.endsWith("/"),
      }));
    },
    getFileURL: async (input) => ({
      url: "asset:" + normalize(input),
    }),
    readFile: async (input) => ({
      path: input,
      buffer: new Uint8Array([1, 2]).buffer,
    }),
    readTextFile: async (input) => ({
      content: configs.get(normalize(input)),
    }),
  };
  const settingsModule = compile(
    "src/cores/managers/settings_manager.ts",
    (name) =>
      name.includes("countdown")
        ? {
            normalizeCountdownMode: (value) =>
              value === "tenths" ? value : "seconds",
          }
        : {
            Store: {
              getStore: (key) => store.get(key) ?? null,
              setStore: (key, value) =>
                store.set(key, value),
              removeStore: (key) => store.delete(key),
            },
          },
  );
  const Filesystem = {
    readdir: async ({ path }) => ({
      files: (await api.openDirectory(path)).map(
        (file) => ({
          ...file,
          type: file.isDirectory ? "directory" : "file",
        }),
      ),
    }),
    getUri: async ({ path }) => ({
      uri: "external:" + path,
    }),
  };
  const directoryModule = compile(
    "src/cores/managers/directory_manager.ts",
    (name) => {
      if (name.includes("settings_manager"))
        return settingsModule;
      if (name.includes("util_platform"))
        return {
          isPlatformDesktop: () => !phone,
          isPlatformPhone: () => phone,
        };
      if (name.includes("filesystem"))
        return {
          Directory: { External: "external" },
          Filesystem,
        };
      return {
        Capacitor: {
          convertFileSrc: (path) => "mobile:" + path,
        },
      };
    },
  );
  return {
    settings: settingsModule.SettingsManager.instance(),
    manager: directoryModule.DirectoryManager.instance(),
    folders,
    configs,
    reads,
  };
}

test("five independent folders feed background, home/waiting audio and soundfonts", async () => {
  const f = fixture();
  const paths = {
    songs: "D:/songs",
    bg: "E:/videos",
    title: "F:/home",
    waiting: "G:/waiting",
    soundfonts: "H:/fonts",
  };
  f.settings.setDirectoryPaths(paths);
  for (const [path, files] of Object.entries({
    "D:/songs": ["one/"],
    "E:/videos": ["video.MP4", "notes.txt"],
    "F:/home": ["menu.mp3"],
    "G:/waiting": ["wait.ogg"],
    "H:/fonts": ["bank.sf2", "readme.txt"],
  }))
    f.folders.set(path, files);
  assert.deepEqual(f.settings.getDirectoryPaths(), paths);
  const assets = await f.manager.getProjectAssets();
  assert.deepEqual(
    assets.title.map((file) => file.name),
    ["menu.mp3"],
  );
  assert.deepEqual(
    assets.waiting.map((file) => file.name),
    ["wait.ogg"],
  );
  assert.equal(
    await f.manager.getTitleFile(),
    "asset:F:/home/menu.mp3",
  );
  assert.equal(
    await f.manager.getWaitingMusicFile(),
    "asset:G:/waiting/wait.ogg",
  );
  assert.equal(
    await f.manager.getAssetURL("bg", null),
    "asset:E:/videos/video.MP4",
  );
  assert.deepEqual(
    (await f.manager.getSoundfontFiles()).map(
      (file) => file.name,
    ),
    ["bank.sf2"],
  );
  assert.equal(
    (await f.manager.readSoundfont("bank.sf2")).byteLength,
    2,
  );
});

test("existing songs/project setting still loads bg, se and soundfonts defaults", async () => {
  const f = fixture();
  f.settings.setSongsPath("D:/project");
  f.folders.set("D:/project", ["songs/"]);
  f.folders.set("D:/project/bg", ["bg.mp4"]);
  f.folders.set("D:/project/se", [
    "title.mp3",
    "waiting.mp3",
  ]);
  f.folders.set("D:/project/soundfonts", ["bank.sf3"]);
  assert.equal(
    await f.manager.getTitleFile(),
    "asset:D:/project/se/title.mp3",
  );
  assert.equal(
    await f.manager.getWaitingMusicFile(),
    "asset:D:/project/se/waiting.mp3",
  );
  assert.equal(
    f.reads.filter((path) => path === "D:/project/se")
      .length,
    1,
  );
});

test("changing only a music folder invalidates cached assets without changing songs", async () => {
  const f = fixture();
  f.folders.set("D:/app/songs", []);
  f.folders.set("D:/first", ["a.mp3"]);
  f.folders.set("D:/second", ["b.mp3"]);
  f.settings.setDirectoryPaths({
    songs: "",
    bg: "",
    title: "D:/first",
    waiting: "",
    soundfonts: "",
  });
  assert.equal(
    await f.manager.getTitleFile(),
    "asset:D:/first/a.mp3",
  );
  f.settings.setDirectoryPaths({
    ...f.settings.getDirectoryPaths(),
    title: "D:/second",
  });
  assert.equal(
    await f.manager.getTitleFile(),
    "asset:D:/second/b.mp3",
  );
  assert.equal(f.settings.getSongsPath(), "");
});

test("custom folder validation catches missing paths and selected files are respected", async () => {
  const f = fixture();
  f.folders.set("D:/music", ["a.mp3", "z.mp3"]);
  f.settings.setDirectoryPaths({
    songs: "",
    bg: "",
    title: "D:/music",
    waiting: "",
    soundfonts: "",
  });
  await f.manager.validateDirectoryPath("D:/music");
  await assert.rejects(
    f.manager.validateDirectoryPath("D:/missing"),
    /Folder missing/,
  );
  f.settings.setProjectAsset("title", "z.mp3");
  assert.equal(
    await f.manager.getTitleFile(),
    "asset:D:/music/z.mp3",
  );
});

test("mobile folder choices stay relative to external app storage", async () => {
  const f = fixture(true);
  const paths = {
    songs: "project",
    bg: "videos",
    title: "menu",
    waiting: "waiting",
    soundfonts: "fonts",
  };
  f.settings.setDirectoryPaths(paths);
  for (const [path, files] of Object.entries({
    project: ["songs/"],
    videos: ["bg.mp4"],
    menu: ["home.mp3"],
    waiting: ["wait.mp3"],
    fonts: ["bank.sf3"],
  }))
    f.folders.set(path, files);
  const resolved = await f.manager.getAssetDirectoryPaths();
  assert.equal(resolved.songs, "project/songs");
  assert.equal(resolved.title, "menu");
  assert.equal(
    await f.manager.getTitleFile(),
    "mobile:external:menu/home.mp3",
  );
  assert.equal(
    await f.manager.getWaitingMusicFile(),
    "mobile:external:waiting/wait.mp3",
  );
});

test("song count scans configured song configs and skips asset folders or invalid entries", async () => {
  const f = fixture();
  f.settings.setSongsPath("D:/project");
  f.folders.set("D:/project", ["songs/"]);
  f.folders.set("D:/project/songs", [
    "one/",
    "two/",
    "broken/",
    "missing/",
    "bg/",
  ]);
  f.configs.set(
    "D:/project/songs/one/config.json",
    JSON.stringify({
      title: "First",
      song_path: "song.mid",
    }),
  );
  f.configs.set(
    "D:/project/songs/two/config.json",
    JSON.stringify({
      title: "Second",
      song_path: "song.mp3",
    }),
  );
  f.configs.set(
    "D:/project/songs/broken/config.json",
    "invalid JSON",
  );
  assert.equal(await f.manager.countSongs(), 2);
  f.folders.set("D:/project/songs", []);
  assert.equal(await f.manager.countSongs(), 0);
});
