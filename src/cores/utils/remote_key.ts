export function remoteKey(event: Pick<KeyboardEvent, "key" | "keyCode">): string {
  const aliases: Record<string, string> = {
    Up: "ArrowUp",
    Down: "ArrowDown",
    Left: "ArrowLeft",
    Right: "ArrowRight",
    DPAD_UP: "ArrowUp",
    DPAD_DOWN: "ArrowDown",
    DPAD_LEFT: "ArrowLeft",
    DPAD_RIGHT: "ArrowRight",
    DpadUp: "ArrowUp",
    DpadDown: "ArrowDown",
    DpadLeft: "ArrowLeft",
    DpadRight: "ArrowRight",
    Accept: "Enter",
    Select: "Enter",
    OK: "Enter",
    DPAD_CENTER: "Enter",
    DpadCenter: "Enter",
    Back: "Escape",
    BrowserBack: "Escape",
    GoBack: "Escape",
    PlayPause: "MediaPlayPause",
    Pause: "MediaPause",
    Play: "MediaPlay",
  };

  if (aliases[event.key]) {
    return aliases[event.key];
  }

  if (
    [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Enter",
      "Escape",
      "Tab",
      "Backspace",
    ].includes(event.key)
  )
    return event.key;
  const browserCodes: Record<number, string> = {
    37: "ArrowLeft",
    38: "ArrowUp",
    39: "ArrowRight",
    40: "ArrowDown",
    13: "Enter",
    27: "Escape",
    4: "Escape",
    461: "Escape",
    10009: "Escape",
    179: "MediaPlayPause",
  };

  if (browserCodes[event.keyCode]) {
    return browserCodes[event.keyCode];
  }

  if (!event.key || event.key === "Unidentified") {
    const androidCodes: Record<number, string> = {
      19: "ArrowUp",
      20: "ArrowDown",
      21: "ArrowLeft",
      22: "ArrowRight",
      23: "Enter",
      66: "Enter",
      160: "Enter",
      85: "MediaPlayPause",
      126: "MediaPlay",
      127: "MediaPause",
    };
    return androidCodes[event.keyCode] ?? event.key;
  }
  return event.key;
}
