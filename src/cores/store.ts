import { LocalStorage } from "quasar";

export class Store {
  public static getStore(
    key: string,
  ): string | number | boolean | null {
    return LocalStorage.getItem(key);
  }

  public static setStore(
    key: string,
    value: string | number | boolean | null,
  ) {
    return LocalStorage.set(key, value);
  }

  public static removeStore(key: string) {
    return LocalStorage.remove(key);
  }
}
