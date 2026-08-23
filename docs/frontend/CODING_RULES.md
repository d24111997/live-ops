# CODING_RULES — metub-live-ops

## 1. TypeScript

- Bắt buộc khai báo Type/Interface đầy đủ cho: Props, input/output hàm/hook, API response payload.
- Không dùng `any`. Dùng `unknown` + narrowing nếu cần.
- Ưu tiên `interface` cho object, `type` cho union.
- Strict Mode bật (`tsc --noEmit`).

## 2. React Components

- Chỉ Functional Components.
- Component lo UI (render + bind event); Hook lo logic (fetch, validation, state).
- Không side-effect trong render path.

## 3. Naming Convention

- `PascalCase`: file component, component name, Type, Interface.
- `camelCase`: biến, hàm, hook (hook bắt đầu `use`).
- `UPPER_SNAKE_CASE`: constant bất biến cấp module.

## 4. Form & Validation

- Dùng react-hook-form + zod (resolver). Schema đặt trong `features/<feature>/types.ts`.
- Server actions phải zod-validate input TRƯỚC khi xử lý (kể cả id — `z.string().uuid()`).
- Ngoại lệ inline form ≤3 fields được phép `useState` + `onChange`.

## 5. Server Actions (mutations) — bắt buộc

- File `'use server'`; mỗi action: **zod parse → `requireUser(roles)` → thao tác → trả `{ ok: true, data? } | { ok: false, error }`** (error tiếng Việt).
- KHÔNG dùng service role trong action thường — chỉ admin actions (tạo/sửa user) qua `createAdminClient()` (server-only).
- Race-check: update có điều kiện `.eq('status', expectedStatus)` + `.select('id')` + check row-count = 0 → trả lỗi "Phiên đã được cập nhật, vui lòng tải lại".
- Sau mutation: `revalidatePath` (server) hoặc `invalidateQueries` (client).

## 6. Server State (reads)

- TanStack Query + key factory (`lib/query-keys.ts`). Sau mutation invalidate key liên quan.
- Route handlers GET (`app/api/*`) dùng server client (RLS), trả data đã normalize (camelCase).
- **KHÔNG self-join bảng qua PostgREST** (`profiles!profiles_manager_id_fkey` → lỗi 500). Self-reference (vd manager name) phải query riêng + map bằng Map.

## 7. Shared Formatters (bắt buộc — không tự viết ở component)

`lib/formatters.ts`: `formatVnd` (Intl vi-VN VND), `formatDate` (DD/MM/YYYY), `formatTime` (HH:mm — cắt giây), `formatTimeRange`.
`lib/today.ts`: `todayIso`, `dateIsoOffset` — **timezone Asia/Ho_Chi_Minh** (KHÔNG dùng `toISOString()` cho ngày nghiệp vụ).

## 8. API / Normalize

- Supabase trả snake_case → normalize ở types/service layer (`normalizeUserRow`, `normalizeSession`...).
- Component KHÔNG truy cập key snake_case trực tiếp.

## 9. UI & Styling

- Tailwind v4: `max-w-{size}` là breakpoint — dùng `max-w-[xxx]` cho width cố định.
- Đen trắng, vuông (không bo góc), font mono, tiếng Việt. Dùng design tokens (`ink`, `paper`, `ash`, `mist`, `grey`).
- KHÔNG inline style trừ giá trị động runtime.
- Popup/dialog: ưu tiên inline expand hoặc popover nhỏ — không tạo trang chi tiết cho session (đã chốt).

## 10. Security

- Không log PII/keys. Không hardcode key — chỉ `.env.local` (đã gitignore) + `.env.example` (template, track được).
- Service role key chỉ server-side (`lib/supabase/admin.ts` import `server-only`); API dùng service role phải tự check role admin trước.
- RLS là lớp chính — server actions không bypass RLS (trừ admin users).

## 11. Quality Gates (bắt buộc sau mỗi thay đổi)

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

- Chạy lần lượt từng lệnh; fail → fix ngay (self-healing).
- **KHÔNG bypass quality gates** — không tắt rule lint/typecheck/test để pass. Muốn đổi config quality gate → hỏi user.
- Script reset: `pnpm reset` (destructive — chỉ dùng project demo).

## 12. Docs & Artifacts

- KHÔNG xoá artifacts: `discuss/`, `session1/` (reports), `docs/handover/` — tài liệu session.
- Update `DOCS_INDEX.md` khi thêm file docs.
