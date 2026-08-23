/**
 * Shared formatters — bắt buộc dùng cho mọi định dạng hiển thị
 * (số tiền, ngày, giờ). Không tự viết format ở component level.
 */

const VND_FORMATTER = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

/** '1234567' → '1.234.567 ₫' */
export function formatVnd(n: number): string {
  return VND_FORMATTER.format(Math.floor(n)).replace(/\u00a0/g, ' ');
}

/** '1234567' → '1.234.567' (chỉ dấu phân cách nghìn, không ký hiệu — dùng cho input) */
export function formatNumberInput(n: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.floor(n));
}

/** '2026-08-23' | Date → '23/08/2026' */
export function formatDate(d: string | Date): string {
  const date = typeof d === 'string' ? new Date(`${d}T00:00:00`) : d;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}

const WEEKDAYS_VI = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

/** '2026-08-23' | Date → 'Chủ nhật, 23/08/2026' */
export function formatDateLong(d: string | Date): string {
  const date = typeof d === 'string' ? new Date(`${d}T00:00:00`) : d;
  return `${WEEKDAYS_VI[date.getDay()]}, ${formatDate(date)}`;
}

/** '14:30:00' | '14:30' → '14:30' (cắt bỏ giây) */
export function formatTime(t: string): string {
  return t.slice(0, 5);
}

/** '14:00:00', '15:30:00' → '14:00 - 15:30' */
export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} - ${formatTime(end)}`;
}
