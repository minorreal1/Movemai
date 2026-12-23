import Link from "next/link";
export default function RegisterPage() {
  return <><h1 className="text-xl font-bold">ยังไม่เปิดรับสมัครทั่วไป</h1><p className="my-4">ผู้เข้าร่วมการทดลองต้องได้รับอนุมัติและบัญชีจากผู้ดูแลโครงการก่อน</p><Link href="/login" className="underline">เข้าสู่ระบบเมื่อได้รับบัญชีแล้ว</Link></>;
}
