export default {
  title: {
    play_songs: "Chơi bài hát",
    edit_songs: "Chỉnh sửa bài hát",
    pitch_detector: "Phát hiện cao độ",
    settings: "Cài đặt",
    quit: "Thoát",
    credits: "Lập trình & phát triển bởi Từ Thiên Bảo (Wicky)"
  },
  edit_songs_dialog: {
    message: "Vui lòng truy cập trang web để sử dụng tính năng chỉnh sửa bài hát.",
    close: "Đóng",
  },
  settings: {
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
      tab: "Thư mục",
      backgrounds_path: "Đường dẫn background",
      songs_path: "Đường dẫn bài hát",
      select_folder: "Chọn thư mục",
    },
    lyrics: {
      red: "Đỏ",
      color_mode: "Kiểu nhập màu",
      custom_hex: "Mã hex tùy chỉnh",
      apply: "Áp dụng",
      hex_hint: "Trái/phải: chọn ký tự · Lên/xuống: đổi ký tự · Enter: áp dụng",
      invalid_hex: "Nhập mã màu hex gồm 3 hoặc 6 ký tự, ví dụ #ffffff.",
      green: "Xanh lá",
      blue: "Xanh dương",
      tab: "Lời hát",
      font_style: "Kiểu chữ",
      outlined_color: "Màu viền",
      filled_color: "Màu nền",
    },
  },
  player: {
    loading: "Đang tạo...",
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
      starting: "Đang khởi động microphone…",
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
      start: 'Chọn "Bắt đầu" và nhấn OK để phân tích cao độ giọng nói của bạn.',
      permission:
        "Đảm bảo microphone đã được kết nối và bạn đã cấp quyền truy cập.",
    },
    errors: {
      microphone_access:
        "Không thể truy cập microphone. Vui lòng kiểm tra lại quyền truy cập.",
    },
  },
};
