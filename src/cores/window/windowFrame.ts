import { onBeforeUnmount, onMounted, readonly, ref } from "vue";
import type { WindowFrameState } from "./windowFrameTypes";

const DEFAULT_STATE: WindowFrameState = {
  isElectron: false,
  platform: "",
  isMaximized: false,
  isFullScreen: false,
  overlayHeight: 36,
};

const frameState = ref<WindowFrameState>({ ...DEFAULT_STATE });

let listenerCount = 0;
let unsubscribeElectron: (() => void) | undefined;

function applyDocumentWindowFrameClasses(state: WindowFrameState) {
  const root = document.documentElement;
  const isFullscreen =
    state.isFullScreen || Boolean(document.fullscreenElement);
  const isFrameless = state.isElectron;
  const isDarwin = state.platform === "darwin";

  root.classList.toggle("is-electron-frameless", isFrameless);
  root.classList.toggle("is-window-maximized", state.isMaximized);
  root.classList.toggle("is-window-fullscreen", isFullscreen);
  root.classList.toggle("is-window-darwin", isDarwin);

  if (!isFrameless || isFullscreen) {
    root.style.setProperty("--window-titlebar-height", "0px");
    root.style.setProperty("--window-controls-inset-right", "0px");
    root.style.setProperty("--window-controls-inset-left", "0px");

    return;
  }

  root.style.setProperty(
    "--window-titlebar-height",
    `${state.overlayHeight}px`,
  );
  root.style.setProperty(
    "--window-controls-inset-right",
    isDarwin ? "0px" : "138px",
  );
  root.style.setProperty(
    "--window-controls-inset-left",
    isDarwin ? "76px" : "0px",
  );
}

function handleDocumentFullscreenChange() {
  applyDocumentWindowFrameClasses(frameState.value);
}

async function syncInitialWindowFrameState() {
  const api = window.windowFrame;

  if (!api) {
    frameState.value = { ...DEFAULT_STATE };
    applyDocumentWindowFrameClasses(frameState.value);

    return;
  }

  try {
    const state = await api.getState();

    frameState.value = state;
    applyDocumentWindowFrameClasses(state);
  } catch {
    frameState.value = { ...DEFAULT_STATE };
    applyDocumentWindowFrameClasses(frameState.value);
  }
}

export function useWindowFrame() {
  onMounted(() => {
    listenerCount += 1;

    if (listenerCount === 1) {
      document.addEventListener(
        "fullscreenchange",
        handleDocumentFullscreenChange,
      );

      if (window.windowFrame) {
        unsubscribeElectron = window.windowFrame.onStateChange((nextState) => {
          frameState.value = nextState;
          applyDocumentWindowFrameClasses(nextState);
        });
      }

      void syncInitialWindowFrameState();
    }
  });

  onBeforeUnmount(() => {
    listenerCount = Math.max(0, listenerCount - 1);

    if (listenerCount === 0) {
      document.removeEventListener(
        "fullscreenchange",
        handleDocumentFullscreenChange,
      );

      if (unsubscribeElectron) {
        unsubscribeElectron();
        unsubscribeElectron = undefined;
      }
    }
  });

  return {
    frameState: readonly(frameState),
  };
}
