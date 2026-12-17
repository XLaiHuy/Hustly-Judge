# ARCHITECTURE — Hustly Judge Engine (FE–BE–DB–Agent–MCP)

> **Bước 4 | System Design.** Mở rộng trực tiếp trên kiến trúc sẵn có của `hustly-shell/` (Next.js 16.5 + Prisma 6.19 PostgreSQL + NVIDIA NIM + Playwright), tham khảo mẫu **CopilotDrawer / ActionCard / RichCard** từ `MoMo` để nâng cấp thành **Agent + MCP Drawer**.

| Thông tin | Giá trị |
|---|---|
| Project | **Hustly Judge Engine** |
| Status | IN_REVIEW |
| Version | 1.0 |
| Inputs | `docs/PRD.md`, `docs/SPEC.md`, `research/RESULTS.md`, `prisma/schema.prisma`, `src/features/registry.ts` |

---

## 1. Tech Stack Quyết Định

| Layer | Công nghệ (Đã chốt) | Lý do chọn & Trade-off |
|---|---|---|
| **Hạ tầng chính** | **VPS + Docker Compose** (`web` + `postgres:17-bookworm`) | Sửa `Dockerfile` cài sẵn Chromium + system deps cho Playwright thật; không bị giới hạn timeout hay dung lượng bundle như Vercel Serverless. |
| **Frontend / UI** | Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS 3.4, font `Inter` | Bám sát `prototypes/ai-ui-preview.html` (Dark Mode `#0a0b0d/#131417/#1c1e22`, Triage Donut, Radar 5 trục, Score Ring, Student FinCopilot + **SSE Streaming**). |
| **AI Multi-Model Router** | **NVIDIA NIM** (`integrate.api.nvidia.com/v1`) + fallback **Gemini API** (`gemini-2.5-flash`), ép JSON bằng **Zod v4** | Tách rõ tác vụ: `NVIDIA_MODEL` (`meta/llama-3.3-70b-instruct`) cho Text/JSON & Rubric; `NVIDIA_VISION_MODEL` (`meta/llama-3.2-11b-vision-instruct`) cho nhìn screenshot Playwright & slide; tự fallback sang `GEMINI_API_KEY` và `mode: "manual"` nếu mất mạng. |
| **Embeddings & Similarity** | **NVIDIA NIM `baai/bge-m3`** (đa ngôn ngữ Việt–Anh) + **fallback TF-IDF** | Lưu vector (`embeddingJson`) trực tiếp trong PostgreSQL hiện tại (không cần `pgvector`), tính cosine trong Node cho 73–1.000 bài trong vài ms. |
| **Multimodal & Web Probe** | `pdf-parse`, `mammoth`, **Playwright Pool** + GitHub Public API | Tối đa **2 tab Chromium đồng thời**, timeout **12s/URL**, **chặn SSRF** (`localhost`, `127.0.0.1`, `::1`, `169.254.x.x`, dải IP nội bộ Docker/VPS), trả về `httpStatus`, số phần tử tương tác, lỗi console & screenshot. |
| **Database** | Prisma 6.19 + PostgreSQL 17 | Giữ nguyên 19 bảng gốc của `hustly-shell`; thêm 6 bảng cô lập cho `Judge Engine` + trường `embeddingJson`. |
| **MCP Server** | JSON-RPC 2.0 nhẹ tại `POST /api/mcp` | 0 dependency lạ; hỗ trợ đủ `initialize`, `tools/list`, `tools/call` cho 3 tools (`extract_rubric_evidence`, `probe_web_prototype`, `stress_test_draft`). |

---

## 2. System Architecture Diagram (1 Lõi Chung — Multi-Agent & MCP)

```mermaid
flowchart TD
    subgraph UI["Frontend (Dark Mode + MoMo-inspired Agent/MCP Drawer)"]
        U_BTC["BTC Judge Desk (/organizer/judge-desk)\nSetup/Quick-Pick | Triage Queue | Evidence Review"]
        U_STU["Student Pre-Flight (/competition/[id]/pool?tab=judge-stress-test)"]
        U_DRAWER["AgentMcpDrawer (Slide-over)\nMcpToolTraceCard + EvidenceCard + HumanActionCard"]
    end

    subgraph CORE["Backend Core Engine (src/features/judge-engine/)"]
        API["REST API (/api/judge/*) & MCP JSON-RPC (/api/mcp)"]
        EVID["Evidence Engine (pdf-parse + mammoth + similarity)"]
        PROBE["Playwright Web Probe + GitHub Inspector"]
        ORCH["Agent Orchestrator (NVIDIA NIM + Zod)\n• Agent 0: Rubric/Quick-Pick Compiler\n• Agent 1-3: 3 Parallel Judges\n• Agent 4: Defense Verifier"]
    end

    DB[("PostgreSQL (Prisma)\nJudgeRound | JudgeSubmission | EvidenceChunk\nJudgeReview | StressTestRun | ThemeClusterStat")]
    NIM["NVIDIA NIM API\n(Chat / Vision / Fallback)"]

    U_BTC --> API
    U_STU --> API
    U_DRAWER --> API
    API --> EVID
    API --> PROBE
    API --> ORCH
    EVID --> DB
    PROBE --> NIM
    ORCH --> NIM
    ORCH --> DB
```

