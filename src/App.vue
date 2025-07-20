<template>
  <router-view />
</template>

<script lang="ts">
import './App.scss'
import { DirectoryManager } from 'src/cores/player/managers/directory_manager'

export default {
  name: 'App',
  setup() {
    DirectoryManager.instance().createMissingFolders()

  }
}
</script>

