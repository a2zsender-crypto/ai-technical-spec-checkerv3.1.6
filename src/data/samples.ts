import { DemoProduct } from '../types';

export const demoProducts: DemoProduct[] = [
  {
    id: 'prod-1',
    name: 'Máy tính bảng Galaxy Tab S10 FE 5G',
    model: 'Galaxy Tab S10 FE 5G',
    specs: [
      { stt: '1', category: 'Máy tính bảng', model: 'Galaxy Tab S10 FE 5G', specName: 'CPU', requiredSpec: '2.9GHz, 2.6GHz, 1.9 GHz, 8 nhân', builderSpec: '2.9GHz, 2.6GHz, 1.9GHz, 8 nhân' },
      { stt: '2', category: '', model: '', specName: 'Kích cỡ (Màn hình chính)', requiredSpec: '10.9"', builderSpec: '10.9" (277.0mm)' },
      { stt: '3', category: '', model: '', specName: 'Độ phân giải (Màn hình chính)', requiredSpec: '2304 x 1440 (WUXGA+), TFT, 16M', builderSpec: '2304 x 1440 (WUXGA+), TFT, 16M' },
      { stt: '4', category: '', model: '', specName: 'Camera chính - Độ phân giải', requiredSpec: '13.0 MP, Tự động lấy nét', builderSpec: '13.0 MP, Tự động lấy nét' },
      { stt: '5', category: '', model: '', specName: 'Camera trước - Độ phân giải', requiredSpec: '12.0 MP', builderSpec: '12.0 MP' },
      { stt: '6', category: '', model: '', specName: 'Độ Phân Giải Quay Video', requiredSpec: 'UHD 4K (3840 x 2160) @30fps', builderSpec: 'UHD 4K (3840 x 2160)@30fps' },
      { stt: '7', category: '', model: '', specName: 'Bộ nhớ đệm (GB)', requiredSpec: '8', builderSpec: '8' },
      { stt: '8', category: '', model: '', specName: 'Lưu trữ (GB)', requiredSpec: '128', builderSpec: '128' },
      { stt: '9', category: '', model: '', specName: 'Hỗ trợ thẻ nhớ ngoài', requiredSpec: 'MicroSD (lên đến 2TB)', builderSpec: 'MicroSD (lên đến 2TB)' },
      { stt: '10', category: '', model: '', specName: 'Loại khe Sim', requiredSpec: 'SIM 1 + e-SIM + MicroSD + 5G', builderSpec: 'SIM 1 + e-SIM + MicroSD + 5G' },
      { stt: '11', category: '', model: '', specName: 'Phiên bản USB', requiredSpec: 'USB 2.0', builderSpec: 'USB 2.0' },
      { stt: '12', category: '', model: '', specName: 'Công nghệ định vị', requiredSpec: 'GPS, Glonass, Beidou, Galileo, QZSS', builderSpec: 'GPS, Glonass, Beidou, Galileo, QZSS' },
      { stt: '13', category: '', model: '', specName: 'Earjack', requiredSpec: 'USB Type-C', builderSpec: 'USB Type-C' },
      { stt: '14', category: '', model: '', specName: 'Kết nối', requiredSpec: 'Wifi + Bluetooth', builderSpec: 'Wifi + Bluetooth' },
      { stt: '15', category: '', model: '', specName: 'Dung lượng pin (mAh, Typical)', requiredSpec: '8000', builderSpec: '8000' }
    ],
    catalogText: `SAMSUNG GALAXY TAB S10 FE 5G CATALOGUE / SPECIFICATION SHEET
Trang 1: Tổng quan thiết bị
- Tên thương mại: Galaxy Tab S10 FE & FE+
- Kiểu dáng: Máy tính bảng Kim loại Nguyên khối
- Hỗ trợ bút thông minh: S Pen đi kèm tăng năng suất, phản hồi nhanh nhạy.

Trang 5: Màn hình & Hiển thị
- Màn hình lớn khơi trí tưởng tượng: 10.9 inch (277.0mm) hiển thị sắc nét.
- Thiết kế viền mỏng: Khung viền 8.5mm thời thượng.
- Công nghệ màn hình: TFT LCD, hỗ trợ dải màu 16M (16 triệu màu).
- Độ phân giải: WUXGA+ 2304 x 1440 pixels tỉ lệ vàng cho làm việc chất lượng cao.
- Độ sáng cực đại: 600 nits tiêu chuẩn (đạt 800 nits trong Chế độ Độ sáng cao HBM ngoài trời), tích hợp công nghệ Vision Booster điều chỉnh ánh sáng trực diện.
- Tần số quét màn hình: 90Hz mượt mà giúp bảo vệ mắt, giảm ánh sáng xanh có hại.

Trang 8: Hiệu suất & Bộ xử lí
- Vi xử lý: Exynos 1580 tám nhân (8 Cores) đột phá năng suất.
- Tốc độ CPU: CPU cấu hình cao gồm các nhân 2.9GHz, 2.6GHz, 1.9GHz.
- Bộ nhớ đệm (RAM): 8 GB RAM đa nhiệm mượt mà.
- Lưu trữ (ROM): 128 GB bộ nhớ trong (Khả dụng thực tế 106.3 GB do dung lượng hệ điều hành).
- Mở rộng lưu trữ: Thiết kế khe cắm thẻ nhớ MicroSD thông minh, hỗ trợ tối đa lên đến 2TB.

Trang 11: Máy ảnh & Quay phim (Camera)
- Camera sau (Camera chính): Độ phân giải cao 13.0 Megapixel (13.0 MP) chuyên nghiệp.
- Tính năng Camera chính: Có hỗ trợ tự động lấy nét (Auto Focus) nhanh nhạy. Không hỗ trợ đèn Flash sau.
- Camera trước: Độ phân giải 12.0 Megapixel (12.0 MP) góc siêu rộng.
- Quay video: Độ phân giải quay video đạt chuẩn UHD 4K (3840 x 2160) ở tốc độ 30 khung hình/giây (@30fps).

Trang 12: Mạng & Kết nối ngoại vi
- Loại khe Sim: SIM Kép đa dụng bao gồm (SIM 1 + eSIM + MicroSD). Hỗ trợ chuẩn di động 5G cực cao.
- Kết nối không dây: Wi-Fi thế hệ mới (802.11a/b/g/n/ac/ax, băng tần kép 2.4GHz + 5GHz, HE80, MIMO, 1024-QAM).
- Bluetooth: Chuẩn Bluetooth v5.3 tốc độ cao, khả năng tầm xa ổn định.
- Hỗ trợ định vị vệ tinh GPS, Glonass, Beidou, Galileo, QZSS chuẩn xác.
- Đầu cắm USB: Phiên bản USB 2.0 giao diện truyền tải dữ liệu và sạc.
- Ngõ ra âm thanh (Earjack): Giao tiếp số qua cổng sạc USB Type-C phổ biến.

Trang 13: Pin & Trọng lượng & Kích thước
- Dung lượng pin (Typical): sạc an toàn Lithium-Polymer 8000 mAh tích hợp sạc nhanh 45W. Không thể tháo rời.
- Trọng lượng thiết bị: Chỉ mỏng nhẹ 500g lý tưởng cho di chuyển.
- Kích thước chi tiết (H x W x D): 165.8 x 254.3 x 6.0 mm.`
  },
  {
    id: 'prod-2',
    name: 'Máy tính chuyên dụng phòng họp FPT Elead T13100i',
    model: 'FPT Elead T13100i',
    specs: [
      { stt: '1', category: 'Máy tính họp chuyên dụng', model: 'T13100i', specName: 'Bộ vi xử lý', requiredSpec: 'Intel® Core™ i7 Bộ nhớ đệm 25M, lên đến 4,90 GHz', builderSpec: 'Intel® Core™ i7-12700, bộ nhớ đệm 25M, lên đến 4,90 GHz' },
      { stt: '2', category: '', model: '', specName: 'Bộ nhớ Ram', requiredSpec: '16GB (4 Khe cắm, Hỗ trợ tối đa 64GB)', builderSpec: '16GB (4 Khe cắm, Hỗ trợ tối đa 64GB)' },
      { stt: '3', category: '', model: '', specName: 'Ổ cứng', requiredSpec: 'SSD 512GB M.2 PCIe® NVMe', builderSpec: 'SSD 512GB M.2 PCIe® NVMe' },
      { stt: '4', category: '', model: '', specName: 'Bo mạch chủ', requiredSpec: 'Chipset Intel H610 Express LGA1700 S/p Intel Core i7 + i5 + i3, DIMM DDR 3200/3000/2933/2800/266MHz support Intel(R) XMP - Đồng bộ thương hiệu', builderSpec: 'Chipset Intel H610 Express LGA1700 S/p Intel Core i7 + i5 + i3, DIMM DDR 3200/3000/2933/2800/2666MHz support Intel(R) XMP - Đồng bộ thương hiệu' },
      { stt: '5', category: '', model: '', specName: 'Cổng kết nối', requiredSpec: '1 x PS/2 keyboard/mouse combo port; 1 x DisplayPort; 1 x HDMI port; 1 x DVI-D port; 1 x D-Sub Port; 1 x LAN (RJ-45) port; 2 x USB 3.2 Gen2 ports (1A1C at rear panel); 2 x USB 2.0 ports; 1 x COM port', builderSpec: '1 x PS/2 keyboard/mouse combo port; 1 x DisplayPort; 1 x HDMI port; 1 x DVI-D port; 1 x D-Sub Port; 1 x LAN (RJ-45) port; 2 x USB 3.2 Gen2 ports (1A1C at rear panel); 2 x USB 2.0 ports; 1 x COM port' },
      { stt: '6', category: '', model: '', specName: 'Màn hình máy tính', requiredSpec: 'Kích thước: 24.5", Độ phân giải 1920x1080@120Hz, Độ sáng 250cd/m2, Thời gian đáp ứng 1ms MPRT, Cổng kết nối 1xHDMI', builderSpec: 'FPT Elead Kích thước 24.5", Độ phân giải 1920 x 1080, Tần số quét 120Hz, Thời gian đáp ứng 1ms MPRT, Độ sáng 250cd/m2, Góc nhìn 178/178, Cổng kết nối 1xHDMI, Tỷ lệ tương phản động 50M:1' }
    ],
    catalogText: `FPT ELEAD T13100I - CATALOGUE THIẾT BỊ ĐỒNG BỘ THƯƠNG HIỆU VIỆT NAM
Sản xuất trên dây chuyền công nghiệp đạt chuẩn ISO 9001:2015, ISO 14001:2015.

Trang 1: Thông số CPU & Mainboard & Lưu trữ
- Model sản phẩm: FPT Elead T13100i (Máy tính đồng bộ chuyên dụng chất lượng cao).
- Bộ vi xử lý (CPU): Intel® Core™ i7-12700 cao cấp thế hệ 12, bộ nhớ đệm Smart Cache 25M, tốc độ tối đa lên đến 4,90 GHz.
- Bộ nhớ RAM: RAM dung lượng sẳn có 16GB (Cấu trúc 4 khe cắm cao cấp, Hỗ trợ mở rộng tối đa lên đến 64GB).
- Ổ cứng lưu trữ: Trang bị SSD siêu tốc dung lượng 512GB chuẩn giao tiếp M.2 PCIe® NVMe thế hệ mới.
- Bo mạch chủ chuyên dụng (Mainboard):
  + Chipset tích hợp: Intel H610 Express
  + Socket: LGA1700 tương thích tuyệt đối.
  + Hỗ trợ vi xử lý: Intel Core i7, i5, i3 đời cao.
  + Số khe cắm RAM: DIMM DDR hỗ trợ bus 3200/3000/2933/2800/2666MHz mạnh mẽ.
  + Công nghệ nổi bật: Hỗ trợ tự động Intel(R) XMP nhằm tối ưu hiệu năng tối đa.
  + Tính năng đặc chủng: Đồng bộ thương hiệu FPT Elead, tối ưu hóa hệ thống phòng họp.

Trang 2: Giao tiếp & Mở rộng
- Cổng kết nối ngoại vi (I/O Ports):
  + 1 x cổng combo bàn phím/chuột PS/2 truyền thống.
  + 1 x cổng xuất hình chất lượng cực cao DisplayPort.
  + 1 x cổng giao diện đa phương tiện HDMI port.
  + 1 x cổng DVI-D tiêu chuẩn.
  + 1 x cổng D-Sub (VGA) cho các thiết bị trình chiếu cũ hơn.
  + 1 x cổng mạng Gigabit LAN (RJ-45) tốc độ cao.
  + 2 x cổng USB 3.2 Gen2 siêu tốc (bao gồm 1 cổng Type-A và 1 cổng Type-C ở mặt trước/hoặc sau - thiết kế 1A1C chuyên biệt ở mặt sau).
  + 2 x cổng kết nối USB 2.0 tiêu chuẩn.
  + 1 x cổng nối tiếp COM port chuyên dụng điều khiển phòng họp.
- Khe cắm mở rộng:
  + 1 x PCI Express 4.0/3.0 x16 slot (hỗ trợ chế độ x16).
  + 2 x PCI Express 3.0 x16 slots (ở chế độ x1).
  + 1 x khe cắm PCI Core truyền thống.
  + Hỗ trợ bộ nhớ nâng cấp: 2 khe DDRam 5 + 2 khe DDRAM 4.

Trang 3: Thiết bị màn hình hiển thị (Monitor)
- Hãng sản xuất / Thương hiệu: FPT Elead cao cấp.
- Kích thước màn hình chính: Kích thước 24.5 inch (24.5').
- Độ phân giải tối đa: Full HD 1920 x 1080 pixels siêu sắc nét.
- Tần số quét hình hiển thị: 120Hz mượt mà, tần số phản ứng cực nhạy.
- Thời gian đáp ứng: Siêu nhanh chỉ 1ms MPRT giảm thiểu tối đa hiện tượng xé hình.
- Độ sáng màn hình: Đạt 250 cd/m2 cho hình ảnh sáng rõ trong mọi văn phòng.
- Góc nhìn cực rộng: Góc xem (ngang/dọc) đạt tiêu chuẩn 178°/178°.
- Giao diện kết nối màn hình: Tích hợp 1 x cổng HDMI chất lượng cao (Có kèm sẵn cáp HDMI zin đi theo máy).
- Tỷ lệ tương phản: Tương phản động siêu đại lên đến 50.000.000 : 1 (50M:1).`
  },
  {
    id: 'prod-3',
    name: 'Bộ chuyển mạch cấp nguồn và xử lý âm thanh Bosch DCNM-APS2',
    model: 'Bosch DCNM-APS2',
    specs: [
      { stt: '1', category: 'Thiết bị âm thanh', model: 'DCNM-APS2', specName: 'Điện áp đầu vào (VAC)', requiredSpec: '100VAC – 240VAC', builderSpec: '100VAC – 240VAC' },
      { stt: '2', category: '', model: '', specName: 'Tần số lưới điện', requiredSpec: '50 Hz;60 Hz', builderSpec: '50 Hz;60 Hz' },
      { stt: '3', category: '', model: '', specName: 'Công suất tiêu thụ (W)', requiredSpec: '≤ 530 W', builderSpec: '530 W' },
      { stt: '4', category: '', model: '', specName: 'Điện áp nguồn cho hệ thống (VDC)', requiredSpec: '48 VDC', builderSpec: '48 VDC' },
      { stt: '5', category: '', model: '', specName: 'Tổng công suất nguồn', requiredSpec: '3x 144 W + 15 W', builderSpec: '3x 144 W + 15 W' },
      { stt: '6', category: '', model: '', specName: 'Phản hồi tần số (Hz)', requiredSpec: '30 Hz - 20000 Hz', builderSpec: '30 Hz - 20000 Hz' },
      { stt: '7', category: '', model: '', specName: 'Tổng méo sóng hài + nhiễu (%)', requiredSpec: '≤ 0.10 %', builderSpec: '0.10 %' },
      { stt: '8', category: '', model: '', specName: 'Dải động tối đa (dB)', requiredSpec: '≤ 95 dB', builderSpec: '95 dB' },
      { stt: '9', category: '', model: '', specName: 'Đầu vào âm thanh (XLR)', requiredSpec: '-18 dBV (+6 dB / -18 dB)', builderSpec: '-18 dBV (+6 dB / -18 dB)' },
      { stt: '10', category: '', model: '', specName: 'Đầu ra âm thanh (XLR)', requiredSpec: '-18 dBV (+8 / -24 dB)', builderSpec: '-18 dBV (+8 / -24 dB)' }
    ],
    catalogText: `BOSCH DCNM-APS2 APPARATUS DATASHEET & TECHNICAL SPECIFICATIONS
Trang 1: Tổng quan và Tính năng cốt lõi
- Dòng sản phẩm: DICENTIS Conference System
- Chức năng chính: Bộ chuyển mạch tích hợp cấp nguồn, định tuyến âm thầm và xử lý âm thanh kỹ thuật số cao cấp.
- Bộ xử lý bổ sung: Tích hợp thiết bị chống phản hồi âm thanh thích ứng thông minh (Feedback suppression), Bộ khử âm vang chất lượng cao và Hai bộ Equalizer tham số 5 dải thông rộng.
- Hỗ trợ kết nối: Thiết lập cấu hình mạng LAN dễ dàng không cần cài đặt phức tạp, cơ chế OMNEO & tuân thủ hoàn hảo tiêu chuẩn Ethernet IEEE 802.3. Hỗ trợ dự phòng nóng thông qua cấu trúc nối tiếp liên hoàn.

Trang 2: Thông số phần cứng & Điện chất
- Nguồn cấp điện lưới đầu vào:
  + Dải điện áp định mức (VAC): Hoạt động ổn định từ 100 VAC đến 240 VAC tự động điều tần.
  + Tần số lưới điện: Tương thích 50 Hz và 60 Hz.
  + Công suất tiêu thụ định mức: 530 Watts (530 W) ở hiệu suất tối đa.
- Điện năng cung cấp ra hệ thống:
  + Hiệu điện thế ngõ ra hệ thống (VDC): Đạt chuẩn 48 VDC tinh sạch, ổn định.
  + Cách thức phân mạch tải nguồn: Cấu trúc tải gồm 3 ngõ ra độc lập công suất cao 144 W và 1 ngõ phụ 15 W bổ trợ (Tổng công suất nguồn đạt 3x 144 W + 15 W).

Trang 3: Tính năng Âm thanh & Truyền tải
- Khả năng méo tiếng & Độ ồn:
  + Phản hồi tần số (Dải tần đáp ứng): Từ cực trầm 30 Hz đến cực cao 20.000 Hz mượt mà.
  + Tổng méo dạng sóng hài cộng với nhiễu tạp âm (THD+N): Thấp ấn tượng chỉ ở mức 0.10% (đáp ứng hoàn hảo đòi hỏi khắt khe ≤ 0.10%).
  + Dải động tự nhiên (Dynamic Range): Đạt mức 95 dB.
  + Tỷ số S/N cách biệt lớn: Đầy hứa hẹn với chỉ số > 95 dB.
- Ngõ tín hiệu vào âm thanh (Input Audio Ports):
  + Cổng vào XLR cân bằng: 2 đường XLR âm ba chân cao cấp, phân tách điện độc lập. Mức nhận danh nghĩa đạt -18 dBV (Biên độ nén +6 dB / -18 dB).
  + Cổng vào Cinch (RCA) không cân bằng: 4 đường RCA tiêu chuẩn, cường độ danh nghĩa -30 dBV (+6 dB / -18 dB), dải nhận sẳn có tối đa lên tới +6 dBV.
- Ngõ tín hiệu ra âm thanh (Output Audio Ports):
  + Cổng ra XLR cân bằng: 2 đường XLR ba chân phân cách điện an toàn. Cường độ phát danh nghĩa đạt -18 dBV (Biên độ cho phép +8 / -24 dB). Cường độ cực đại +20 dBV.
  + Cổng ra Cinch (RCA) không cân bằng: 4 đường RCA, thông số danh nghĩa -30 dBV (+8 / -24 dB), ngõ ra tối đa cực lớn đạt +8 dBV.`
  }
];
