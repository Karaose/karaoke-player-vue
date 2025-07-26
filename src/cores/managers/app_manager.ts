import { App } from '@capacitor/app';
import { Platform } from 'quasar'

export class AppManager {
  static quitApp() {
     if (Platform.is.electron) {
        window.electronAPI?.quitApp();
      } else if (Platform.is.ios || Platform.is.android) {
        App.exitApp();
      }
  }
}
