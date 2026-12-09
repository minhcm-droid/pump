# Hệ Thống Mô Phỏng 3D & Chẩn Đoán Sự Cố Bơm Công Nghiệp

Ứng dụng web mô phỏng 3D tương tác (WebGL / Three.js) trực quan hóa cấu tạo mặt cắt, chuyển động cơ khí, dòng chảy lưu chất và chẩn đoán sự cố cho 4 dòng bơm công nghiệp:
1. **Bơm Ly Tâm (Centrifugal Pump - P-101A):** Vận hành chuẩn, Xâm thực (Cavitation), Rò rỉ phớt cơ khí (Mechanical Seal Failure).
2. **Bơm Màng Khí Nén (AODD Pump - P-202):** Vận hành chuẩn, Rách màng bơm (Torn Diaphragm), Kẹt bi van một chiều (Jammed Check Ball).
3. **Bơm Bánh Răng (External Gear Pump - P-305):** Vận hành chuẩn, Trượt lưu lượng nội do mòn đỉnh răng (Internal Slip), Quá tải độ nhớt (High Viscosity Overload).
4. **Bơm Pít-tông (Reciprocating Piston Pump - P-401):** Vận hành chuẩn, Mất áp bình giảm chấn xung / Thủy kích (Water Hammer), Rò rỉ cụm chèn kín (Packing Leak).

## Hướng dẫn chạy cục bộ & Deploy lên Vercel

### 1. Chạy thử trên máy tính (Local)
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:3000`.

### 2. Đẩy lên GitHub
```bash
git init
git add .
git commit -m "feat: 3D industrial pump simulator and troubleshooting HMI"
git branch -M main
git remote add origin https://github.com/<username>/<ten-repo>.git
git push -u origin main
```

### 3. Deploy lên Vercel
- Truy cập [vercel.com](https://vercel.com) -> **Add New Project** -> Import repository từ GitHub.
- Giữ nguyên cấu hình mặc định (**Framework Preset: Next.js**) -> Nhấn **Deploy**.
