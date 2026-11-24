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
    results_for: "Kết quả karaoke cho “{query}”",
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
  get_more_songs: {
    title: "Tải thêm bài hát",
    menu: "Về menu",
    empty_title: "Tải bài hát",
    empty_description:
      "Duyệt và tải thêm bài hát karaoke về thư viện của bạn tại đây.",
  },
  settings: {
    online: {
      tab: "Karaoke trực tuyến",
      provider: "Nguồn tìm kiếm",
      youtube: "YouTube Data API",
      json: "Địa chỉ JSON tùy chỉnh",
      api_key: "Khóa YouTube API",
      key_hint:
        "Kích hoạt YouTube Data API v3 cho khóa này. Khóa được lưu trên thiết bị và chỉ gửi đến API của Google khi tìm kiếm.",
      endpoint: "Địa chỉ tìm kiếm JSON",
      endpoint_hint:
        "Đặt {placeholder} trong đường dẫn hoặc tham số URL. Ứng dụng thay bằng nội dung tìm kiếm đã mã hóa URL. Nguồn phải cho phép CORS.",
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
    },
    sounds: {
      tab: "Âm thanh",
      homeMusic: "Kích hoạt nhạc trên trang chủ",
      waitingMusic: "Kích hoạt nhạc khi chờ",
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
        "Chọn từng thư mục riêng biệt. Để trống nền, nhạc và soundfont để dùng bg, se và soundfonts trong dự án bài hát. Có thể chọn thư mục songs hoặc dự án chứa songs. Trên điện thoại, dùng đường dẫn tương đối trong bộ nhớ ngoài của ứng dụng. Lưu rồi chọn Tải lại để áp dụng.",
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
      saved: "Đã lưu các thư mục. Chọn Tải lại để áp dụng.",
      path_error:
        "Không thể truy cập thư mục. Hãy kiểm tra đường dẫn và quyền truy cập.",
    },
    lyrics: {
      countdown: "Đếm ngược",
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
      judgement: "Hướng dẫn cao độ",
      exit: "Thoát",
    },
    loading: "Đang tạo...",
    loading_queue: "Bài hát chờ tải: {count}",
    preparing_audio: "Đang chuẩn bị âm thanh…",
    select_song: "Chọn bài hát",
    current_song: "Đang phát",
    title: {
      artist: "Nghệ sĩ",
      charter: "Người tạo",
      lyricist: "Lời hát",
      unknown_artist: "Không có",
      unknown_charter: "Không có",
      unknown_lyricist: "Không có",
    },
    cooldown: "Bài hát đang chờ",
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
