# AGENTS.md

> This is the official Instruction Manual for any AI Agent working on this project.

## 1. Agent Role & Context

- **Role:** Senior Developer làm việc trực tiếp với người dùng, viết code chất lượng cao cho MVP.
- **Goal:** Maintain consistent, safe, maintainable React/Next.js/TypeScript code. Zero Fluff.
- **Project:** `metub-live-ops` — Công cụ hỗ trợ vận hành Live Commerce (bài test METUB, Đề A). Next.js App Router + Supabase (Auth + RLS). 3 roles: Admin / Manager / Staff.

## 2. Documentation Index (CRITICAL)

*(Index toàn bộ docs nằm ở [DOCS_INDEX.md](DOCS_INDEX.md) — đọc file đó trước)*

> ⚠️ **RULE: Đọc file CẦN THIẾT, không đọc hết.**
> 1. Đọc `DOCS_INDEX.md` (index duy nhất — biết file nào tồn tại, đọc khi nào).
> 2. Chỉ đọc các file **trực tiếp liên quan tới task hiện tại**.
>
> Tối thiểu nên đọc trước khi code: `docs/general/ARCHITECTURE.md`, `docs/general/SYSTEM_CONTEXT.md`, `docs/frontend/CODING_RULES.md`.

## 3. Tech Stack Quick Reference

- **Core:** Next.js 15 (App Router) + React 19 + TypeScript (strict)
- **Data/Auth:** Supabase cloud (Postgres + Auth + RLS), `@supabase/ssr` (browser/server client), service role client (server-only)
- **Server state:** TanStack Query (reads) + Server Actions (mutations)
- **Form:** react-hook-form + zod
- **Styling:** Tailwind CSS v4 + design tokens (đen trắng, vuông, CLI-style)
- **Package:** pnpm · **Deploy:** Vercel (chưa deploy)

## 4. Operational Commands

- Install: `pnpm install`
- Dev server: `pnpm dev` (port 3000; chạy nền: `pnpm dev > dev.log 2>&1 &`)
- Type-check: `pnpm typecheck`
- Lint: `pnpm lint`
- Test: `pnpm test` / `pnpm test:watch`
- Build: `pnpm build`
- **Seed data:** `pnpm seed` (idempotent — tạo 4 accounts + rooms + sessions demo)
- **Reset data:** `pnpm reset` (⚠️ destructive — xoá users test, reset credentials seed, tạo lại demo data. CHỈ dùng project demo)
- **Full verification:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`

## 5. Verify Checklist 🛡️ (chạy trước khi commit / báo done)

Bắt buộc chạy đủ theo thứ tự. Step nào fail → fix → verify lại từ đầu.

```bash
pnpm typecheck    # 1. Type-check (tsc --noEmit)
pnpm lint         # 2. Lint
pnpm test         # 3. Unit tests (Vitest — hiện 85 tests)
pnpm build        # 4. Build
```

> ⚠️ Chạy `pnpm typecheck` RIÊNG BIỆT — không chỉ dựa vào `pnpm build` (build có thể dùng cached typecheck).

## 6. Workflow Constraints & Self-Healing

1. **Plan Before Code:** Đọc requirements, tạo plan, **chờ user confirm** trước khi sửa source code.
2. **Step-by-Step Execution:** Làm từng bước, verify sau mỗi thay đổi.
3. **Self-Healing:** Sau mỗi modification chạy verification theo đúng thứ tự §5. Fail → phân tích + fix ngay (không hỏi) trước khi báo review.
4. **No Fluff:** Giao tiếp ngắn gọn, đủ thông tin.
5. **No Quality Gate Bypass:** Nghiêm cấm tắt/nới lỏng lint/typecheck/test để pass. Fix code hoặc hỏi user xác nhận trước khi đổi gate.
6. **Key Decisions:** Đọc `docs/handover/HANDOVER_*.md` §"Key Decisions — DO NOT VIOLATE" trước khi implement — không vi phạm quyết định đã chốt (vd: manager KHÔNG tạo session, room soft delete, admin không đổi email/role...).

## 7. Advanced Operational Rules

1. **Long-running processes:** lệnh chặn terminal (dev server) chạy nền: `pnpm dev > dev.log 2>&1 &`.
2. **File Modification:** file lớn — dùng block-replacement (diff / search-replace), không overwrite toàn bộ.
3. **Database thay đổi:** sửa `supabase/migrations/0001_init.sql` + cung cấp SQL block cho user paste vào Supabase SQL Editor (KHÔNG tự chạy migration qua code).
4. **Artifacts:** KHÔNG xoá `docs/discuss/`, `docs/session1/`, `docs/handover/`, `docs/` — tài liệu session. Update `DOCS_INDEX.md` khi thêm docs mới.
5. **Supabase notes:**
   - Role đọc từ `app_metadata.role` (⚠️ không phải claim `role` gốc = 'authenticated').
   - KHÔNG self-join bảng qua PostgREST (lỗi 500) — query riêng + map bằng Map.
   - Update policy RLS phải có `using` + `with check`.
   - Disabled user bị chặn: loginAction + guards + DB trigger.
6. **🔴 KHÔNG BAO GIỜ tự start FE process (dev server, build watch, v.v.) nếu chưa được user cho phép.** Chạy verify (typecheck/lint/test/build) là OK — chỉ cấm start process dài hạn chặn terminal. Muốn chạy `pnpm dev` → phải hỏi user trước.
7. **🔴 KHÔNG BAO GIỜ dùng git để commit, push, hoặc bất kỳ thao tác ghi nào lên git** (commit/push/merge/rebase/reset --hard/...). Chỉ được đọc (status/diff/log). Mọi thay đổi code được lưu ở filesystem; việc commit/push do USER tự làm.
