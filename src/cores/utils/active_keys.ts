import { ref } from "vue";
import { remoteKey } from "./remote_key";

const activeKeys = ref<Set<string>>(new Set());

let initialized = false;

export function normalizeActiveKey(rawKey: string): string {
  if (rawKey === " " || rawKey === "Spacebar") {
    return "space";
  }

  return rawKey.toLowerCase();
}

function addActiveKey(event: KeyboardEvent) {
  const key = normalizeActiveKey(remoteKey(event));

  if (!key || activeKeys.value.has(key)) {
    return;
  }

  const next = new Set(activeKeys.value);
  next.add(key);
  activeKeys.value = next;
}

function removeActiveKey(event: KeyboardEvent) {
  const key = normalizeActiveKey(remoteKey(event));

  if (!key || !activeKeys.value.has(key)) {
    return;
  }

  const next = new Set(activeKeys.value);
  next.delete(key);
  activeKeys.value = next;
}

function clearActiveKeys() {
  if (activeKeys.value.size === 0) {
    return;
  }

  activeKeys.value = new Set();
}

export function ensureActiveKeyTracking() {
  if (initialized || typeof window === "undefined") {
    return;
  }

  initialized = true;

  window.addEventListener("keydown", addActiveKey, true);
  window.addEventListener("keyup", removeActiveKey, true);
  window.addEventListener("blur", clearActiveKeys);
}

export function useActiveKeys() {
  ensureActiveKeyTracking();

  return activeKeys;
}

ensureActiveKeyTracking();
