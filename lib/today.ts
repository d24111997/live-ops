/** 'YYYY-MM-DD' hôm nay theo Asia/Ho_Chi_Minh. */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** 'YYYY-MM-DD' của ngày cách hôm nay n ngày (theo Asia/Ho_Chi_Minh). */
export function dateIsoOffset(offsetDays: number): string {
  const now = new Date();
  // Cộng offset bằng ngày lịch VN: dùng UTC+7 giờ địa phương
  const shifted = new Date(now.getTime() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(shifted);
}
