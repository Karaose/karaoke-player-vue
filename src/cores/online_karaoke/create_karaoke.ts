import { SettingsManager } from "src/cores/managers/settings_manager";

export interface CreateKaraokeOptions {
  videoId: string;
  title: string;
  artist: string;
}

export interface CreateKaraokeResponse {
  fileName: string;
  bpm: number;
  judgementCount: number;
  moodCount: number;
}

function resolveCreateKaraokeUrl(): string {
  const settings = SettingsManager.instance().getOnlineSearchSettings();
  const rawBackendUrl = settings.backendUrl?.trim() || "";

  if (rawBackendUrl) {
    let normalized = rawBackendUrl;

    if (!/^https?:\/\//i.test(normalized)) {
      normalized = `http://${normalized}`;
    }

    const parsed = new URL(normalized);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Invalid backend URL protocol. Use http:// or https://");
    }

    const cleanPath = parsed.pathname.replace(/\/+$/, "");

    if (cleanPath.endsWith("/youtube/create-karaoke")) {
      parsed.pathname = cleanPath;
    } else if (cleanPath.endsWith("/api/v1")) {
      parsed.pathname = `${cleanPath}/youtube/create-karaoke`;
    } else if (cleanPath === "" || cleanPath === "/") {
      parsed.pathname = "/api/v1/youtube/create-karaoke";
    } else {
      parsed.pathname = `${cleanPath}/youtube/create-karaoke`;
    }

    parsed.search = "";
    parsed.hash = "";

    return parsed.toString();
  }

  if (settings?.provider === "json" && settings.endpoint?.trim()) {
    try {
      const parsed = new URL(
        settings.endpoint.trim().replaceAll("{{query}}", "test"),
      );

      if (parsed.pathname.includes("/youtube/video")) {
        parsed.pathname = parsed.pathname.replace(
          /\/youtube\/video\/?$/,
          "/youtube/create-karaoke",
        );
        parsed.search = "";
        parsed.hash = "";

        return parsed.toString();
      }

      return `${parsed.origin}/api/v1/youtube/create-karaoke`;
    } catch {
      /* Fall back to default local backend URL below. */
    }
  }

  return "http://localhost:3000/api/v1/youtube/create-karaoke";
}

export async function downloadLatestYtDlp(): Promise<{
  path: string;
  version: string;
}> {
  const createUrl = resolveCreateKaraokeUrl();
  const installUrl = createUrl.replace(
    /\/youtube\/create-karaoke\/?$/,
    "/youtube/yt-dlp/install",
  );
  const response = await fetch(installUrl, {
    method: "POST",
  });

  if (!response.ok) {
    let message = `Failed to download yt-dlp (${response.status})`;

    try {
      const body = (await response.json()) as { message?: string };

      if (body.message) {
        message = body.message;
      }
    } catch {
      /* Keep generic error message. */
    }

    throw new Error(message);
  }

  return (await response.json()) as {
    path: string;
    version: string;
  };
}

export type CreateKaraokeStepId = "download" | "analyze" | "package";

export interface CreateKaraokeProgressEvent {
  type: "step";
  step: CreateKaraokeStepId;
  status: "active" | "done";
  message: string;
}

interface StreamDoneEvent {
  type: "done";
  fileName: string;
  bpm: number;
  judgementCount: number;
  moodCount: number;
  zipBase64: string;
}

interface StreamErrorEvent {
  type: "error";
  message: string;
}

type StreamEvent =
  | CreateKaraokeProgressEvent
  | StreamDoneEvent
  | StreamErrorEvent;

function base64ToBlob(base64: string, type: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type });
}

function triggerDownload(blob: Blob, fileName: string) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 5000);
}

export async function createKaraokeFromVideo(
  options: CreateKaraokeOptions,
  onProgress?: (event: CreateKaraokeProgressEvent) => void,
): Promise<CreateKaraokeResponse> {
  const createUrl = resolveCreateKaraokeUrl();
  const streamUrl = createUrl.replace(
    /\/youtube\/create-karaoke\/?$/,
    "/youtube/create-karaoke/stream",
  );

  const response = await fetch(streamUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      videoId: options.videoId,
      title: options.title,
      artist: options.artist,
    }),
  });

  if (!response.ok || !response.body) {
    let message = `Request failed (${response.status})`;

    try {
      const body = (await response.json()) as { message?: string };

      if (body.message) {
        message = body.message;
      }
    } catch {
      /* Keep generic HTTP error message. */
    }

    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let doneEvent: StreamDoneEvent | undefined;

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();

      if (!line) {
        continue;
      }

      const event = JSON.parse(line) as StreamEvent;

      if (event.type === "step") {
        onProgress?.(event);
      } else if (event.type === "error") {
        throw new Error(event.message);
      } else if (event.type === "done") {
        doneEvent = event;
      }
    }
  }

  const trailing = buffer.trim();

  if (trailing) {
    const event = JSON.parse(trailing) as StreamEvent;

    if (event.type === "error") {
      throw new Error(event.message);
    }

    if (event.type === "done") {
      doneEvent = event;
    }
  }

  if (!doneEvent) {
    throw new Error("Stream ended before karaoke package finished.");
  }

  const blob = base64ToBlob(doneEvent.zipBase64, "application/zip");
  triggerDownload(blob, doneEvent.fileName);

  return {
    fileName: doneEvent.fileName,
    bpm: doneEvent.bpm,
    judgementCount: doneEvent.judgementCount,
    moodCount: doneEvent.moodCount,
  };
}
