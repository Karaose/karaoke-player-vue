export default {
  title: {
    online_karaoke: "Karaoke trực tuyến",
    play_songs: "Chơi bài hát",
    get_more_songs: "Tải thêm bài hát",
    edit_songs: "Chỉnh sửa bài hát",
    pitch_detector: "Phát hiện cao độ",
    settings: "Cài đặt",
    quit: "Thoát",
    credits:
      "Lập trình & phát triển bởi Từ Thiên Bảo",
  },
  online_karaoke: {
    title: "Karaoke trực tuyến",
    menu: "Về menu",
    create_karaoke: "Tạo karaoke từ video này",
    creating_karaoke: "Đang tạo karaoke...",
    create_karaoke_done:
      "Đã tải {file} ({judgements} nốt chấm, {moods} tâm trạng, {bpm} BPM)",
    create_karaoke_failed: "Không thể tạo karaoke",
    create_karaoke_ready: "Đã sẵn sàng",
    downloading_ytdlp: "Đang tải yt-dlp...",
    step_download: "Tải âm thanh từ YouTube (yt-dlp)",
    step_analyze: "Phân tích tâm trạng (librosa) & cao độ (basic-pitch)",
    step_package: "Đóng gói tệp ZIP Karaose",
    retry: "Thử lại",
    download_ytdlp: "Tải yt-dlp mới nhất",
    ytdlp_downloaded: "Đã tải yt-dlp ({version}). Nhấn Thử lại để tạo!",
    close: "Đóng",
    search_label: "Tìm bài hát hoặc ca sĩ trên YouTube",
    search_placeholder: "Tên bài hát hoặc ca sĩ...",
    edit_search:
      "Nhấn OK hoặc Enter để nhập nội dung. Nhấn lần nữa để tìm kiếm.",
    search: "Tìm kiếm",
    searching: "Đang tìm kiếm...",
    search_settings: "Cài đặt tìm kiếm",
    configuration_required:
      "Mở cài đặt tìm kiếm để bật tìm kiếm trực tuyến.",
    quota_exceeded:
      "Đã đạt giới hạn tìm kiếm. Vui lòng thử lại sau.",
    key_rejected:
      "Cấu hình tìm kiếm chưa chính xác. Vui lòng kiểm tra cài đặt tìm kiếm.",
    invalid_json:
      "Không thể đọc kết quả tìm kiếm. Vui lòng kiểm tra cài đặt tìm kiếm.",
    search_timeout:
      "Tìm kiếm quá thời gian chờ. Vui lòng thử lại.",
    results: "Kết quả karaoke trên YouTube",
    results_for: "Kết quả karaoke cho \"{query}\"",
    play_video: "Phát {title}",
    opening: "Đang mở video YouTube...",
    no_results: "Không tìm thấy video karaoke",
    try_again: "Thử tìm bằng tên bài hát hoặc ca sĩ khác.",
    start_title: "Bạn muốn hát bài gì?",
    start_hint: "Tìm theo tên bài hát hoặc ca sĩ",
    search_failed:
      "Tìm kiếm thất bại. Kiểm tra kết nối hoặc cài đặt tìm kiếm.",
    play_failed:
      "Không thể phát video tại đây. Người đăng có thể đã tắt tính năng nhúng hoặc YouTube yêu cầu xác minh. Vui lòng chọn kết quả khác.",
    back_to_results: "Về kết quả",
    toggle_play: "Phát / tạm dừng",
    seek: "Tua",
    volume: "Âm lượng",
    seek_volume: "Trái/phải: tua - Lên/xuống: âm lượng",
    mute: "Bật / tắt tiếng",
    navigate: "Duyệt kết quả",
    choose: "Tìm / phát",
    playback_hint:
      "Nhấn Esc để trở lại kết quả từ màn hình phát.",
  },
  edit_songs_dialog: {
    message:
      "Vui lòng truy cập trang web để sử dụng tính năng chỉnh sửa bài hát.",
    close: "Đóng",
  },
  no_songs_dialog: {
    title: "Chưa có bài hát nào",
    message:
      "Không tìm thấy bài hát nào trong thư mục bài hát. Hãy mở Cài đặt > Thư mục và chọn thư mục chứa các bài hát karaoke của bạn để bắt đầu.",
    ok: "OK",
  },
  missing_numbers_dialog: {
    title: "Bài hát chưa có mã số",
    summary:
      "Tìm thấy {total} bài hát cần kiểm tra. Nhập mã số trực tiếp cho các bài chỉ thiếu mã số ({valid} bài có thể sửa).",
    category_missing_number: "Chỉ thiếu mã số (có thể nhập)",
    category_corrupt: "Cấu hình bị lỗi / không hợp lệ",
    placeholder: "----------",
    invalid_number: "Chỉ nhập số (1-10)",
    must_be_positive: "Phải lớn hơn 0",
    number_in_use: "Đã tồn tại",
    duplicate_number: "Trùng số",
    assign_and_play: "Lưu ({count}) & Chơi",
    play_anyway: "Vẫn chơi",
    cancel: "Hủy",
    reasons: {
      invalid_json: "JSON lỗi",
      invalid_config: "Cấu hình lỗi",
      missing_title: "Thiếu tên bài",
      missing_song_path: "Thiếu âm thanh",
      range_full: "Hết dải số",
    },
  },
  get_more_songs: {
    title: "Tải thêm bài hát",
    menu: "Về menu",
    empty_title: "Tải bài hát",
    empty_description:
      "Duyệt và tải thêm bài hát karaoke về thư viện của bạn tại đây.",
    search_placeholder: "Lọc theo tên bài, ca sĩ hoặc mã số...",
    navigate: "Di chuyển",
    select: "Chọn / tải về",
    search: "Tìm kiếm",
    refresh: "Làm mới danh sách",
    open_settings: "Cài đặt thư mục",
    missing_host_title: "Chưa nhập đường dẫn Host API",
    missing_host_description:
      "Chưa có đường dẫn Host API bài hát. Hãy mở Cài đặt > Thư mục và nhập đường dẫn Host API (ví dụ http://localhost:3000/api/v1/songs) để xem và tải bài hát.",
    loading: "Đang tải danh sách bài hát từ máy chủ...",
    load_failed_title: "Không thể tải danh sách bài hát",
    retry: "Thử lại",
    no_songs_title: "Chưa có bài hát nào",
    no_songs_description:
      "Host API không trả về bài hát nào.",
    no_matches_title: "Không tìm thấy bài hát phù hợp",
    no_matches_description:
      "Thử tìm với tên bài hát, ca sĩ hoặc mã số khác.",
    installed: "Đã cài",
    download: "Tải về",
    redownload: "Tải lại",
    downloading: "Đang cài đặt...",
    unavailable: "Không có gói tải",
    download_success:
      'Đã cài đặt "{title}" vào thư mục bài hát.',
    invalid_host_error:
      "Đường dẫn Host API không hợp lệ. Kiểm tra Cài đặt > Thư mục và nhập URL HTTP hoặc HTTPS hợp lệ.",
    missing_songs_dir_error:
      "Chưa thiết lập thư mục bài hát. Hãy mở Cài đặt > Thư mục và chọn thư mục bài hát trước khi tải về.",
    invalid_songs_dir_error:
      "Không thể truy cập thư mục bài hát đã cấu hình. Hãy mở Cài đặt > Thư mục và chọn thư mục bài hát hợp lệ.",
    missing_download_url_error:
      "Bài hát này không có tệp gói để tải về.",
    unsupported_platform_error:
      "Tính năng cài đặt bài hát chỉ hỗ trợ trên ứng dụng máy tính hoặc di động.",
    invalid_response_error:
      "Host API trả về định dạng dữ liệu không hợp lệ.",
    network_error:
      "Không thể kết nối đến Host API. Hãy kiểm tra đường dẫn và kết nối mạng.",
    install_failed_error:
      "Không thể tải xuống hoặc giải nén gói bài hát này.",
  },
  settings: {
    online: {
      tab: "Karaoke trực tuyến",
      provider: "Nguồn tìm kiếm",
      youtube: "YouTube Data API",
      json: "Địa chỉ JSON tùy chỉnh",
      karaoke_only: "Chỉ tìm video karaoke",
      karaoke_only_hint:
        "Khi bật, tự động thêm \"karaoke\" vào từ khóa tìm kiếm YouTube. Tắt để tìm toàn bộ video YouTube.",
      backend_url: "URL máy chủ (Tạo karaoke)",
      backend_url_hint:
        "Địa chỉ máy chủ karaose-be (vd: http://localhost:3000) dùng cho nút \"Tạo karaoke từ video này\".",
      api_key: "Khóa YouTube API",
      key_hint:
        "Kích hoạt YouTube Data API v3 cho khóa này. Khóa được lưu trên thiết bị và chỉ gửi đến API của Google khi tìm kiếm.",
      endpoint: "Địa chỉ tìm kiếm JSON",
      endpoint_hint:
        "Đặt {placeholder} trong đường dẫn hoặc tham số URL. Ứng dụng thay bằng nội dung tìm kiếm đã mã hóa URL. Nguồn phải cho phép CORS.",
      ignore_ssl: "Bỏ qua lỗi chứng chỉ SSL",
      ignore_ssl_hint:
        "Cho phép chứng chỉ HTTPS tự ký hoặc chưa xác minh cho địa chỉ JSON tùy chỉnh này (ứng dụng máy tính).",
      format_hint:
        "Trả về một mảng theo mẫu này. Tên và liên kết YouTube là bắt buộc; mô tả, ảnh, kênh và thời lượng là tùy chọn.",
      save: "Lưu cài đặt tìm kiếm",
      saved: "Đã lưu cài đặt tìm kiếm.",
      key_required: "Nhập khóa YouTube API.",
      placeholder_required:
        "Địa chỉ JSON phải chứa {placeholder}.",
      invalid_endpoint:
        "Nhập địa chỉ HTTP hoặc HTTPS hợp lệ có chỗ thay thế truy vấn trong đường dẫn hoặc tham số URL.",
    },
    on: "BẬT",
    off: "TẮT",
    remote: {
      navigate: "Di chuyển / điều chỉnh",
      select: "Chọn / thay đổi",
      back: "Quay lại",
    },
    close: "Đóng cài đặt",
    title: "Cài đặt",
    general: {
      tab: "Cài đặt chung",
      empty: "Không có cài đặt nào",
      judgement_visual: "Kiểu hiển thị chấm điểm",
      judgement_visual_1: "Kiểu 1 (Cuộn theo nhịp)",
      judgement_visual_2: "Kiểu 2 (Toàn bài hát)",
      judgement_visual_3: "Kiểu 3 (Quét từng đoạn)",
      judgement_visual_hint:
        "Kiểu 1 cuộn thanh cao độ cùng lời hát đồng bộ ở phía dưới. Kiểu 2 hiển thị tổng quan toàn bộ bài hát. Kiểu 3 cố định từng đoạn cao độ và cho thanh quét chạy qua trước khi chuyển đoạn kế tiếp.",
      hide_empty_queue: "Ẩn hàng chờ khi trống",
      hide_empty_queue_hint:
        "Tự động ẩn danh sách hàng chờ khi không có bài hát nào đang đợi.",
      show_fps: "Hiện bộ đếm FPS",
      show_fps_hint:
        "Hiển thị số khung hình mỗi giây (FPS) theo thời gian thực.",
      song_title_delay: "Thời gian tiêu đề trước đếm ngược",
      song_title_delay_hint:
        "Số giây hiện tiêu đề trước khi bắt đầu đếm ngược 3 giây (tổng thời gian tối thiểu trước lời đầu = cài đặt + 3 giây).",
    },
    sounds: {
      tab: "Âm thanh",
      homeMusic: "Kích hoạt nhạc trên trang chủ",
      waitingMusic: "Kích hoạt nhạc khi chờ",
      songVolume: "Âm lượng bài hát",
      pianoCueVolume: "Âm lượng nhắc nốt piano",
      pianoCueInstrument: "Nhạc cụ nhắc nốt piano",
      soundfont: "Soundfont",
    },
    locales: "Ngôn ngữ",
    language: "Chọn ngôn ngữ",
    "general.empty": "Hiện không có cài đặt nào",
    directories: {
      loaded_songs: "Số bài hát đã tải: {count}",
      counting_songs: "Đang đếm bài hát...",
      song_count_error: "Không thể quét thư mục bài hát.",
      home_music_path: "Thư mục nhạc menu",
      waiting_music_path: "Thư mục nhạc chờ",
      soundfonts_path: "Thư mục soundfont",
      loaded_files: "Tệp đã tải",
      save_to_scan: "Lưu để quét thư mục này.",
      folders_hint:
        "Chọn từng thư mục riêng biệt. Để trống nền, nhạc và soundfont để dùng bg, se và soundfonts trong dự án bài hát. Có thể chọn thư mục songs hoặc dự án chứa songs. Trên điện thoại, dùng đường dẫn tương đối trong bộ nhớ ngoài của ứng dụng. Nhấn Lưu để áp dụng.",
      reload: "Tải lại",
      automatic: "Tự động / Mặc định",
      no_files: "Không tìm thấy tệp được hỗ trợ.",
      background_files: "Nền trình phát (bg)",
      tab: "Thư mục",
      backgrounds_path: "Thư mục nền",
      songs_path: "Thư mục bài hát",
      select_folder: "Chọn thư mục",
      songs_hint:
        "Chọn thư mục bài hát hoặc thư mục nội dung chứa thư mục con songs. Để trống để dùng thư mục songs mặc định. Các thư mục bg, se và soundfonts được tải từ dự án này. Lưu rồi chọn Tải lại để áp dụng. Trên điện thoại, dùng đường dẫn tương đối trong bộ nhớ ngoài của ứng dụng.",
      save: "Lưu",
      reset: "Dùng mặc định",
      reset_confirm_title: 'Đặt lại "{target}"?',
      reset_confirm_message:
        "Xóa trường này và khôi phục về giá trị mặc định?",
      reset_cancel: "Hủy",
      reset_confirm: "Đặt lại",
      saved: "Đã lưu và tải lại các thư mục.",
      path_error:
        "Không thể truy cập thư mục. Hãy kiểm tra đường dẫn và quyền truy cập.",
      songs_host_api: "Đường dẫn Host API bài hát",
      songs_host_api_placeholder:
        "http://localhost:3000/api/v1/songs",
      songs_host_api_hint:
        "Nhập URL máy chủ Karaose hoặc endpoint /songs để lấy danh sách bài hát tải về trong mục Tải thêm bài hát.",
      songs_host_ignore_ssl: "Bỏ qua lỗi chứng chỉ SSL",
      songs_host_ignore_ssl_hint:
        "Cho phép chứng chỉ HTTPS tự ký hoặc chưa xác minh khi tải danh sách hoặc tải bài hát từ máy chủ này (ứng dụng máy tính).",
      songs_host_api_error:
        "Nhập URL HTTP hoặc HTTPS hợp lệ cho đường dẫn Host API bài hát.",
    },
    websocket: {
      tab: "WebSocket",
      enable: "Bật WebSocket",
      status: "Trạng thái",
      host: "IP / Máy chủ",
      port: "Cổng",
      endpoint: "Địa chỉ",
      save: "Lưu",
      saved: "Đã lưu cài đặt WebSocket.",
      reconnect: "Kết nối lại",
      test: "Gửi thử",
      test_sent: "Đã gửi gói thử nghiệm.",
      not_connected: "Chưa kết nối WebSocket.",
      connected: "Đã kết nối",
      connecting: "Đang kết nối...",
      disconnected: "Đã ngắt kết nối",
      error: "Lỗi",
      hint: "Gửi gói JSON cho song_queue, song_start, song_end, lyric_node, judgement_node và message_node khi bài hát cho phép WebSocket.",
    },
    lyrics: {
      countdown: "Đếm ngược",
      translation_background: "Nền lời dịch",
      red: "Đỏ",
      color_mode: "Kiểu nhập màu",
      custom_hex: "Mã hex tùy chỉnh",
      apply: "Áp dụng",
      hex_hint:
        "Trái/phải: chọn ký tự - Lên/xuống: đổi ký tự - Enter: áp dụng",
      invalid_hex:
        "Nhập mã màu hex gồm 3 hoặc 6 ký tự, ví dụ #ffffff.",
      green: "Xanh lá",
      blue: "Xanh dương",
      tab: "Lời hát",
      font_style: "Kiểu chữ",
      outlined_color: "Màu viền",
      filled_color: "Màu nền",
    },
  },
  player: {
    pause: "Tạm dừng bài hát",
    resume: "Tiếp tục bài hát",
    paused: "Đã tạm dừng",
    pitch_guide: {
      description:
        "Bộ phát hiện cao độ. Hoàn thành: {completion}%",
      completion: "Hoàn thành: {completion}%",
    },
    microphone_active: "Micro đang hoạt động",
    microphone_inactive:
      "Micro không khả dụng hoặc chưa hoạt động",
    finder: {
      search: "Tìm bài hát...",
      browse: "Duyệt bài hát / nút",
      pages: "Trang trước / sau (trong danh sách)",
      select: "Chọn / tìm / thêm bài",
      queue: "Thêm {title}",
      queued: "Đã thêm: {title}",
    },
    shortcuts: {
      controls: "Phím tắt trình phát",
      song_number: "Mã bài hát",
      queue_song: "Thêm bài hát",
      find_song: "Tìm bài hát",
      speed: "Tốc độ 1x / 3x",
      next_song: "Bài tiếp theo",
      lyrics: "Xem lời hát",
      seek_override: "Tua thời gian",
      judgement: "Hướng dẫn cao độ",
      piano_cue: "Nhắc nốt piano",
      mute: "Tắt nhạc",
      unmute: "Bật nhạc",
      exit: "Thoát",
    },
    muted: "Đã tắt nhạc",
    loading: "Đang tạo...",
    loading_queue: "Bài hát chờ tải: {count}",
    preparing_audio: "Đang chuẩn bị âm thanh…",
    select_song: "Chọn bài hát",
    numpad: {
      title: "Nhập mã bài hát",
      delete: "Xóa",
      ok: "OK",
      cancel: "Hủy",
      press: "Nhấn",
    },
    current_song: "Đang phát",
    queue: {
      in_queue: "Hàng chờ ({count})",
      song_no: "Mã bài",
      name: "Tên bài hát",
      empty: "Trống",
    },
    translation_dialog: {
      title: "Chọn bản dịch lời bài hát",
      none: "Không (Tắt)",
    },
    title: {
      artist: "Nghệ sĩ",
      charter: "Người tạo",
      lyricist: "Lời hát",
      unknown_artist: "Không có",
      unknown_charter: "Không có",
      unknown_lyricist: "Không có",
    },
    cooldown: "Bài hát đang chờ",
    seek: {
      title: "Điều chỉnh thời gian",
      close: "Đóng điều chỉnh thời gian",
      bar_label: "Thanh tua thời gian",
      hint: "← -5s hoặc → +5s. Esc để đóng. Tua lùi trừ điểm, tua tới bỏ qua nốt chưa đạt",
    },
    score_view: {
      score_result: "Kết Quả Điểm",
      rank_prefix: "Xếp hạng: ",
      messages: {
        perfect: "Hoàn hảo! Bạn thật tuyệt vời!",
        incredible: "Màn trình diễn đáng kinh ngạc!",
        outstanding: "Xuất sắc!",
        excellent: "Làm tốt lắm!",
        good: "Nỗ lực tốt!",
        keep_practicing: "Hãy tiếp tục luyện tập!",
        too_shy: "Bạn đang ngại hát?",
        try_again: "Thử lại nhé, bạn có thể làm tốt hơn!",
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
      label: "Điều chỉnh thời gian",
    },
  },
  quit_dialog: {
    title: "Bạn sẽ làm gì?",
    back_to_menu: "Quay về menu",
    cancel: "Hủy",
  },
  pitch_detector: {
    title: "Phát Hiện Cao Độ Giọng Nói",
    remote: {
      controls: "Điều khiển phát hiện cao độ",
      navigate: "Di chuyển giữa các nút",
      select: "Chọn / bắt đầu / dừng",
    },
    buttons: {
      starting: "Đang khởi động microphone...",
      back: "Quay lại",
      start: "Bắt đầu",
      stop: "Dừng",
    },
    display: {
      current_note: "Nốt hiện tại:",
      last_note: "Nốt cuối cùng:",
      no_note: "Không phát hiện nốt",
      octave: "Quãng tám:",
      na: "N/A",
      volume: "Âm lượng đầu vào:",
    },
    detune: {
      sharp: "cao",
      flat: "thấp",
    },
    instructions: {
      start:
        'Chọn "Bắt đầu" và nhấn OK để phân tích cao độ giọng nói của bạn.',
      permission:
        "Đảm bảo microphone đã được kết nối và bạn đã cấp quyền truy cập.",
    },
    errors: {
      microphone_access:
        "Không thể truy cập microphone. Vui lòng kiểm tra lại quyền truy cập.",
    },
  },
};
