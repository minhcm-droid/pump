import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hệ Thống Mô Phỏng 3D & Chẩn Đoán Sự Cố Bơm Công Nghiệp",
  description:
    "Mô phỏng trực quan nguyên lý hoạt động 3D, dòng chảy lưu chất và chẩn đoán khắc phục sự cố bơm ly tâm, bơm màng, bơm bánh răng và bơm pít-tông.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="dark">
      <body className="antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        {children}
      </body>
    </html>
  );
}
