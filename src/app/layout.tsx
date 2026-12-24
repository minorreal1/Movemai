import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "./globals.css";

const prompt = localFont({
  variable: "--font-prompt",
  src: [
    {path:"./fonts/Prompt-Regular.ttf",weight:"400",style:"normal"},
    {path:"./fonts/Prompt-SemiBold.ttf",weight:"600",style:"normal"},
    {path:"./fonts/Prompt-Bold.ttf",weight:"700",style:"normal"},
  ],
  preload:false,
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "MoveMAI · Sunbreak Park", template: "%s · MoveMAI" },
  description: "เลือกคู่หู สำรวจแผนที่ ทดลองภารกิจ เล่นเกม และค้นสนามกีฬาในขอนแก่นกับ MoveMAI",
  applicationName: "MoveMAI",
  appleWebApp: { capable: true, title: "MoveMAI", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#173e3c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${prompt.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AuthProvider>{children}</AuthProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
