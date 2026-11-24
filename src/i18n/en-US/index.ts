export default {
  title: {
    play_songs: "Play songs",
    online_karaoke: "Online Karaoke",
    get_more_songs: "Get more songs",
    edit_songs: "Edit songs",
    pitch_detector: "Pitch detector",
    settings: "Settings",
    quit: "Quit",
    credits: "Made with care by Tu Thien Bao",
  },
  online_karaoke: {
    title: "Online Karaoke",
    menu: "Back to menu",
    search_label: "Search songs or artists on YouTube",
    search_placeholder: "Song title or artist...",
    edit_search:
      "Press OK or Enter to edit your search. Press again to search.",
    search: "Search",
    searching: "Searching...",
    search_settings: "Search settings",
    configuration_required:
      "Open search settings to enable online search.",
    quota_exceeded:
      "The search limit has been reached. Please try again later.",
    key_rejected:
      "Search is not configured correctly. Please review search settings.",
    invalid_json:
      "The search service returned unreadable results. Please review search settings.",
    search_timeout:
      "The search timed out. Please try again.",
    results: "YouTube karaoke results",
    results_for: 'Karaoke results for "{query}"',
    play_video: "Play {title}",
    opening: "Opening YouTube playback...",
    no_results: "No karaoke videos found",
    try_again: "Try a different song title or artist.",
    start_title: "What would you like to sing?",
    start_hint: "Search by song or artist",
    search_failed:
      "Search failed. Check your connection or review search settings.",
    play_failed:
      "This video could not be played here. The uploader may have disabled embedding, or YouTube may require verification. Please try another result.",
    back_to_results: "Back to results",
    toggle_play: "Play / pause",
    seek: "Seek",
    volume: "Volume",
    seek_volume: "Left/right: seek - Up/down: volume",
    mute: "Mute / unmute",
    navigate: "Browse results",
    choose: "Search / play",
    playback_hint: "Esc returns from playback to results.",
  },
  edit_songs_dialog: {
    message:
      "Please visit the website to access the song editor.",
    close: "Close",
  },
  no_songs_dialog: {
    title: "No song inserted",
    message:
      "No songs were found in your songs folder. Open Settings > Directories and select a folder containing your karaoke songs to get started.",
    ok: "OK",
  },
  get_more_songs: {
    title: "Get more songs",
    menu: "Back to menu",
    empty_title: "Song downloads",
    empty_description:
      "Browse and download karaoke songs to your library here.",
  },
  settings: {
    online: {
      tab: "Online Karaoke",
      provider: "Search provider",
      youtube: "YouTube Data API",
      json: "Custom JSON endpoint",
      api_key: "YouTube API key",
      key_hint:
        "Enable YouTube Data API v3 for this key. It is stored on this device and sent only to Google's API when searching.",
      endpoint: "JSON search URL",
      endpoint_hint:
        "Include {placeholder} in the URL path or query. It is replaced with your URL-encoded search text. The endpoint must allow CORS.",
      format_hint:
        "Return an array in this format. Title and a YouTube link are required; description, thumbnail, channel, and duration are optional.",
      save: "Save search settings",
      saved: "Search settings saved.",
      key_required: "Enter a YouTube API key.",
      placeholder_required:
        "The JSON URL must contain {placeholder}.",
      invalid_endpoint:
        "Enter a valid HTTP or HTTPS endpoint with the query placeholder in its path or query string.",
    },
    on: "ON",
    off: "OFF",
    remote: {
      navigate: "Navigate / adjust",
      select: "Select / change",
      back: "Back",
    },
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
      loaded_songs: "Songs loaded: {count}",
      counting_songs: "Counting songs...",
      song_count_error: "Could not scan the songs folder.",
      home_music_path: "Home music folder",
      waiting_music_path: "Waiting music folder",
      soundfonts_path: "Soundfonts folder",
      loaded_files: "Loaded files",
      save_to_scan: "Save to scan this folder.",
      folders_hint:
        "Choose each folder independently. Blank background, music and soundfont fields use the songs project’s bg, se and soundfonts folders. Songs accepts a songs folder or a project containing songs. On mobile, use paths relative to external app storage. Save, then Reload to apply.",
      reload: "Reload",
      automatic: "Automatic / Default",
      no_files: "No supported files found.",
      background_files: "Player background (bg)",
      tab: "Directories",
      backgrounds_path: "Background folder",
      songs_path: "Songs folder",
      songs_hint:
        "Choose your songs folder, or a content folder containing a songs subfolder. Leave blank for the default songs folder. The bg, se and soundfonts folders are loaded from this project. Save changes, then press Reload to apply. On mobile, use a path relative to external app storage.",
      save: "Save",
      reset: "Use default",
      saved:
        "Folders saved. Press Reload to apply the changes.",
      path_error:
        "Could not access this folder. Check the path and permissions.",
      select_folder: "Select folder",
    },
    lyrics: {
      countdown: "Countdown",
      red: "Red",
      color_mode: "Color input mode",
      custom_hex: "Custom hex",
      apply: "Apply",
      hex_hint:
        "Left/right: choose digit - Up/down: change digit - Enter: apply",
      invalid_hex:
        "Enter a 3- or 6-digit hex color, e.g. #ffffff.",
      green: "Green",
      blue: "Blue",
      tab: "Lyrics",
      font_style: "Font style",
      outlined_color: "Outlined color",
      filled_color: "Filled color",
    },
  },
  player: {
    pause: "Pause song",
    resume: "Resume song",
    paused: "Paused",
    pitch_guide: {
      description:
        "Pitch detector. Completion: {completion}%",
      completion: "Completion: {completion}%",
    },
    microphone_active: "Microphone active",
    microphone_inactive:
      "Microphone unavailable or inactive",
    finder: {
      search: "Search songs...",
      browse: "Browse songs / controls",
      pages: "Previous / next page (in list)",
      select: "Select / search / queue",
      queue: "Queue {title}",
      queued: "Queued: {title}",
    },
    shortcuts: {
      controls: "Player keyboard shortcuts",
      song_number: "Song number",
      queue_song: "Queue song",
      find_song: "Find song",
      speed: "Speed 1x / 3x",
      next_song: "Next song",
      lyrics: "View lyrics",
      judgement: "Pitch guide",
      exit: "Exit",
    },
    loading: "Loading...",
    loading_queue: "Queued songs: {count}",
    preparing_audio: "Preparing audio…",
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
      starting: "Starting microphone...",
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
      start:
        'Select "Start Detection" and press OK to begin analyzing your voice pitch.',
      permission:
        "Make sure your microphone is connected and you've granted permission.",
    },
    errors: {
      microphone_access:
        "Could not access microphone. Please ensure you have granted permission.",
    },
  },
};