---

## 3. UI Architecture: Nâng cấp `MoMo Copilot` lên **Hustly Agent + MCP Drawer**

Tham khảo 3 pattern từ `D:\Documents\OU-TongHop-Project\MoMo\apps\web\src\components\forensic\`:

| Pattern từ MoMo | Nâng cấp cho Hustly Judge Engine | Chức năng cụ thể trên UI |
|---|---|---|
| `CopilotDrawer.tsx` | **`AgentMcpDrawer.tsx`** | Ngăn kéo trượt bên phải (`<dialog>` accessible, hỗ trợ nút *Mở toàn màn hình*), chạy được trên cả `/organizer/judge-desk` lẫn `/pool`. |
| `CopilotActionCard.tsx` *(nút Lưu hồ sơ có xác nhận)* | **`McpToolTraceCard.tsx`** + **`HumanActionCard.tsx`** | (1) `McpToolTraceCard`: Hiện từng tool MCP đang chạy live (`extract_rubric_evidence`, `probe_web_prototype` kèm preview ảnh chụp, `inspect_github_repo`, `crowd_cluster_check`).<br>(2) `HumanActionCard`: Không bao giờ tự lưu/chốt thay người; bắt buộc BTC bấm xác nhận (`Duyệt Feedback & Chọn Top N` / `Bật Opt-in Showcase`). |
| `CopilotRichCard.tsx` | **`EvidenceCitationCard.tsx`** + **`RiskSignalCard.tsx`** | (1) Bấm vào card nhảy thẳng sang `Trang X, Đoạn Y` ở cột trái.<br>(2) Hiển thị trạng thái Rủi ro Before → After (🔴/🟡/🟢) theo từng tiêu chí Barem. |

---

## 4. Database Schema Extensions (`prisma/schema.prisma`)

Giữ nguyên toàn bộ 19 bảng hiện có trong `hustly-shell/prisma/schema.prisma`, bổ sung **6 model** cô lập cho `Judge Engine`:

```prisma
model JudgeRound {
  id              String            @id @default(cuid())
  competitionId   String?
  name            String
  categoryType    String            // Hackathon | Case | Pitch | Research | Debate | Custom
  allowedInputs   String[]          @default(["pdf_text"]) // ["pdf_text", "web_url", "github_repo"]
  topN            Int               @default(8)
  rubricJson      Json              // [{ id, name, weight, maxScore, knockOut, guide }]
  personasJson    Json              // [{ id, roleTitle, tone, focusCriteria, redFlags }]
  quickPicksJson  Json              // [{ id, label, selected, source }] (100% public Official Clarification)
  quickPickToken  String            @unique
  submissions     JudgeSubmission[]
  stressRuns      StressTestRun[]
  themeClusters   ThemeClusterStat[]
  createdAt       DateTime          @default(now())
}

model JudgeSubmission {
  id               String          @id @default(cuid())
  roundId          String
  round            JudgeRound      @relation(fields: [roundId], references: [id], onDelete: Cascade)
  teamName         String
  title            String
  sourceType       String          @default("synthetic") // public_demo | synthetic
  rawText          String
  demoUrl          String?
  repoUrl          String?
  webProbeJson     Json?           // { httpStatus, interactiveCount, isStaticShell, consoleErrors, screenshotBase64OrPath, visionSummary }
  repoInspectJson  Json?           // { readmeExcerpt, topFiles }
  extractionStatus String          @default("ok") // ok | partial_missing | error
  missingCriteria  String[]        @default([])
  similarRefsJson  Json            @default("[]")
  triageReasons    String[]        @default([]) // ["borderline_top_n", "missing_evidence", "broken_demo", "score_variance", "similar_content"]
  triagePriority   Int             @default(0)
  chunks           EvidenceChunk[]
  review           JudgeReview?
  createdAt        DateTime        @default(now())
}

