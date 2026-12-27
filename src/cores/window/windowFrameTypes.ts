export interface WindowFrameState {
  isElectron: boolean;
  platform: string;
  isMaximized: boolean;
  isFullScreen: boolean;
  overlayHeight: number;
}

export interface WindowFrameOverlayOptions {
  color?: string;
  symbolColor?: string;
  height?: number;
}

export interface NativeWindowFrame {
  getState: () => Promise<WindowFrameState>;
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
  setOverlay: (options: WindowFrameOverlayOptions) => Promise<void>;
  onStateChange: (callback: (state: WindowFrameState) => void) => () => void;
}

declare global {
  interface Window {
    windowFrame?: NativeWindowFrame;
  }
}
