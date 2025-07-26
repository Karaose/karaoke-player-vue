<template>
  <router-view />
</template>

<script lang="ts">
import './App.scss'
import { DirectoryManager } from 'src/cores/managers/directory_manager'
import { StatusBar } from '@capacitor/status-bar'
import { isPlatformPhone } from './cores/utils/util_platform'
import { SplashScreen } from '@capacitor/splash-screen'

export default {
  name: 'App',
  setup() {

    async function init() {
      if (isPlatformPhone()) {
        await SplashScreen.hide();
        await StatusBar.hide();
      }
      await DirectoryManager.instance().createMissingFolders()

    }
    init()

  }
}
</script>
