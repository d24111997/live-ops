# metub-live-ops

Công cụ vận hành Live Commerce — bảng theo dõi lịch phiên live theo phòng, nhập nhanh kết quả (doanh thu, số đơn), tổng hợp view cho quản lý nhìn toàn đội. (Bài test METUB — Phần 1, Đề A)

- **Stack:** Next.js 15 (App Router) + TypeScript strict + Tailwind v4 + TanStack Query + react-hook-form + zod + Supabase (Auth + RLS)
- **UI:** đen trắng, vuông (không bo góc), CLI-style, tiếng Việt, font mono
- **Deploy:** Vercel (public) + Supabase cloud (free)

## 📚 Tài liệu

| File | Nội dung |
|------|----------|
| [AGENTS.md](AGENTS.md) | **Sổ tay AI Agent** — đọc trước khi làm việc: docs index, commands, verify checklist, constraints |
| [DOCS_INDEX.md](DOCS_INDEX.md) | Index toàn bộ tài liệu dự án |
| [docs/general/SYSTEM_CONTEXT.md](docs/general/SYSTEM_CONTEXT.md) | Mục tiêu, tech stack, boundaries, roles |
| [docs/general/ARCHITECTURE.md](docs/general/ARCHITECTURE.md) | Layers, data flow, data model, RLS, auth |
| [docs/general/DOMAIN_REFERENCE.md](docs/general/DOMAIN_REFERENCE.md) | Thuật ngữ, state machine, business rules |
| [docs/frontend/CODING_RULES.md](docs/frontend/CODING_RULES.md) | Coding conventions & quality gates |
| [docs/testing/TESTING_GUIDE.md](docs/testing/TESTING_GUIDE.md) | Chiến lược test (unit test logic thuần) |
| [docs/handover/HANDOVER_1_2026-08-23.md](docs/handover/HANDOVER_1_2026-08-23.md) | Handover session 1 — key decisions, backlog |
| [q-test.md](q-test.md) | Hướng dẫn chạy local + test nhanh 3 roles |

> ⚠️ Demo accounts mới nhất (sau `pnpm reset`): `admin1@metub.vn / passwordadmin1`, `manager1@metub.vn / passwordmanager1`, `staff1|staff2@metub.vn / passwordstaff1|2` — xem chi tiết trong handover §7.

## Quick start

```bash
pnpm install
cp .env.example .env.local   # điền 3 key Supabase
# migration: paste supabase/migrations/0001_init.sql vào Supabase SQL Editor → Run
pnpm seed        # tạo demo data (idempotent)
pnpm dev         # http://localhost:3000
pnpm reset       # ⚠️ xoá sạch + đổi credentials seed (demo only)
```

## Phân quyền

| Route | Admin | Manager | Staff |
|-------|-------|---------|-------|
| `/admin` | ✅ | redirect | redirect |
| `/dashboard` | redirect | ✅ | redirect |
| `/sessions` | redirect | ✅ (toàn team) | ✅ (của mình) |
| `/rooms` | redirect | ✅ | redirect |

Chi tiết: docs → [SYSTEM_CONTEXT.md](docs/general/SYSTEM_CONTEXT.md) + [DOMAIN_REFERENCE.md](docs/general/DOMAIN_REFERENCE.md)
