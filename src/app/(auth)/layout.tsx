import Link from "next/link";
import { GAME_CONFIG } from "@/config/game";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  if (!GAME_CONFIG.features.safePilot) return <main className="mx-auto max-w-md p-6"><h1 className="text-xl font-bold">ยังไม่เปิดรับสมัครหรือเข้าสู่ระบบ</h1><p className="my-4">เข้าโหมดสาธิตได้โดยไม่ต้องสร้างบัญชี</p><Link href="/" className="underline text-brand-800">กลับหน้า Movemai</Link></main>;
  return (
    <main className="safe-top mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-8">
      <Link href="/" className="mb-6 mt-4 flex items-center gap-2 self-start">
        <span aria-hidden className="text-3xl">🌏</span>
        <span className="text-2xl font-bold text-brand-800">Movemai</span>
      </Link>
      <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-brand-100">{children}</div>
      <p className="mt-6 text-center text-xs text-gray-500">
        ต้นแบบเพื่อการทดลอง ·{" "}
        <Link href="/privacy" className="underline">
          ความเป็นส่วนตัวและการใช้ตำแหน่ง
        </Link>
      </p>
    </main>
  );
}