model EvidenceChunk {
  id             String          @id @default(cuid())
  submissionId   String
  submission     JudgeSubmission @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  criterionId    String          // criterion id or "unmapped"
  pageNumber     Int
  paragraphIndex Int
  snippetText    String
  keywords       String[]        @default([])
}

model JudgeReview {
  id                String          @id @default(cuid())
  submissionId      String          @unique
  submission        JudgeSubmission @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  aiEvaluationsJson Json            // [{ criterionId, suggestedScore, confidence, citedChunkIds, rationale, missingEvidence }]
  aiDraftFeedback   String
  humanScoresJson   Json?
  humanFeedback     String?
  decision          String          @default("pending") // pending | selected_top_n | not_selected
  optInShowcase     Boolean         @default(false)
  decidedAt         DateTime?
}

model StressTestRun {
  id               String     @id @default(cuid())
  roundId          String
  round            JudgeRound @relation(fields: [roundId], references: [id], onDelete: Cascade)
  draftTitle       String
  draftSummary     String     // Lưu tạm cho phiên sandbox của đội, tách biệt hoàn toàn JudgeSubmission
  demoUrl          String?
  probeJson        Json?
  riskMapJson      Json       // Before -> After (🔴/🟡/🟢)
  questionsJson    Json       // 2-3 câu chất vấn từ 3 BGK AI
  defenseText      String?
  defenseResultJson Json?
  crowdAlertJson   Json       // Cliché Radar (<5) hoặc Crowded Idea Alert (>=5)
  createdAt        DateTime   @default(now())
}

model ThemeClusterStat {
  id          String     @id @default(cuid())
  roundId     String
  round       JudgeRound @relation(fields: [roundId], references: [id], onDelete: Cascade)
  themeKey    String
  themeLabel  String
  keywords    String[]
  teamCount   Int        @default(1) // Chỉ hiển thị % cho thí sinh & heatmap cho BTC khi tổng teamCount của giải >= 5
  @@unique([roundId, themeKey])
}
```

---

## 5. Extension Slot Wiring (`src/features/registry.ts`) & API Contracts

Cắm **`judge-engine`** vào mảng `features` của `src/features/registry.ts`:
- **Slot 1 (`Banner` trên `/c/[id]`):** Hiện trạng thái `Pre-Flight Stress-Test sẵn sàng` + Quick-Pick *Official Clarification* công khai.
- **Slot 2 (`Tab` trên `/competition/[id]/pool`):** Mở màn **Student Pre-Flight Stress-Test (30%)** ngay trong `/pool`.
- **Slot 3 (`Panel` trên `/create-competition`):** Nút cấu hình `Dynamic Rubric + Link 15s Quick-Pick` và dẫn sang **`/organizer/judge-desk` (70%)**.

### REST Endpoints Chính
- `POST /api/judge/rounds` — Tạo vòng chấm / sinh dynamic rubric + 3 BGK AI + 6 Quick-Pick cards.
- `GET/PATCH /api/judge/quick-pick/[token]` — Màn 15 giây cho BGK/Sponsor bấm tick, sửa, thêm hoặc skip.
- `POST /api/judge/rounds/[id]/submissions` — Nạp batch hoặc 1 bài mới (PDF/Text + `demoUrl` + `repoUrl`) → chạy `Evidence Engine` + `Playwright Web Probe` + `AI Judge` (`mode=btc_evaluate`) → cập nhật `Triage Queue`.
- `PATCH /api/judge/reviews/[submissionId]` — BTC sửa điểm, sửa Feedback, chốt `selected_top_n` / `not_selected` và bật `optInShowcase`.
- `POST /api/judge/stress-test` & `PATCH /api/judge/stress-test/[id]/defend` — Luồng thí sinh Stress-Test 2 lượt + `Cliché Radar (<5)` / `Crowded Alert (>=5)`.
- `GET /api/judge/rounds/[id]/reports` — Trả `Blind-Spot Heatmap` (ẩn danh khi `>= 5`) + `Top 5 Lỗ hổng` Briefing cho BGK + `Opt-in Project Library` items.

### MCP Server Contract (`POST /api/mcp` — JSON-RPC 2.0)
Hỗ trợ `tools/list` và `tools/call` cho đúng **3 tools thật**:
1. `probe_web_prototype({ url })` → `{ httpStatus, interactiveCount, isStaticShell, consoleErrors, screenshotDataUrl, visionSummary }`
2. `extract_rubric_evidence({ textOrPdfBase64, rubric })` → `{ chunksByCriterion, missingCriteria }`
3. `stress_test_draft({ roundId, draftText, demoUrl?, repoUrl? })` → `{ riskMap, judgeQuestions, crowdAlert }`
