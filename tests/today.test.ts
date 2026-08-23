import { describe, expect, it } from 'vitest';
import { dateIsoOffset, startOfWeekIso, todayIso } from '@/lib/today';

describe('todayIso', () => {
  it('trả về chuỗi đúng định dạng YYYY-MM-DD', () => {
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('dateIsoOffset', () => {
  it('offset 0 bằng hôm nay', () => {
    expect(dateIsoOffset(0)).toBe(todayIso());
  });

  it('đúng định dạng YYYY-MM-DD', () => {
    expect(dateIsoOffset(3)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dateIsoOffset(-1)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('cách nhau đúng số ngày lịch', () => {
    const diffDays = (a: string, b: string) =>
      Math.round((new Date(`${a}T00:00:00Z`).getTime() - new Date(`${b}T00:00:00Z`).getTime()) / 86400000);
    expect(diffDays(dateIsoOffset(1), dateIsoOffset(0))).toBe(1);
    expect(diffDays(dateIsoOffset(-2), dateIsoOffset(0))).toBe(-2);
  });
});

describe('startOfWeekIso', () => {
  it('trả về đúng định dạng YYYY-MM-DD', () => {
    expect(startOfWeekIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('luôn là thứ Hai (không trễ hơn hôm nay quá 6 ngày)', () => {
    const monday = new Date(`${startOfWeekIso()}T00:00:00Z`);
    const today = new Date(`${todayIso()}T00:00:00Z`);
    const diffDays = Math.round((today.getTime() - monday.getTime()) / 86400000);
    expect(diffDays).toBeGreaterThanOrEqual(0);
    expect(diffDays).toBeLessThan(7);
    // Thứ Hai: getUTCDay() === 1
    expect(monday.getUTCDay()).toBe(1);
  });
});
