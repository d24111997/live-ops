# Test Coverage Analysis — metub-live-ops (MVP)

**Ngày:** 2026-08-23
**Bối cảnh:** MVP Next.js + Supabase (Auth + RLS), staff/manager/admin. User xác nhận: **không triển khai test sâu** — ưu tiên unit test logic chính (Classicist, ít mock), không test UI/component/server actions.
**Test strategy:** `test-plan-general.md` (vault ECG) — Classicist (In-Memory Fakes, assert state) ưu tiên; Mockist chỉ khi bất khả thi (control flow). Layer test: 1 (pure logic) là chủ yếu, không xuống I/O.
**Baseline:** 56 tests pass → **75 tests pass** (bổ sung 19).

---

## 1. Bảng logic → Test hiện có → Gap

| # | Logic (source) | Test hiện có | Số test | Gap | Test bổ sung |
|---|----------------|--------------|---------|-----|--------------|
| 1 | `features/sessions/lib/state-machine.ts` — canTransition/canStart/canComplete/canCancel/canEditInfo/canEditResult/assertTransition | `tests/state-machine.test.ts` | 14 | Không | — |
| 2 | `features/sessions/lib/overlap.ts` — toMinutes/hasOverlap/findOverlappingSessions | `tests/overlap.test.ts` | 13 | Không (đã cover: trùng room, trùng staff, khác ngày, cancelled/completed bỏ qua, điểm chạm, excludeId, live active) | — |
| 3 | `lib/formatters.ts` — formatVnd/formatDate/formatDateLong/formatTime/formatTimeRange | `tests/formatters.test.ts` | 9 | Không | — |
| 4 | `features/sessions/types.ts` — createSessionSchema (refine endTime>startTime), sessionResultSchema, normalizeSession | `tests/session-types.test.ts` | 10 | **Nhỏ:** chưa test date sai format, roomId non-uuid, coerce chuỗi→number (RHF string input), giá trị không phải số, normalize không có room/staff relation, revenue/orders null → 0 | +5 (10 → 15) |
| 5 | `features/rooms/types.ts` — createRoomSchema (trim/min/max), normalizeRoom (deleted flag) | `tests/room-types.test.ts` | 6 | Không | — |
| 6 | `features/dashboard/types.ts` — computeTodaySummary | `tests/dashboard-summary.test.ts` | 4 | Không | — |
| 7 | `features/admin/types.ts` — createUserSchema (superRefine: staff bắt buộc managerId), normalizeUserRow | **KHÔNG CÓ test** | 0 | **Lớn:** business rule F-ADMIN-02 "staff → chọn manager chủ quản" không được bảo vệ; normalizeUserRow (manager relation, fallback) chưa test | +10 (`tests/admin-types.test.ts`) |
| 8 | `lib/today.ts` — todayIso/dateIsoOffset (giờ VN) | **KHÔNG CÓ test** | 0 | **Trung bình:** seed + dashboard dùng hàm này; test được hoàn toàn thuần (không phụ thuộc env — chỉ format + offset) | +4 (`tests/today.test.ts`) |
| 9 | `scripts/seed.ts` — logic ngày VN | — | — | Bỏ qua (theo nhiệm vụ): phụ thuộc Supabase env/network, không phải logic thuần | — |
| 10 | Server actions / route handlers / components | — | — | Bỏ qua theo yêu cầu user (không test server actions/UI sâu) | — |

## 2. Test bổ sung (Classicist, thuần, zero mock)

### `tests/admin-types.test.ts` — MỚI (10 tests)
- `createUserSchema`: staff thiếu managerId (undefined/'' → reject) · manager/admin không cần managerId · trim+lowercase email · email invalid · password < 6 · role ngoài enum
- `normalizeUserRow`: map snake_case → camelCase + managerName từ relation · managerId/managerName null khi không có manager · fallback displayName rỗng + status disabled

### `tests/session-types.test.ts` — mở rộng (+5)
- createSessionSchema: date sai format (`23/08/2026`, `2026-8-3`) · roomId non-uuid · startTime `25:00`
- sessionResultSchema: coerce chuỗi `'15000000'/'96'` → number (RHF string input thực tế) · `'abc'` → reject
- normalizeSession: không có room/staff relation → undefined · revenue/orders null → 0

### `tests/today.test.ts` — MỚI (4 tests)
- `todayIso` đúng format `YYYY-MM-DD` · `dateIsoOffset(0)` = today · offset ±n cách đúng số ngày lịch (diff theo UTC date)

## 3. Đối chiếu test-plan-general.md (strategy)

- ✅ **Classicist ưu tiên:** toàn bộ test là pure logic, input → assert output, zero mock — đúng tinh thần "Pure logic: không mock, không wrapper".
- ✅ **Mockist:** không cần dùng — không có control flow/exception propagation nào cần assert interaction (assertTransition throw được test qua `toThrow` state assertion, không mock).
- ✅ **FE Unit (Level 1-2):** áp đúng — chỉ test logic thuần; component/page/flow (Level 3-6) bỏ qua theo quyết định user "không test sâu UI/component".
- ✅ **Coverage expectation:** mỗi module logic thuần có happy path + error path + boundary (formatters: 0/âm/lẻ; schema: min/max/boundary refine; state machine: terminal states; overlap: điểm chạm).

## 4. Kết luận

**PASS** — đủ cho MVP theo yêu cầu user (unit test logic chính, không test sâu UI).

- Gap lớn nhất (admin types) đã được bổ sung → mọi logic thuần khai báo trong plan.md §4.1–4.3 + schema (4.4) đều có test.
- `scripts/seed.ts` và server actions bỏ qua có chủ đích (env/I-O dependent, không thuộc phạm vi "logic thuần").
- Toàn bộ 4 quality gates: `pnpm typecheck` + `pnpm lint` + `pnpm test` + `pnpm build` — test pass (8 files, 75 tests). Lint/typecheck/build không chạy lại trong phiên này (không sửa source code, chỉ thêm file test).

**Số test tổng sau khi bổ sung: 75** (56 baseline + 19 mới).
