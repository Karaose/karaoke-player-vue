import { ref } from "vue";
import { SettingsManager } from "./settings_manager";

export type WebSocketStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

export type PlayerWebSocketEventType =
  | "song_queue"
  | "song_start"
  | "song_end"
  | "lyric_node"
  | "judgement_node"
  | "message_node"
  | "test";

export function buildWebSocketUrl(
  host: string,
  port: number,
): string {
  const cleanHost = host.trim() || "127.0.0.1";
  const roundedPort = Math.round(Number(port));
  const validPort =
    Number.isFinite(roundedPort) &&
    roundedPort >= 1 &&
    roundedPort <= 65535
      ? roundedPort
      : 8765;
  const formattedHost =
    cleanHost.includes(":") && !cleanHost.startsWith("[")
      ? `[${cleanHost}]`
      : cleanHost;

  return `ws://${formattedHost}:${validPort}`;
}

export class WebSocketManager {
  private static _instance: WebSocketManager;
  public readonly status =
    ref<WebSocketStatus>("disconnected");
  public readonly lastError = ref("");
  private socket: WebSocket | null = null;
  private reconnectTimer: number | undefined;
  private manualDisconnect = false;

  public static instance(): WebSocketManager {
    if (!WebSocketManager._instance) {
      WebSocketManager._instance = new WebSocketManager();
    }

    return WebSocketManager._instance;
  }

  private clearReconnect() {
    if (this.reconnectTimer !== undefined) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }
  }

  private closeSocket() {
    this.clearReconnect();

    if (this.socket) {
      const current = this.socket;
      this.socket = null;
      current.onopen = null;
      current.onclose = null;
      current.onerror = null;
      current.onmessage = null;

      try {
        current.close();
      } catch {
        // Ignore close errors on already-closed sockets.
      }
    }
  }

  private scheduleReconnect() {
    const settings =
      SettingsManager.instance().getWebSocketSettings();

    if (this.manualDisconnect || !settings.enabled) {
      return;
    }

    this.clearReconnect();
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = undefined;
      this.connect();
    }, 3000);
  }

  public connect() {
    const settings =
      SettingsManager.instance().getWebSocketSettings();
    this.manualDisconnect = false;
    this.closeSocket();

    if (!settings.enabled) {
      this.status.value = "disconnected";
      this.lastError.value = "";

      return;
    }

    const url = buildWebSocketUrl(
      settings.host,
      settings.port,
    );
    this.status.value = "connecting";
    this.lastError.value = "";

    try {
      const next = new WebSocket(url);
      this.socket = next;

      next.onopen = () => {
        if (this.socket !== next) {
          return;
        }

        this.status.value = "connected";
        this.lastError.value = "";
      };

      next.onerror = () => {
        if (this.socket !== next) {
          return;
        }

        this.status.value = "error";
        this.lastError.value = `Could not connect to ${url}`;
      };

      next.onclose = () => {
        if (this.socket !== next) {
          return;
        }

        this.socket = null;

        if (this.status.value !== "error") {
          this.status.value = "disconnected";
        }

        this.scheduleReconnect();
      };
    } catch (error) {
      this.status.value = "error";
      this.lastError.value =
        error instanceof Error
          ? error.message
          : `Invalid URL: ${url}`;
    }
  }

  public disconnect() {
    this.manualDisconnect = true;
    this.closeSocket();
    this.status.value = "disconnected";
    this.lastError.value = "";
  }

  public isConnected(): boolean {
    return (
      this.socket !== null &&
      this.socket.readyState === WebSocket.OPEN
    );
  }

  public send(
    type: PlayerWebSocketEventType,
    payload: Record<string, unknown> = {},
  ): boolean {
    if (!this.socket || !this.isConnected()) {
      return false;
    }

    try {
      this.socket.send(
        JSON.stringify({
          type,
          timestamp: Date.now(),
          ...payload,
        }),
      );

      return true;
    } catch (error) {
      this.lastError.value =
        error instanceof Error
          ? error.message
          : "Failed to send WebSocket packet.";

      return false;
    }
  }
}
