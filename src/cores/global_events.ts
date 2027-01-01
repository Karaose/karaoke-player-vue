import { Song } from "./player/obj/song";

interface AppEvents {
  player_load_start: void;
  player_load_end: void;
  player_load_update: {
    songName: string;
    queuedSongs: number;
    percentage: number;
    preparingAudio: boolean;
  };

  player_toggle_judgement: { show: boolean };
  player_toggle_judgement_cue: { enabled: boolean };
  player_piano_cue_instrument_changed: { instrument: string };
  player_soundfont_changed: { soundfont: string | null };
  player_translation_background_changed: {
    enabled: boolean;
  };

  player_translation_select: {
    song: Song;
    languages: string[];
    resolve: (lang: string | null) => void;
  };

  player_song_stopped: {
    song: Song | null;
    interrupted: boolean;
  };
  player_song_played: {
    song: Song | null;
    queueSongs: Song[];
  };
  player_song_speed_changed: { speed: number };
  player_song_volume_changed: { volume: number };
  player_song_pause_changed: { paused: boolean };
  player_song_mute_changed: { muted: boolean };

  song_queue_added: {
    song: Song;
    queueSongs: Song[];
    length: number;
  };
  song_queue_played: {
    song: Song;
    queueSongs: Song[];
    length: number;
  };
  song_queue_updated: {
    song: Song;
    queueSongs: Song[];
    length: number;
  };
  song_queue_clear: void;

  player_score_updated: { score: number };
}

type EventName = keyof AppEvents;
type EventHandler<T> = (payload: T) => void;

class TypedEventEmitter {
  private handlers: {
    [K in EventName]?: EventHandler<AppEvents[K]>[];
  } = {};

  private onceHandlers: {
    [K in EventName]?: EventHandler<AppEvents[K]>[];
  } = {};

  /**
   * Subscribe to an event
   * @param eventName Name of the event to subscribe to
   * @param handler Function to call when event is emitted
   */
  on<K extends EventName>(
    eventName: K,
    handler: EventHandler<AppEvents[K]>,
  ): void {
    if (!this.handlers[eventName]) {
      this.handlers[eventName] = [];
    }
    this.handlers[eventName]!.push(handler);
  }

  /**
   * Subscribe to an event that will only trigger once
   * @param eventName Name of the event to subscribe to
   * @param handler Function to call when event is emitted (only once)
   */
  once<K extends EventName>(
    eventName: K,
    handler: EventHandler<AppEvents[K]>,
  ): void {
    if (!this.onceHandlers[eventName]) {
      this.onceHandlers[eventName] = [];
    }
    this.onceHandlers[eventName]!.push(handler);
  }

  /**
   * Unsubscribe from an event
   * @param eventName Name of the event to unsubscribe from
   * @param handler Optional specific handler to remove. If not provided, all handlers for the event will be removed.
   */
  off<K extends EventName>(
    eventName: K,
    handler?: EventHandler<AppEvents[K]>,
  ): void {
    if (handler) {
      // Remove specific handler from regular handlers
      if (this.handlers[eventName]) {
        this.handlers[eventName] = this.handlers[
          eventName
        ]!.filter((h) => h !== handler);
      }
      // Remove specific handler from once handlers
      if (this.onceHandlers[eventName]) {
        this.onceHandlers[eventName] = this.onceHandlers[
          eventName
        ]!.filter((h) => h !== handler);
      }
    } else {
      // Remove all handlers for this event
      delete this.handlers[eventName];
      delete this.onceHandlers[eventName];
    }
  }

  /**
   * Emit an event
   * @param eventName Name of the event to emit
   * @param payload Payload to pass to event handlers (optional, depends on event type)
   */
  emit<K extends EventName>(
    eventName: K,
    ...args: AppEvents[K] extends void
      ? [payload?: AppEvents[K]]
      : [payload: AppEvents[K]]
  ): void {
    const payload = args[0] as AppEvents[K];

    // Call regular handlers
    if (this.handlers[eventName]) {
      this.handlers[eventName]!.forEach((handler) => {
        try {
          handler(payload!);
        } catch (error) {
          console.error(
            `Error in event handler for ${eventName}:`,
            error,
          );
        }
      });
    }

    // Call once handlers and then clear them
    if (this.onceHandlers[eventName]) {
      this.onceHandlers[eventName]!.forEach((handler) => {
        try {
          handler(payload!);
        } catch (error) {
          console.error(
            `Error in once event handler for ${eventName}:`,
            error,
          );
        }
      });
      delete this.onceHandlers[eventName];
    }
  }

  /**
   * Clear all event listeners
   */
  clear(): void {
    this.handlers = {};
    this.onceHandlers = {};
  }
}

// Singleton instance for global use
const eventBus = new TypedEventEmitter();

export default eventBus;
