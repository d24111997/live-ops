# DOCS INDEX — metub-live-ops

> File này là **index duy nhất** cho toàn bộ docs. Agent/LLM chỉ cần đọc index để biết file nào tồn tại + đọc khi nào, sau đó **chỉ đọc file thực sự cần cho task** — KHÔNG cần đọc hết.

---

## 1. Root files

| File | Nội dung | Đọc khi nào |
|------|----------|-------------|
| `AGENTS.md` | Chỉ dẫn project: role, thứ tự đọc docs, operational commands, verify checklist, workflow constraints | Mọi task (nhanh) |
| `DOCS_INDEX.md` | **File này** — index toàn bộ docs | Mọi task (nhanh) |
| `q-test.md` | Hướng dẫn chạy local + test nhanh 3 roles (⚠️ credentials cũ — xem credentials mới trong §7 handover) | Test thủ công / demo |
| `README.md` | Giới thiệu + mục lục docs | Người mới |

## 2. docs/general/ — context & kiến trúc

| File | Nội dung | Đọc khi nào |
|------|----------|-------------|
| `SYSTEM_CONTEXT.md` | Mục tiêu dự án, tech stack, boundaries, roles | **COLLECT CONTEXT — mọi task** |
| `DOMAIN_REFERENCE.md` | Thuật ngữ, state machine, business rules, phân quyền | Khi cần hiểu nghiệp vụ (session/room/team) |
| `ARCHITECTURE.md` | Layers, data flow, data model, RLS, auth/guard, triggers, design | **COLLECT CONTEXT — mọi task** |

## 3. docs/frontend/ — coding rules

| File | Nội dung | Đọc khi nào |
|------|----------|-------------|
| `CODING_RULES.md` | TS/React conventions, server actions pattern, formatters, security, quality gates | **PLAN / BUILD — mọi task** |

## 4. docs/testing/ — testing guide

| File | Nội dung | Đọc khi nào |
|------|----------|-------------|
| `TESTING_GUIDE.md` | Chiến lược (unit test logic thuần, Classicist), công cụ, file test hiện có, quy tắc viết test mới | **BUILD / VERIFY — trước khi viết test** |

## 5. docs/handover/ — handover sessions

| File | Nội dung | Đọc khi nào |
|------|----------|-------------|
| `HANDOVER_1_2026-08-23.md` | Tổng quan session đầu: mọi thứ đã làm, key decisions, issues, backlog, files changed | **Bắt đầu session mới** |

## 6. Docs phi session (artifacts workflow) — nằm trong docs/

| File | Nội dung | Đọc khi nào |
|------|----------|-------------|
| `docs/discuss/discuss-1.md` | Quyết định product gốc (3 roles, data model, workflow, out-of-scope) | Cần trace quyết định product |
| `docs/discuss/discuss-2.md` | Toàn bộ quyết định kiến trúc (Supabase, RLS, state model, routing, design) | Cần trace quyết định kiến trúc |
| `docs/discuss/discuss-3.md` | Feature list cuối + traceability (source of truth scope) | Cần biết scope chính xác |
| `docs/session1/plan-context.md` | Confirmed decisions + boundaries (input cho planner) | Trước khi đổi plan |
| `docs/session1/plan.md` | Implementation plan 7 slices (ACs, file mapping, logic chi tiết) | Cần hiểu thiết kế chi tiết |
| `docs/session1/impl-review-*.md`, `code-review-*.md`, `security-audit-*.md`, `test-coverage-1.md` | Kết quả review từng vòng | Cần biết vấn đề đã fix/đang tồn đọng |
| `docs/session1/subagent-registry.json` | Task_id tracking subagents | Resume subagent |

---

## Thứ tự đọc khuyến nghị

1. `AGENTS.md` → `DOCS_INDEX.md`
2. `docs/general/SYSTEM_CONTEXT.md` → `docs/general/ARCHITECTURE.md`
3. Task code → `docs/frontend/CODING_RULES.md`
4. Task test → `docs/testing/TESTING_GUIDE.md`
5. Session mới → `docs/handover/HANDOVER_*.md`
