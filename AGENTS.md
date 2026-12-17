# AGENTS.md — Project Instructions for AI Coding Agents (Hustly Judge Engine)

> **Bước 5 | Project Setup.** Giữ file tại root repo `hustly-shell/`. Các quy tắc dưới đây áp dụng cho cả Codex và mọi AI coding agent làm việc trên dự án **Hustly Judge Engine**.

## 1. Project Context

| Field | Value |
|---|---|
| Project | **Hustly Judge Engine** (`hustly-shell/`) |
| Goal / MVP | Fuse 70/30: `BTC Judge Desk` (70%) + `Student Pre-Flight Stress-Test` (30%) + `Playwright/Multimodal Web Probe & /api/mcp` cắm vào 3 Extension Slots của `hustly-shell`. |
| Team & Deadline | 2 people / 48h remaining — Hạn nộp `19/12/2026 23:59` (link mở đến hết `20/12/2026`). |
| Approved Stack | Next.js 16.5 (App Router, TS), React 19, Tailwind 3.4, Prisma 6.19 + PostgreSQL (Supabase/Vercel + Docker VPS), `openai` SDK -> NVIDIA NIM, `zod`, `pdf-parse`, `mammoth`, `playwright`. |
| Status of Rules | IN_REVIEW (Cập nhật từ `package.json` & `C:\Users\HUY\.codex\skills`) |

## 2. Source of Truth

1. `inputs/BRIEF.md` — Đề bài, rubric `25/20/20/15/10/10`, luật thi.
2. `docs/PRD.md` — Phạm vi Must Have `F-01..F-04` và định hướng `EXPAND`.
3. `research/RESULTS.md` — Kết quả PoC NVIDIA NIM / Playwright / Vision & Fallback.
4. `docs/SPEC.md` — FR, NFR, Business Rules (`BR-01..BR-06`), Use Cases `UC-01..UC-05`, Acceptance Criteria.
5. `docs/ARCHITECTURE.md` — Schema Prisma, API contracts, MCP JSON-RPC contract, MoMo-inspired `AgentMcpDrawer` UI contract.
6. `docs/TASKS.md` — Phân chia task cho Team A & Team B.
7. `prototypes/ai-ui-preview.html` — Tham chiếu trực quan UI/UX trước khi code React.

## 3. Critical Guardrails (DO NOT VIOLATE)

1. **Zero Real PII & Zero Secrets:** Tuyệt đối không dùng dữ liệu cá nhân thật của người dùng HustlySpace, không dùng demo credentials BTC trong code/log, không commit `.env` (chỉ cập nhật `.env.example`).
2. **Keep `.tools/` Out of Repo:** Không copy hoặc commit bất kỳ file nào từ `.tools/rea` hay mã nguồn minified của `hustlyspace.com`.
3. **Human-in-the-Loop (`BR-01`):** AI Judge tuyệt đối **không trả về `"pass": true/false` hay `"final_rank"`**, không tự loại bài và không tự gửi feedback khi chưa qua BTC duyệt.
4. **Honest Fallback:** Không giả mạo kết quả mock thành AI live. Khi thiếu `NVIDIA_API_KEY` hoặc timeout, trả rõ `mode: "manual"` kèm lý do.
5. **Do Not Break Existing Shell:** Giữ nguyên các route nền của `hustly-shell/` (`/`, `/c/[id]`, `/competition/[id]/pool`, `/create-competition`, `/your-activities`, `/projects`, `/user/[id]`); chỉ cắm tính năng mới qua `src/features/registry.ts` và các route/API chuyên biệt của `judge-engine`.

## 4. Module / File Ownership

| Module / Path | Owner | Responsibility | Allowed Edits |
|---|---|---|---|
| `src/features/judge-engine/`, `src/lib/mcp/`, `src/lib/probe/`, `prisma/schema.prisma`, `src/app/api/judge/**`, `src/app/api/mcp/**` | **Member A (Fullstack + AI)** | Evidence Engine, Playwright Web Probe + Vision, `/api/mcp`, Prisma models, Triage Queue & UI Integration | Core engine, APIs, Prisma, Slot wiring |
| `src/lib/ai/prompts/**`, `prisma/seed-judge.cjs`, `docs/**`, sample PDFs/URLs | **Member B (AI Prompts + Data + Validation)** | Prompt 3 BGK động & Defense Verifier, 10 bài mẫu giả lập đa ngành, phỏng vấn 24h, Founder Memo & Video | Prompts, sample datasets, docs, tests |
| `src/features/registry.ts`, `docs/ARCHITECTURE.md` | **Shared (Both review)** | Extension slot registration & shared API JSON contracts | Only change with both members' review |

## 5. Available Codex Skills (`C:\Users\HUY\.codex\skills`)

Chỉ sử dụng các skill thực sự đã cài đặt trong môi trường:

| Task Type | Installed Skill(s) to Load | Expected Output |
|---|---|---|
| UI / Layout / HTML Preview / Dark Mode Polish | `impeccable`, `modern-web-guidance` | Accessible, responsive UI matching HustlySpace Dark Mode tokens (`#0a0b0d` / `#1c1e22`) |
| TypeScript / Prisma / Zod / API Contracts | `ts-api-token-guard`, `codebase-design` | Strict TS types, Zod schemas, clean Prisma queries without token bloat |
| AI / TDD / Feature Implementation | `tdd`, `karpathy-guidelines` | Minimal surgical diffs, deterministic unit tests for filter/quote/MCP tools |
| Web Probe & Browser E2E Verification | `playwright`, `verification-before-completion` | Verified E2E scripts (`npm run e2e`) & real pass/fail output |
| Bug Fixing & Code Review | `systematic-debugging`, `code-review-and-quality` | Root-cause fixes, clean PR diff before merge |
| Git & Release | `git-workflow-commit-pr`, `shipping-and-launch` | Clean commits (`dev` -> `main`), verified Vercel/Docker build |

## 6. Verified Dev Commands (`package.json`)

| Purpose | Command (run inside `hustly-shell/`) |
|---|---|
| Install | `npm install` |
| Run local dev | `npm run dev` |
| Typecheck | `npm run typecheck` |
| Lint | `npm run lint` |
| Build (Prisma + Next.js) | `npm run build` |
| Seed DB | `npm run seed` |
| Smoke test | `npm run smoke` |
| Playwright E2E | `npm run e2e` |

## 7. Git & Definition of Done
- Branch flow: `main` (stable) → `dev` (integration) → `feature/task-xx-<slug>`.
- Không báo `DONE` khi chưa chạy thực tế `npm run typecheck`, `npm run build` và các test liên quan trên thay đổi cuối cùng.
