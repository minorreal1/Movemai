import { describe, expect, it } from "vitest";
import { balance, earn, inviteText, normalizeProgress, plant, EMPTY_PROGRESS } from "../local-demo";
describe("anonymous progress", () => {
  it("normalizes unknown, duplicate and overdrawn state", () => {
    expect(normalizeProgress({earned:["q0","q0","bad"],plants:9,pet:"invalid"})).toEqual({earned:["q0"],plants:0,pet:"buffalo"});
    expect(normalizeProgress(null)).toEqual(EMPTY_PROGRESS);
  });
  it("only credits each unique task once, and plants never overdraft", () => {
    const one=earn(earn(EMPTY_PROGRESS,"q0"),"q0");
    expect(balance(one)).toBe(5);
    expect(plant(one)).toBe(one);
    const two=earn(one,"warm");
    const planted=plant(two);
    expect(planted.plants).toBe(1); expect(balance(planted)).toBe(0);
  });
  it("invite draft explicitly does not send or book", () => {
    expect(inviteText("แบดมินตัน","2027-01-10","16:00",4)).toContain("ยังไม่ได้ส่งหรือจองสนาม");
  });
});
