/** Anonymous, local-only game progress. No real activity validation or personal data. */
export const rewardKeys = ["q0", "q1", "q2", "warm", "warm-single", "break", "step", "march"] as const;
export type RewardKey = typeof rewardKeys[number];
export const pets = ["buffalo", "elephant", "cat"] as const;
export type Pet = typeof pets[number];
export type Progress = { earned: RewardKey[]; plants: number; pet: Pet };
export const EMPTY_PROGRESS: Progress = { earned: [], plants: 0, pet: "buffalo" };
export const PLANT_COST = 10;
export const MAX_PLANTS = 4;
export const hasReward = (p: Progress, id: RewardKey) => p.earned.includes(id);
export const balance = (p: Progress) => p.earned.length * 5 - p.plants * PLANT_COST;

export function normalizeProgress(value: unknown): Progress {
  if (!value || typeof value !== "object") return { ...EMPTY_PROGRESS, earned: [] };
  const v = value as Partial<Progress>;
  const earned = Array.isArray(v.earned) ? rewardKeys.filter(k => v.earned?.includes(k)) : [];
  const plants = Math.min(MAX_PLANTS, Math.floor(earned.length * 5 / PLANT_COST), Number.isInteger(v.plants) ? Math.max(0, v.plants!) : 0);
  const pet = pets.includes(v.pet as Pet) ? v.pet! : "buffalo";
  return { earned, plants, pet };
}
export function earn(p: Progress, id: RewardKey): Progress {
  return hasReward(p, id) ? p : { ...p, earned: [...p.earned, id] };
}
export function plant(p: Progress): Progress {
  return balance(p) >= PLANT_COST && p.plants < MAX_PLANTS ? { ...p, plants: p.plants + 1 } : p;
}
export function inviteText(activity: string, date: string, time: string, seats: number): string {
  return `ชวนเพื่อนทำกิจกรรม ${activity}\nวันที่ ${date} เวลา ${time} น.\nจำนวนผู้ร่วมกิจกรรม ${seats} คน\nโปรดตกลงสถานที่ที่ปลอดภัยและได้รับอนุญาตกันเอง ไม่ต้องแชร์ตำแหน่งส่วนตัว\n(ข้อความเชิญที่ร่างจาก Movemai ยังไม่ได้ส่งหรือจองสนาม)`;
}
