import { Notify } from "quasar";

export function showNotification(
  message: string,
  type:
    | "positive"
    | "negative"
    | "warning"
    | "info" = "info",
  position: "top" | "bottom" = "bottom",
  timeout: number = 3000,
) {
  Notify.create({
    message,
    type,
    position,
    timeout,
  });
}
