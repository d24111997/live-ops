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

/** 'YYYY-MM-DD' của thứ Hai đầu tuần (tuần hiện tại, theo Asia/Ho_Chi_Minh). */
export function startOfWeekIso(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value) - 1; // 0-based
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  const local = new Date(year, month, day); // ngày lịch VN
  const dayOfWeek = local.getDay(); // 0 = CN, 1 = T2 ...
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  local.setDate(local.getDate() - diffToMonday);
  const y = local.getFullYear();
  const m = String(local.getMonth() + 1).padStart(2, '0');
  const d = String(local.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
