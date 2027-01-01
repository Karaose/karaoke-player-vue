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
    create_karaoke: "Create karaoke from this",
    creating_karaoke: "Creating karaoke...",
    create_karaoke_done:
      "Downloaded {file} ({judgements} judgements, {moods} moods, {bpm} BPM)",
    create_karaoke_failed: "Failed to create karaoke",
    create_karaoke_ready: "Karaoke ready",
    downloading_ytdlp: "Downloading yt-dlp...",
    step_download: "Download audio from YouTube (yt-dlp)",
    step_analyze: "Analyze mood (librosa) & pitch (basic-pitch)",
    step_package: "Package Karaose song ZIP",
    retry: "Retry",
    download_ytdlp: "Download latest yt-dlp",
    ytdlp_downloaded: "Downloaded yt-dlp ({version}). Click Retry to generate!",
    close: "Close",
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
  missing_numbers_dialog: {
    title: "Songs missing numbers",
    summary:
      "Found {total} song(s) needing attention. Assign numbers directly for songs missing only a number ({valid} editable).",
    category_missing_number: "Missing song number",
    category_corrupt: "Corrupt or invalid config",
    placeholder: "----------",
    invalid_number: "Digits only (1-10)",
    must_be_positive: "Must be greater than 0",
    number_in_use: "Already used",
    duplicate_number: "Duplicate",
    assign_and_play: "Save ({count}) & Play",
    play_anyway: "Play anyway",
    cancel: "Cancel",
    reasons: {
      invalid_json: "Invalid JSON",
      invalid_config: "Invalid config",
      missing_title: "Missing title",
      missing_song_path: "Missing audio",
      range_full: "Number range full",
    },
  },
  get_more_songs: {
    title: "Get more songs",
    menu: "Back to menu",
    empty_title: "Song downloads",
    empty_description:
      "Browse and download karaoke songs to your library here.",
    search_placeholder: "Filter by title, artist, or number...",
    navigate: "Navigate",
    select: "Select / download",
    search: "Search",
    refresh: "Refresh list",
    open_settings: "Directory settings",
    missing_host_title: "Host API link required",
    missing_host_description:
      "No song host API link is configured. Open Settings > Directories and enter your host API link (for example http://localhost:3000/api/v1/songs) to browse and download songs.",
    loading: "Loading songs from host...",
    load_failed_title: "Could not load songs",
    retry: "Retry",
    no_songs_title: "No songs available",
    no_songs_description:
      "The host API returned an empty song list.",
    no_matches_title: "No matching songs",
    no_matches_description:
      "Try a different song title, artist, or number.",
    installed: "Installed",
    download: "Download",
    redownload: "Re-download",
    downloading: "Installing...",
    unavailable: "No package",
    download_success:
      'Installed "{title}" into your songs folder.',
    invalid_host_error:
      "The host API link is invalid. Check Settings > Directories and enter a valid HTTP or HTTPS URL.",
    missing_songs_dir_error:
      "No songs folder is configured. Open Settings > Directories and select your songs folder before downloading.",
    invalid_songs_dir_error:
      "The configured songs folder could not be accessed. Open Settings > Directories and select a valid songs folder.",
    missing_download_url_error:
      "This song does not have a downloadable package.",
    unsupported_platform_error:
      "Song installation is only supported on the desktop or mobile app.",
    invalid_response_error:
      "The host API returned an unexpected response format.",
    network_error:
      "Could not reach the host API. Check the URL and your network connection.",
    install_failed_error:
      "Failed to download or extract this song package.",
  },
  settings: {
    online: {
      tab: "Online Karaoke",
      provider: "Search provider",
      youtube: "YouTube Data API",
      json: "Custom JSON endpoint",
      karaoke_only: "Karaoke-only search",
      karaoke_only_hint:
        "When enabled, appends \"karaoke\" to YouTube searches. Turn off for full YouTube search.",
      backend_url: "Backend URL (Create Karaoke)",
      backend_url_hint:
        "Base URL of your karaose-be server (e.g. http://localhost:3000) used by \"Create karaoke from this\".",
      api_key: "YouTube API key",
      key_hint:
        "Enable YouTube Data API v3 for this key. It is stored on this device and sent only to Google's API when searching.",
      endpoint: "JSON search URL",
      endpoint_hint:
        "Include {placeholder} in the URL path or query. It is replaced with your URL-encoded search text. The endpoint must allow CORS.",
      ignore_ssl: "Ignore SSL certificate errors",
      ignore_ssl_hint:
        "Allow self-signed or unverified HTTPS certificates for this custom JSON endpoint (desktop app).",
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
      judgement_visual: "Judgement visual",
      judgement_visual_1: "Visual 1 (Scrolling piano roll)",
      judgement_visual_2: "Visual 2 (Full song overview)",
      judgement_visual_3: "Visual 3 (Paged scan bar)",
      judgement_visual_hint:
        "Visual 1 scrolls the piano roll with synced lyrics along the bottom. Visual 2 displays the full-song overview. Visual 3 snaps to each phrase chunk and sweeps the scan bar across it.",
      hide_empty_queue: "Hide queue when empty",
      hide_empty_queue_hint:
        "Automatically hides the song queue list when no songs are waiting in the queue.",
      show_fps: "Show FPS counter",
      show_fps_hint:
        "Displays the real-time frames-per-second counter overlay.",
      song_title_delay: "Title time before countdown",
      song_title_delay_hint:
        "Seconds shown for the title before the 3s countdown starts (total minimum lead time before first lyric = setting + 3s).",
    },
    sounds: {
      tab: "Sounds",
      empty: "No settings available at the moment",
      homeMusic: "Enable home music",
      waitingMusic: "Enable waiting music",
      songVolume: "Song volume",
      pianoCueVolume: "Piano cue volume",
      pianoCueInstrument: "Piano cue instrument",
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
        "Choose each folder independently. Blank background, music and soundfont fields use the songs project’s bg, se and soundfonts folders. Songs accepts a songs folder or a project containing songs. On mobile, use paths relative to external app storage. Press Save to apply.",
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
      reset_confirm_title: 'Reset "{target}"?',
      reset_confirm_message:
        "Clear this field and restore its default value?",
      reset_cancel: "Cancel",
      reset_confirm: "Reset",
      saved: "Folders saved and reloaded.",
      path_error:
        "Could not access this folder. Check the path and permissions.",
      select_folder: "Select folder",
      songs_host_api: "Songs host API link",
      songs_host_api_placeholder:
        "http://localhost:3000/api/v1/songs",
      songs_host_api_hint:
        "Enter your Karaose host URL or /songs endpoint to pull downloadable songs in Get more songs.",
      songs_host_ignore_ssl: "Ignore SSL certificate errors",
      songs_host_ignore_ssl_hint:
        "Allow self-signed or unverified HTTPS certificates when fetching or downloading songs from this host (desktop app).",
      songs_host_api_error:
        "Enter a valid HTTP or HTTPS URL for the songs host API link.",
    },
    websocket: {
      tab: "WebSocket",
      enable: "Enable WebSocket",
      status: "Status",
      host: "IP / Host",
      port: "Port",
      endpoint: "Endpoint",
      save: "Save",
      saved: "WebSocket settings saved.",
      reconnect: "Reconnect",
      test: "Send test",
      test_sent: "Test packet sent.",
      not_connected: "WebSocket is not connected.",
      connected: "Connected",
      connecting: "Connecting...",
      disconnected: "Disconnected",
      error: "Error",
      hint: "Sends JSON packets for song_queue, song_start, song_end, lyric_node, judgement_node, and message_node events when a chart allows WebSocket.",
    },
    lyrics: {
      countdown: "Countdown",
      translation_background: "Translation background",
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
      seek_override: "Seek time",
      judgement: "Pitch guide",
      piano_cue: "Piano cue",
      mute: "Mute music",
      unmute: "Unmute music",
      exit: "Exit",
    },
    muted: "Muted",
    loading: "Loading...",
    loading_queue: "Queued songs: {count}",
    preparing_audio: "Preparing audio…",
    select_song: "Select song",
    numpad: {
      title: "Song number",
      delete: "Del",
      ok: "OK",
      cancel: "Cancel",
      press: "Press",
    },
    current_song: "Current song",
    queue: {
      in_queue: "In queue ({count})",
      song_no: "Song no.",
      name: "Name",
      empty: "Empty",
    },
    translation_dialog: {
      title: "Select lyric translation",
      none: "None (Disable)",
    },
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
    seek: {
      title: "Time override",
      close: "Close time override",
      bar_label: "Seek song time",
      hint: "← -5s or → +5s. Esc to close. Backward descores, forward skips unactivated judgements",
    },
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
    time_override: {
      label: "Time override",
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
