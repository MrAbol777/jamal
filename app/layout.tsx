import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorker } from "@/components/pwa";

export const metadata: Metadata = {
  title: "حسابداری فروش نخ",
  description: "ثبت فروش و صدور فاکتور",
  robots: { index: false, follow: false },
  applicationName: "فروش نخ",
  appleWebApp: { capable: true, title: "فروش نخ", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e3a5f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // افزونه‌های مرورگر گاهی روی body ویژگی اضافه می‌کنند؛ هشدار hydration بی‌اثر است
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
