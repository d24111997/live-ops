# TESTING_GUIDE — metub-live-ops

## Chiến lược (user chốt)

- **Project không triển khai test sâu** — ưu tiên **unit test logic thuần** (Classicist, ít mock).
- KHÔNG test UI/component sâu, KHÔNG test server actions (phụ thuộc Supabase env), KHÔNG E2E.
- Mọi logic thuần MỚI phải có test (TDD: RED → GREEN).

## Công cụ

- **Vitest** — `pnpm test` (run), `pnpm test:watch`.
- Files: `tests/*.test.ts` (alias `@/` → src).

## Các logic bắt buộc test (đã có)

| File test | Logic | Case chính |
|-----------|-------|------------|
| `tests/formatters.test.ts` | `formatVnd`, `formatDate`, `formatTime`, `formatTimeRange` | VND '1.234.567 ₫', time cắt giây, range |
| `tests/state-machine.test.ts` | `canTransition`, `canStart/Complete/Cancel`, `canEditInfo/Result`, `assertTransition` | scheduled→live ✓, scheduled→completed ✗, live→cancelled ✗, completed bất biến |
| `tests/overlap.test.ts` | `hasOverlap`, `toMinutes`, `findOverlappingSessions` | điểm chạm không tính trùng; cùng room/staff; khác ngày; excludeId |
| `tests/session-types.test.ts` | session schema + normalize | end>start, coerce number, null → 0 |
| `tests/room-types.test.ts` | room schema + normalize | trim, length |
| `tests/admin-types.test.ts` | `createUserSchema` (displayName, staff cần manager), `updateUserSchema`, `normalizeUserRow` | |
| `tests/today.test.ts` | `todayIso`, `dateIsoOffset` (VN timezone) | |
| `tests/dashboard-summary.test.ts` | `computeTodaySummary` | chỉ completed, chỉ hôm nay, sum đúng |

**Hiện tại: 85 tests / 8 files — tất cả pass.**

## Quy tắc viết test mới

1. Viết test cho logic thuần: state machine, overlap, schema validate, formatters, normalize, summary.
2. KHÔNG mock Supabase trừ khi bất khả thi (Classicist ưu tiên).
3. Tên test tiếng Việt ngắn, mô tả hành vi (VD: `'từ chối staff thiếu managerId'`).
4. Schema test: `safeParse` + check success + data đã transform (trim/lowercase).

## Không cần test (chủ đích)

- Component render thuần, server actions, route handlers, middleware, scripts seed/reset (phụ thuộc env).
- Verify các tầng này bằng: quality gates + smoke test thủ công (hoặc Chrome MCP).
