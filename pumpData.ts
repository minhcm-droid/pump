export type PumpType = "centrifugal" | "aodd" | "gear" | "piston";

export type CameraPreset = "overview" | "cutaway" | "seal_valve";

export interface TelemetrySpec {
  pSuc: number;
  pSucJitter: number;
  pDis: number;
  pDisJitter: number;
  flow: number;
  flowJitter: number;
  temp: number;
  tempJitter: number;
  vib: number;
  vibJitter: number;
}

export interface PumpModeConfig {
  id: string;
  name: string;
  shortLabel: string;
  severity: "normal" | "warning" | "critical";
  alarmTag: string;
  telemetry: TelemetrySpec;
  symptoms: string[];
  rootCauses: string[];
  remediationSteps: string[];
  fixActionLabel: string;
  fixResultText: string;
}

export interface CalloutPoint {
  id: string;
  label: string;
  sublabel: string;
  position: [number, number, number];
}

export interface PumpDefinition {
  id: PumpType;
  tag: string;
  name: string;
  englishName: string;
  principle: string;
  fluidMedium: string;
  designSpec: string;
  modes: PumpModeConfig[];
  callouts: CalloutPoint[];
}

export const PUMP_DATA: Record<PumpType, PumpDefinition> = {
  centrifugal: {
    id: "centrifugal",
    tag: "P-101A",
    name: "Bơm Ly Tâm",
    englishName: "Centrifugal Pump",
    principle: "Động năng cánh công tác → Áp năng buồng xoắn ốc (Volute)",
    fluidMedium: "Nước công nghệ / Hydrocarbon nhẹ",
    designSpec: "Q = 120 m³/h | H = 45 m | N = 2950 RPM",
    callouts: [
      {
        id: "impeller",
        label: "Cánh công tác (Impeller)",
        sublabel: "Vùng tâm hút (Suction Eye)",
        position: [0.1, 1.45, 0.45],
      },
      {
        id: "seal",
        label: "Phớt cơ khí (API Plan 11)",
        sublabel: "Cụm làm kín cổ trục",
        position: [-0.95, 1.55, 0.2],
      },
      {
        id: "discharge",
        label: "Họng đẩy (Discharge)",
        sublabel: "Áp suất đẩy đầu ra",
        position: [0.85, 2.55, 0],
      },
    ],
    modes: [
      {
        id: "normal",
        name: "Vận hành bình thường (Normal)",
        shortLabel: "Bình thường",
        severity: "normal",
        alarmTag: "NORMAL - RUNNING",
        telemetry: {
          pSuc: 1.2,
          pSucJitter: 0.03,
          pDis: 4.5,
          pDisJitter: 0.05,
          flow: 120.0,
          flowJitter: 0.8,
          temp: 48.0,
          tempJitter: 0.4,
          vib: 1.8,
          vibJitter: 0.1,
        },
        symptoms: [
          "Dòng lưu chất màu xanh đi vào tâm cánh bơm êm, không tạo bọt khí.",
          "Áp suất đẩy ổn định ở 4.5 bar, độ rung gối đỡ dưới ngưỡng 2.3 mm/s.",
          "Dòng rửa phớt cơ khí (API Plan 11) duy trì nhiệt độ mặt chà ở mức an toàn.",
        ],
        rootCauses: [
          "Áp suất hút thực dụng (NPSHa) lớn hơn áp suất hút yêu cầu (NPSHr).",
          "Lưới lọc đầu hút thông thoáng, van hút mở 100%, hệ thống phớt kín hoàn toàn.",
        ],
        remediationSteps: [
          "Tiếp tục giám sát thông số dòng điện động cơ, áp suất đầu đẩy và nhiệt độ ổ bi định kỳ.",
          "Kiểm tra mức dầu bôi trơn qua kính thăm và trạng thái bình làm mát phớt.",
        ],
        fixActionLabel: "Hệ thống đang ổn định",
        fixResultText: "Bơm ly tâm P-101A đang vận hành ở điểm hiệu suất tối ưu (BEP).",
      },
      {
        id: "cavitation",
        name: "Sự cố Xâm thực (Cavitation)",
        shortLabel: "Xâm thực",
        severity: "critical",
        alarmTag: "PAL-101 / VAH-101 (CAVITATION)",
        telemetry: {
          pSuc: 0.15,
          pSucJitter: 0.08,
          pDis: 1.8,
          pDisJitter: 0.45,
          flow: 62.0,
          flowJitter: 6.5,
          temp: 58.0,
          tempJitter: 1.2,
          vib: 8.5,
          vibJitter: 1.4,
        },
        symptoms: [
          "Phát ra tiếng ồn lạo xạo như sỏi đá va đập liên tục bên trong buồng bơm.",
          "Bọt khí màu đỏ/cam hình thành tại tâm hút cánh bơm và nổ vỡ gây xung kích.",
          "Áp suất đẩy sụt giảm mạnh (còn ~1.8 bar) và dao động dữ dội, độ rung vượt 8.5 mm/s.",
        ],
        rootCauses: [
          "Áp suất hút thực dụng (NPSHa) thấp hơn yêu cầu (NPSHr) khiến chất lỏng hóa hơi ngay cửa hút.",
          "Tắc nghẽn phin lọc chữ Y đầu hút (Y-Strainer) hoặc van hút mở chưa hết hành trình.",
          "Nhiệt độ lưu chất đầu vào tăng cao làm tăng áp suất hơi bão hòa.",
        ],
        remediationSteps: [
          "Kiểm tra và vệ sinh ngay lưới lọc đầu hút (Y-Strainer) để loại bỏ cặn bẩn.",
          "Mở hoàn toàn van chặn đường hút và kiểm tra mức chất lỏng bồn chứa đầu nguồn.",
          "Tiết lưu nhẹ van đẩy để giảm lưu lượng tạm thời hoặc hạ nhiệt độ lưu chất cấp.",
        ],
        fixActionLabel: "Vệ sinh lọc hút & Mở hoàn toàn van hút",
        fixResultText:
          "Đã làm sạch phin lọc đầu hút và khôi phục NPSHa: bọt khí xâm thực biến mất, áp suất đẩy ổn định lại 4.5 bar.",
      },
      {
        id: "seal_leak",
        name: "Rò rỉ phớt cơ khí (Mechanical Seal Failure)",
        shortLabel: "Rò rỉ phớt",
        severity: "warning",
        alarmTag: "TAH-101 / SEAL LEAKAGE",
        telemetry: {
          pSuc: 1.2,
          pSucJitter: 0.04,
          pDis: 4.1,
          pDisJitter: 0.12,
          flow: 112.0,
          flowJitter: 1.5,
          temp: 94.0,
          tempJitter: 2.1,
          vib: 4.2,
          vibJitter: 0.4,
        },
        symptoms: [
          "Chất lỏng rò rỉ thành giọt màu đỏ/cam tại cổ trục ngay vị trí hộp phớt cơ khí.",
          "Vòng mặt chà phớt nóng đỏ do ma sát khô, nhiệt độ cụm phớt tăng vọt lên >90°C.",
          "Áp suất hoặc mức chất lỏng trong bình làm mát phớt (Seal Pot) thay đổi bất thường.",
        ],
        rootCauses: [
          "Bơm chạy khô (Dry Running) hoặc tắc đường ống rửa làm mát phớt (Seal Flush Line).",
          "Lệch tâm trục bơm - động cơ (Misalignment) làm kênh bề mặt tiếp xúc Carbon / SiC.",
          "Cặn rắn lọt vào khe hở mặt chà gây xước rỗ bề mặt làm kín.",
        ],
        remediationSteps: [
          "Kiểm tra và thông tắc đường cấp dung dịch rửa/làm mát phớt (API Plan 11/52).",
          "Nếu rò rỉ vượt ngưỡng an toàn: dừng bơm, cô lập van hút/đẩy và xả áp buồng bơm.",
          "Cân chỉnh đồng tâm trục bằng laser và thay thế bộ phớt cơ khí mới.",
        ],
        fixActionLabel: "Cấp lại dòng rửa phớt & Thay cụm phớt mới",
        fixResultText:
          "Đã khôi phục dòng rửa làm mát phớt và thay thế mặt chà mới: nhiệt độ giảm về 48°C, hết rò rỉ cổ trục.",
      },
    ],
  },

  aodd: {
    id: "aodd",
    tag: "P-202",
    name: "Bơm Màng Khí Nén",
    englishName: "AODD Pump",
    principle: "Chuyển động tịnh tiến qua lại của cặp màng đàn hồi nhờ khí nén",
    fluidMedium: "Hóa chất ăn mòn / Bùn lỏng có hạt rắn",
    designSpec: "Q = 18.5 m³/h | P_air = 4.5 bar | Vật liệu PTFE",
    callouts: [
      {
        id: "air_valve",
        label: "Van chia khí trung tâm",
        sublabel: "Khí nén cấp & Cổng giảm âm",
        position: [0, 2.2, 0],
      },
      {
        id: "diaphragm_left",
        label: "Màng bơm trái (PTFE)",
        sublabel: "Buồng chứa lưu chất A",
        position: [-1.15, 1.5, 0.4],
      },
      {
        id: "check_ball",
        label: "Cụm van bi một chiều",
        sublabel: "Bi hút dưới / Bi đẩy trên",
        position: [-1.15, 0.72, 0.3],
      },
    ],
    modes: [
      {
        id: "normal",
        name: "Vận hành bình thường (Normal)",
        shortLabel: "Bình thường",
        severity: "normal",
        alarmTag: "NORMAL - CYCLING",
        telemetry: {
          pSuc: 0.4,
          pSucJitter: 0.04,
          pDis: 3.8,
          pDisJitter: 0.15,
          flow: 18.5,
          flowJitter: 0.6,
          temp: 36.0,
          tempJitter: 0.3,
          vib: 2.1,
          vibJitter: 0.2,
        },
        symptoms: [
          "Cặp màng trái/phải co giãn luân phiên nhịp nhàng theo chu kỳ cấp khí nén màu vàng.",
          "4 viên bi van một chiều (2 bi hút dưới, 2 bi đẩy trên) đóng mở đồng bộ, không hồi lưu.",
          "Lưu chất màu xanh được đẩy lên ống góp đầu ra đều đặn.",
        ],
        rootCauses: [
          "Khí nén cấp sạch, khô, áp suất ổn định; màng PTFE và bi van kín khít.",
        ],
        remediationSteps: [
          "Kiểm tra định kỳ bộ lọc tách ẩm - châm dầu khí nén (FRL) và tình trạng giảm âm xả khí.",
        ],
        fixActionLabel: "Hệ thống đang ổn định",
        fixResultText: "Bơm màng P-202 đang hoạt động luân phiên ổn định.",
      },
      {
        id: "torn_diaphragm",
        name: "Rách màng bơm (Torn Diaphragm)",
        shortLabel: "Rách màng",
        severity: "critical",
        alarmTag: "FAL-202 / DIAPHRAGM RUPTURE",
        telemetry: {
          pSuc: 0.0,
          pSucJitter: 0.02,
          pDis: 0.3,
          pDisJitter: 0.1,
          flow: 1.2,
          flowJitter: 0.4,
          temp: 41.0,
          tempJitter: 0.5,
          vib: 6.4,
          vibJitter: 0.9,
        },
        symptoms: [
          "Lưu chất công nghệ rò rỉ xuyên qua màng trái (tô đỏ) tràn vào khoang khí nén trung tâm.",
          "Chất lỏng phun ra từ cổng xả khí / bộ giảm âm (Muffler) trên đỉnh bơm.",
          "Bơm đập nhịp nhanh bất thường nhưng lưu lượng đầu đẩy tụt về gần 0 m³/h.",
        ],
        rootCauses: [
          "Màng bơm mỏi vật liệu sau số chu kỳ làm việc dài hoặc quá áp đường đẩy.",
          "Hóa chất ăn mòn sai vật liệu màng hoặc vật sắc nhọn kẹt trong buồng bơm.",
        ],
        remediationSteps: [
          "Ngắt nguồn khí nén cấp cho bơm ngay lập tức để tránh phát tán hóa chất qua cổng xả khí.",
          "Đóng van cô lập đường hút và đường đẩy, xả áp buồng bơm an toàn.",
          "Tháo nắp buồng bơm, thay mới đồng bộ cả cặp màng bơm và vệ sinh van chia khí.",
        ],
        fixActionLabel: "Thay cặp màng PTFE mới & Vệ sinh khoang khí",
        fixResultText:
          "Đã thay thế màng bơm mới và làm sạch buồng chia khí: chấm dứt rò rỉ qua muffler, khôi phục lưu lượng 18.5 m³/h.",
      },
      {
        id: "jammed_ball",
        name: "Kẹt bi van một chiều (Jammed Check Ball)",
        shortLabel: "Kẹt bi van",
        severity: "warning",
        alarmTag: "PAL-202 / CHECK VALVE FAULT",
        telemetry: {
          pSuc: 0.2,
          pSucJitter: 0.06,
          pDis: 1.4,
          pDisJitter: 0.35,
          flow: 6.8,
          flowJitter: 1.4,
          temp: 39.0,
          tempJitter: 0.4,
          vib: 5.1,
          vibJitter: 0.7,
        },
        symptoms: [
          "Bi van hút dưới bên trái bị kẹt treo ở vị trí mở (cảnh báo đỏ) do cặn rắn chèn dưới đế bi.",
          "Lưu chất trong buồng trái bị đẩy ngược trở lại đường hút thay vì đi lên đường đẩy.",
          "Lưu lượng đầu ra giảm hơn 60%, kim đồng hồ áp suất dao động mạnh.",
        ],
        rootCauses: [
          "Cặn rắn kích thước lớn hoặc sợi rác lọt vào lồng bi van một chiều.",
          "Đế bi (Valve Seat) bị xói mòn hoặc biến dạng do hóa chất/nhiệt độ.",
        ],
        remediationSteps: [
          "Cô lập khí nén và khóa van hút/đẩy của bơm.",
          "Tháo cụm ống góp (Manifold) dưới và trên để lấy vật cản kẹt tại lồng bi.",
          "Kiểm tra độ tròn của bi và độ kín đế bi; thay thế nếu có vết rỗ sâu.",
        ],
        fixActionLabel: "Vệ sinh cụm van bi & Loại bỏ cặn kẹt",
        fixResultText:
          "Đã làm sạch lồng bi van một chiều: bi đóng kín hoàn toàn ở kỳ nén, khôi phục áp suất đẩy 3.8 bar.",
      },
    ],
  },

  gear: {
    id: "gear",
    tag: "P-305",
    name: "Bơm Bánh Răng",
    englishName: "External Gear Pump",
    principle: "Thể tích dương: Vận chuyển lưu chất nhớt theo khe hở chân răng quanh vỏ",
    fluidMedium: "Dầu bôi trơn / Polymer lỏng / Nhựa đường",
    designSpec: "Q = 24.0 m³/h | P_max = 12 bar | Độ nhớt 150 cSt",
    callouts: [
      {
        id: "gears",
        label: "Cặp bánh răng ăn khớp ngoài",
        sublabel: "Bánh chủ động & Bị động",
        position: [0, 1.5, 0.45],
      },
      {
        id: "tip_clearance",
        label: "Khe hở đỉnh răng - vỏ bơm",
        sublabel: "Vùng làm kín áp lực cao",
        position: [0, 2.38, 0.25],
      },
      {
        id: "heating_jacket",
        label: "Áo gia nhiệt (Heating Jacket)",
        sublabel: "Duy trì độ nhớt lưu chất",
        position: [0, 0.55, 0.3],
      },
    ],
    modes: [
      {
        id: "normal",
        name: "Vận hành bình thường (Normal)",
        shortLabel: "Bình thường",
        severity: "normal",
        alarmTag: "NORMAL - HIGH PRESSURE",
        telemetry: {
          pSuc: 0.8,
          pSucJitter: 0.02,
          pDis: 8.0,
          pDisJitter: 0.06,
          flow: 24.0,
          flowJitter: 0.2,
          temp: 65.0,
          tempJitter: 0.3,
          vib: 1.5,
          vibJitter: 0.08,
        },
        symptoms: [
          "Hai bánh răng quay ngược chiều nhau ăn khớp chính xác, đưa dòng dầu hổ phách đi sát vách vỏ.",
          "Áp suất đẩy đạt ổn định 8.0 bar, dòng lưu chất hầu như không có xung động.",
          "Áo gia nhiệt duy trì nhiệt độ dầu ở 65°C giúp độ nhớt nằm trong dải thiết kế.",
        ],
        rootCauses: [
          "Khe hở đỉnh răng và khe hở mặt bích nằm trong dung sai chuẩn (<0.08 mm).",
        ],
        remediationSteps: [
          "Theo dõi chênh áp qua lọc hút và duy trì hơi/dầu gia nhiệt vỏ bơm ổn định.",
        ],
        fixActionLabel: "Hệ thống đang ổn định",
        fixResultText: "Bơm bánh răng P-305 đang vận hành ổn định ở áp suất 8.0 bar.",
      },
      {
        id: "internal_slip",
        name: "Trượt lưu lượng nội do mòn đỉnh răng (Internal Slip)",
        shortLabel: "Trượt lưu lượng",
        severity: "warning",
        alarmTag: "FAL-305 / INTERNAL SLIP",
        telemetry: {
          pSuc: 0.7,
          pSucJitter: 0.03,
          pDis: 3.2,
          pDisJitter: 0.15,
          flow: 10.5,
          flowJitter: 0.5,
          temp: 78.0,
          tempJitter: 0.8,
          vib: 3.9,
          vibJitter: 0.3,
        },
        symptoms: [
          "Đỉnh răng và vùng ăn khớp phát sáng đỏ thể hiện khe hở bị mài mòn vượt giới hạn.",
          "Các hạt lưu chất màu đỏ rò rỉ ngược chiều (Internal Slip) từ khoang đẩy áp cao về khoang hút.",
          "Áp suất đẩy tụt từ 8.0 bar xuống còn 3.2 bar, nhiệt độ vỏ bơm tăng do ma sát dòng chảy nội.",
        ],
        rootCauses: [
          "Mài mòn cơ học lâu ngày tại đỉnh răng, mặt bên bánh răng hoặc bạc lót trục.",
          "Lưu chất lẫn hạt rắn mài mòn hoặc bơm chạy ở áp suất chênh lệch quá cao.",
        ],
        remediationSteps: [
          "Dừng bơm, tháo nắp buồng bơm và dùng thước lá đo kiểm khe hở đỉnh răng & khe hở dọc trục.",
          "Thay thế cặp bánh răng mới và bộ bạc lót trục (Bushings) nếu khe hở vượt dung sai.",
          "Kiểm tra và hiệu chỉnh lại lò xo van an toàn tích hợp trên nắp bơm.",
        ],
        fixActionLabel: "Thay cặp bánh răng mới & Hiệu chỉnh khe hở",
        fixResultText:
          "Đã thay cặp bánh răng chuẩn dung sai: triệt tiêu dòng trượt nội, áp suất đẩy khôi phục về 8.0 bar.",
      },
      {
        id: "viscosity_overload",
        name: "Quá tải độ nhớt / Kẹt cứng (High Viscosity Overload)",
        shortLabel: "Quá tải độ nhớt",
        severity: "critical",
        alarmTag: "IAH-305 / HIGH VISCOSITY TRIP",
        telemetry: {
          pSuc: -0.45,
          pSucJitter: 0.05,
          pDis: 9.6,
          pDisJitter: 0.3,
          flow: 14.0,
          flowJitter: 0.9,
          temp: 92.0,
          tempJitter: 1.5,
          vib: 7.2,
          vibJitter: 0.8,
        },
        symptoms: [
          "Tốc độ quay bánh răng chậm lại rõ rệt, bề mặt răng chịu ứng suất nhiệt đỏ cam.",
          "Áp suất đầu hút tụt sâu xuống vùng chân không (-0.45 bar) do dầu đặc không kịp điền đầy rãnh răng.",
          "Dòng điện động cơ tăng cao sát ngưỡng ngắt bảo vệ quá tải (Overload Trip).",
        ],
        rootCauses: [
          "Mất gia nhiệt áo bơm (Steam/Hot Oil Tracing) khiến lưu chất nguội đặc hoặc bán đông đặc.",
          "Vận hành bơm ở tốc độ vòng quay (RPM) quá cao so với độ nhớt thực tế của lưu chất.",
        ],
        remediationSteps: [
          "Cấp lại nguồn gia nhiệt (hơi nước / dầu tải nhiệt) cho áo bơm để hạ độ nhớt lưu chất về mức thiết kế.",
          "Giảm tần số biến tần (VFD) để hạ tốc độ vòng quay của bơm khi khởi động lưu chất độ nhớt cao.",
          "Vệ sinh lưới lọc thô đầu hút để giảm tổn thất áp suất đường ống hút.",
        ],
        fixActionLabel: "Cấp gia nhiệt áo bơm & Hạ độ nhớt lưu chất",
        fixResultText:
          "Đã kích hoạt áo gia nhiệt đưa dầu về 65°C: tốc độ quay bánh răng bình thường, dòng động cơ an toàn.",
      },
    ],
  },

  piston: {
    id: "piston",
    tag: "P-401",
    name: "Bơm Pít-tông",
    englishName: "Reciprocating Piston Pump",
    principle: "Thể tích dương áp cao: Cơ cấu trục khuỷu - thanh truyền đẩy pít-tông tịnh tiến",
    fluidMedium: "Nước cấp lò hơi / Dung dịch định lượng áp suất cao",
    designSpec: "Q = 15.0 m³/h | P_dis = 18.0 bar | Hành trình 120 mm",
    callouts: [
      {
        id: "dampener",
        label: "Bình giảm chấn xung (N₂ Dampener)",
        sublabel: "Túi khí Nitơ hấp thụ xung áp",
        position: [1.3, 2.75, 0],
      },
      {
        id: "stuffing_box",
        label: "Hộp chèn kín (Stuffing Box)",
        sublabel: "Cụm tết chèn làm kín cần pít-tông",
        position: [-0.42, 1.5, 0.35],
      },
      {
        id: "valves",
        label: "Cụm van hút & van đẩy lò xo",
        sublabel: "Đầu xi-lanh áp lực cao",
        position: [1.05, 1.5, 0.35],
      },
    ],
    modes: [
      {
        id: "normal",
        name: "Vận hành bình thường (Normal)",
        shortLabel: "Bình thường",
        severity: "normal",
        alarmTag: "NORMAL - DAMPENED FLOW",
        telemetry: {
          pSuc: 1.5,
          pSucJitter: 0.03,
          pDis: 18.0,
          pDisJitter: 0.12,
          flow: 15.0,
          flowJitter: 0.25,
          temp: 52.0,
          tempJitter: 0.3,
          vib: 2.2,
          vibJitter: 0.15,
        },
        symptoms: [
          "Túi khí Nitơ bên trong bình giảm chấn co giãn nhịp nhàng theo từng hành trình đẩy của pít-tông.",
          "Dòng lưu chất đầu ra liên tục, êm ái ở áp suất 18.0 bar, đường ống không rung lắc.",
          "Cụm hộp chèn kín (Packing) khô ráo, chỉ rò rỉ vi lượng làm mát đúng tiêu chuẩn.",
        ],
        rootCauses: [
          "Áp suất khí nạp Nitơ bình giảm chấn đạt chuẩn (60% – 70% áp suất làm việc).",
          "Van hút/đẩy đóng mở dứt khoát và dây tết chèn được ép lực đều.",
        ],
        remediationSteps: [
          "Kiểm tra định kỳ áp suất nạp bình giảm chấn và độ kín cụm van đầu xi-lanh.",
        ],
        fixActionLabel: "Hệ thống đang ổn định",
        fixResultText: "Bơm pít-tông P-401 đang vận hành áp suất cao ổn định ở 18.0 bar.",
      },
      {
        id: "water_hammer",
        name: "Mất áp bình giảm chấn / Thủy kích (Deflated Dampener)",
        shortLabel: "Xung áp thủy kích",
        severity: "critical",
        alarmTag: "PAH-401 / VAH-401 (PULSATION)",
        telemetry: {
          pSuc: 1.3,
          pSucJitter: 0.12,
          pDis: 24.5,
          pDisJitter: 4.8,
          flow: 13.8,
          flowJitter: 3.2,
          temp: 61.0,
          tempJitter: 0.9,
          vib: 11.4,
          vibJitter: 2.3,
        },
        symptoms: [
          "Túi khí bên trong bình giảm chấn xẹp lép (cảnh báo đỏ), mất hoàn toàn khả năng hấp thụ xung.",
          "Sóng xung áp màu đỏ lan truyền dữ dội theo từng nhịp pít-tông làm rung lắc mạnh ống đẩy.",
          "Kim áp kế đầu đẩy giật biên độ lớn (từ 14 bar vọt lên >24 bar), độ rung vượt 11 mm/s.",
        ],
        rootCauses: [
          "Bình giảm chấn xung (Pulsation Dampener) bị xì mất khí Nitơ nạp ban đầu hoặc thủng túi khí (Bladder).",
          "Giá đỡ kẹp đường ống đẩy bị lỏng sau thời gian dài chịu dao động.",
        ],
        remediationSteps: [
          "Cô lập bình giảm chấn, kiểm tra áp suất khí nạp bằng bộ nạp chuyên dụng.",
          "Nếu thủng túi khí: thay mới túi khí (Bladder) và nạp lại khí Nitơ sạch ở mức 65% P_dis (~11.7 bar).",
          "Siết chặt toàn bộ kẹp đỡ ống (Pipe Supports) trên tuyến đường đẩy.",
        ],
        fixActionLabel: "Thay túi khí & Nạp lại Nitơ bình giảm chấn (65% P_dis)",
        fixResultText:
          "Đã nạp lại khí Nitơ bình giảm chấn đạt 11.7 bar: sóng xung áp được triệt tiêu, đường ống hết rung.",
      },
      {
        id: "packing_leak",
        name: "Rò rỉ cụm chèn kín (Packing Leak)",
        shortLabel: "Rò rỉ hộp chèn",
        severity: "warning",
        alarmTag: "LA-401 / STUFFING BOX LEAK",
        telemetry: {
          pSuc: 1.5,
          pSucJitter: 0.04,
          pDis: 15.2,
          pDisJitter: 0.35,
          flow: 12.4,
          flowJitter: 0.6,
          temp: 74.0,
          tempJitter: 1.4,
          vib: 3.6,
          vibJitter: 0.3,
        },
        symptoms: [
          "Lưu chất phun/nhỏ giọt liên tục từ hộp chèn kín (Stuffing Box) dọc theo cần pít-tông.",
          "Nhiệt độ cụm hộp chèn tăng cao lên 74°C do ma sát hoặc dây chèn chai cứng.",
          "Áp suất đẩy thực tế giảm nhẹ do thất thoát lưu lượng qua cổ trục.",
        ],
        rootCauses: [
          "Các vòng dây tết chèn (Gland Packing) bị mòn, chai cứng hoặc lắp lệch mối nối.",
          "Bề mặt cần pít-tông bị xước dọc làm rách vật liệu làm kín.",
          "Đai ốc mặt bích ép chèn bị nới lỏng do rung động.",
        ],
        remediationSteps: [
          "Siết đều hai đai ốc mặt bích ép chèn từng nấc nhỏ (1/6 vòng) để kiểm soát độ rò rỉ.",
          "Lưu ý không siết quá chặt gây cháy dây chèn và xước trục pít-tông.",
          "Nếu đã hết hành trình siết: dừng bơm, xả áp và thay bộ vòng tết chèn mới (cắt góc 45°, xếp so le 90°).",
        ],
        fixActionLabel: "Siết cân bằng mặt bích & Thay bộ vòng tết chèn",
        fixResultText:
          "Đã thay mới bộ vòng tết chèn và căn chỉnh lực ép: chấm dứt rò rỉ tại hộp chèn, áp suất đạt lại 18.0 bar.",
      },
    ],
  },
};
