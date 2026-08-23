import { describe, expect, it } from 'vitest';
import { formatDate, formatDateLong, formatNumberInput, formatTime, formatTimeRange, formatVnd } from '@/lib/formatters';

describe('formatVnd', () => {
  it('định dạng số tiền với dấu phân cách nghìn và ký hiệu ₫', () => {
    expect(formatVnd(1234567)).toBe('1.234.567 ₫');
  });

  it('định dạng 0 thành "0 ₫"', () => {
    expect(formatVnd(0)).toBe('0 ₫');
  });

  it('không hiển thị số lẻ', () => {
    expect(formatVnd(1000000.75)).toBe('1.000.000 ₫');
  });
});

describe('formatNumberInput', () => {
  it('định dạng số với dấu chấm phân cách nghìn, không ký hiệu tiền', () => {
    expect(formatNumberInput(1234567)).toBe('1.234.567');
  });

  it('định dạng 0 thành "0"', () => {
    expect(formatNumberInput(0)).toBe('0');
  });

  it('không hiển thị số lẻ', () => {
    expect(formatNumberInput(1000000.75)).toBe('1.000.000');
  });
});

describe('formatDate', () => {
  it('định dạng chuỗi ISO YYYY-MM-DD thành DD/MM/YYYY', () => {
    expect(formatDate('2026-08-23')).toBe('23/08/2026');
  });

  it('chấp nhận Date object', () => {
    expect(formatDate(new Date(2026, 7, 23))).toBe('23/08/2026');
  });
});

describe('formatDateLong', () => {
  it('định dạng kèm thứ tiếng Việt', () => {
    expect(formatDateLong('2026-08-23')).toBe('Chủ nhật, 23/08/2026');
  });
});

describe('formatTime', () => {
  it('cắt bỏ giây khỏi chuỗi time HH:mm:ss', () => {
    expect(formatTime('14:30:00')).toBe('14:30');
  });

  it('giữ nguyên chuỗi đã ở dạng HH:mm', () => {
    expect(formatTime('14:30')).toBe('14:30');
  });
});

describe('formatTimeRange', () => {
  it('ghép start và end thành dải giờ', () => {
    expect(formatTimeRange('14:00:00', '15:30:00')).toBe('14:00 - 15:30');
  });
});
