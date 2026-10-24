export default {
  title: {
    play_songs: "Play songs",
    edit_songs: "Edit songs",
    pitch_detector: "Pitch detector",
    settings: "Settings",
    quit: "Quit",
    credits: "Made with care by Tu Thien Bao (Wicky)"
  },
  edit_songs_dialog: {
    message: "Please visit the website to access the song editor.",
    close: "Close",
  },
  settings: {
    close: "Close settings",
    title: "Settings",
    general: {
      tab: "General",
      empty: "No settings available at the moment",
    },
    sounds: {
      tab: "Sounds",
      empty: "No settings available at the moment",
      homeMusic: "Enable home music",
      waitingMusic: "Enable waiting music",
      soundfont: "Soundfont",
    },
    locales: "Language",
    language: "Select Language",
    "general.empty": "No settings available at the moment",
    directories: {
      tab: "Directories",
      backgrounds_path: "Background path",
      songs_path: "Song path",
      select_folder: "Select folder",
    },
    lyrics: {
      tab: "Lyrics",
      font_style: "Font style",
      outlined_color: "Outlined color",
      filled_color: "Filled color",
    },
  },
  player: {
    loading: "Loading...",
    select_song: "Select song",
    current_song: "Current song",
    title: {
      artist: "Artist",
      charter: "Charter",
      lyricist: "Lyricist",
      unknown_title: "Unknown title",
      unknown_artist: "Unknown artist",
      unknown_charter: "Unknown charter",
      unknown_lyricist: "Unknown lyricist",
    },
    cooldown: "Song is on cooldown, please wait.",
    score_view: {
      score_result: "Score Result",
      rank_prefix: "Rank: ",
      messages: {
        perfect: "Perfect! You are amazing!",
        incredible: "Incredible performance!",
        outstanding: "Outstanding work!",
        excellent: "Excellent job!",
        good: "Good effort!",
        keep_practicing: "Keep practicing!",
        too_shy: "Too shy?",
        try_again: "Try again, you can do better!",
      },
      ranks: {
        S: "S",
        A: "A",
        B: "B",
        C: "C",
        D: "D",
      },
    },
  },
  quit_dialog: {
    title: "What do you want to do?",
    back_to_menu: "Back to menu",
    cancel: "Cancel",
  },
  pitch_detector: {
    title: "Voice Pitch Detector",
    remote: {
      controls: "Pitch detector controls",
      navigate: "Move between controls",
      select: "Select / start / stop",
    },
    buttons: {
      starting: "Starting microphone…",
      back: "Back",
      start: "Start Detection",
      stop: "Stop Detection",
    },
    display: {
      current_note: "Current note:",
      last_note: "Last detected note:",
      no_note: "No note detected",
      octave: "Octave:",
      na: "N/A",
      volume: "Input volume:",
    },
    detune: {
      sharp: "sharp",
      flat: "flat",
    },
    instructions: {
      start: 'Select "Start Detection" and press OK to begin analyzing your voice pitch.',
      permission:
        "Make sure your microphone is connected and you've granted permission.",
    },
    errors: {
      microphone_access:
        "Could not access microphone. Please ensure you have granted permission.",
    },
  },
};
