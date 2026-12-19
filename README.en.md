<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="assets/readme/winter-banner-dark.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="assets/readme/winter-banner-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-banner-dark.gif">
  <source media="(prefers-color-scheme: light)" srcset="assets/readme/winter-banner-light.gif">
  <img src="assets/readme/winter-banner-light.gif" alt="Hustly Judge Engine amid a peaceful illustrated snowy mountain landscape" width="1200">
</picture>

[Tiếng Việt](README.md) · [English](README.en.md) &nbsp; / &nbsp; [Founder Memo (one-page A4 PDF, Vietnamese)](docs/submission/FounderMemo.pdf) · [Technical QA report](docs/submission/TECHNICAL_QA_REPORT.md)

# Hustly Judge Engine

**HACK@HUSTLY 2026 entry — Team TH**

Phan Cao Huy · AI Energy &nbsp; / &nbsp; Nguyễn Quốc Minh Tân · Technical Leader

## <img src="assets/readme/section-01.svg" alt="" width="30" height="30"> 1. What happens to a submission after results day?

Teams want to know why they missed the first cut, what to change and which entries they can learn from. A competition page has few answers when the submission lives in Drive, the score in a spreadsheet and the feedback in a private message.

In our snapshot of HustlySpace Discover, **145 of 212 competitions (68.4%)** fell outside the Hackathon category. We use that split as a proxy for non-coding events. Case teams have budgets to defend. Debaters need evidence for their position. A required GitHub link would miss the point of both assignments.

| External registration | HustlySpace project status at the time of the snapshot |
|---|---|
| [MIT $50K Vietnam](docs/submission/assets/evidence-external-dropoff.png) used an external registration link. | [Projects](docs/submission/assets/evidence-projects-empty.png) showed 0 active projects and 6 completed ones at the time of capture. |

**Enhance + Expand.** Students review a draft inside the Pool. Judges score the latest version and send feedback linked to evidence. The library hides details during the event (t) and reveals approved summaries after publication (t+1). Authors can turn an entry into a project at `/projects`. Our proposed retention measure is the share of teams that post a project update within 30 days of results.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-storm-dark.svg">
  <img src="assets/readme/winter-storm-light.svg" alt="" width="1200">
</picture>

## <img src="assets/readme/section-02.svg" alt="" width="30" height="30"> 2. Try the prototype as a judge

**Prototype** · Web link

Open `/auth/login` on the demo and use a quick login button. Use separate browser profiles to see both sides. The shared header switches organizer/student views and Vietnamese/English. Switching views preserves the signed-in account's permissions.

| Demo account | Status | What to try |
|---|---|---|
| Organizer demo | OWNER | Open `/organizer/judge-desk`, switch rounds, edit the rubric, finalize Top N and choose announcement recipients. |
| Judge demo | JUDGE | Assign scores from 1 to 5, open a citation and recheck one criterion. The organizer controls publication. |
| Student demo | Approved<br>Team: Orbit Workshop | Visit `/competition/demo-1/pool?tab=rounds`, review a draft and transfer it to the official submission form. |
| Team Echo demo | Pending | Try the same draft. Pre-Flight works, but official submission returns HTTP 403. |

| Demo competition | Category | Test scenario |
|---|---|---|
| `demo-1` · Orbit AI Challenge 2026 | Hackathon | 12 first-round entries, select Top 8. Move to the final round and select Top 3. Try a broken demo link and inspect its effect on the Prototype score. |
| `demo-2` · The Green Shift · Business Case | Case Competition | 6 entries. GitHub is hidden. Review the slides and check whether the budget includes bottle-return costs. |
| `demo-3` · Launchpad Vietnam · Startup Pitch | Pitch / Startup | 5 entries. Open the library as a guest before and after the organizer publishes the entries. |
| `demo-4` · Ocean Data Fellowship | Research / Paper | 3 entries. With fewer than five entries, similarity percentages and the issue map are hidden to protect team privacy. |
| `demo-5` · Saigon Policy Forum · MUN | Debate / MUN | 5 entries. Read the position paper, check its evidence and assess the negotiation strategy. |
| `demo-6` · Hustly Design & Film Jam | Design / Creative | 5 entries. Review the script, visuals, production plan and public materials. |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-clearing-dark.svg">
  <img src="assets/readme/winter-clearing-light.svg" alt="" width="1200">
</picture>

## <img src="assets/readme/section-03.svg" alt="" width="30" height="30"> 3. From a draft to a Hustly project

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/feature-preflight-en-dark.svg">
  <img src="assets/readme/feature-preflight-en-light.svg" alt="Student Pre-Flight review" width="760">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/feature-judge-en-dark.svg">
  <img src="assets/readme/feature-judge-en-light.svg" alt="Judge Desk with evidence" width="760">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/feature-library-en-dark.svg">
  <img src="assets/readme/feature-library-en-light.svg" alt="Project library after consent" width="760">
</picture>

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/readme/workflow-en-mobile-dark.svg">
  <source media="(max-width: 600px)" srcset="assets/readme/workflow-en-mobile-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/workflow-en-dark.svg">
  <img src="assets/readme/workflow-en-light.svg" alt="Five stages from discovery to future competitions" width="760">
</picture>

<details>
<summary>View the original animated workflow</summary>

![Five steps from discovery to a project that future teams can study](docs/submission/assets/hustly-3d-flow.gif)

</details>

| Interface | Observation |
|---|---|
| [![Pre-Flight](docs/submission/assets/screen-student-preflight.png)](docs/submission/assets/screen-student-preflight.png) | **Student · Pre-Flight** — Attach an image, PDF, DOCX, TXT file or link. Read the verdict, then expand a criterion for evidence and suggested changes. Each of the five defense questions has its own reply box. The organizer cannot read the draft. |
| [![Judge Desk](docs/submission/assets/screen-btc-judge-desk.png)](docs/submission/assets/screen-btc-judge-desk.png) | **Organizer · Judge Desk** — Select a team on the left, inspect its four-part dossier in the middle and score it on the right. A second submission replaces v1 in the queue. Grading locks the entry until the organizer reopens it. |
| [![Library](docs/submission/assets/screen-project-library.png)](docs/submission/assets/screen-project-library.png) | **Library · Projects** — The organizer nominates, the team consents and the organizer publishes the round. Visitors can read four sections and open the demo or GitHub. Authors can post updates, create a Hustly project or withdraw consent. |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-forest-dark.svg">
  <img src="assets/readme/winter-forest-light.svg" alt="" width="1200">
</picture>

## <img src="assets/readme/section-04.svg" alt="" width="30" height="30"> 4. Architecture and grading rules

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/readme/architecture-en-mobile-dark.svg">
  <source media="(max-width: 600px)" srcset="assets/readme/architecture-en-mobile-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/architecture-en-dark.svg">
  <img src="assets/readme/architecture-en-light.svg" alt="Four-layer Hustly Judge Engine architecture" width="760">
</picture>

<details>
<summary>View the original detailed architecture diagram</summary>

![Hustly Judge Engine's four architecture layers](docs/submission/assets/architecture-stack-diagram.png)

</details>

**Hybrid AI + Deterministic Guardrails**

AI locates evidence and suggests scores. A missing or broken public demo caps the suggested Prototype score at 2/5. With no demo, repository or images, the cap is 1/5. Judges grade entries and organizers finalize Top N.

Both badge endpoints return 409 for Top N, Winner or Runner-up if the team has not advanced. Highlight and Reference remain available. Reversing advancement clears a restricted badge. Saving the same score, feedback and advancement state or repeating a pending nomination sends no duplicate notification.

Web Probe blocks SSRF. MCP enforces authentication (401) and rate limits (429). Aggregate issues and similarity percentages require at least five teams (k ≥ 5).

| Layer | Technology | Function |
|---|---|---|
| Web | Next.js 16.5, React 19, TypeScript, Tailwind CSS 3.4 | One header, organizer and student views, VI/EN, light and dark themes. Pre-Flight streams results over SSE. |
| API and access | Route Handlers, Zod v4, jose JWT, Playwright Chromium | OWNER / ADMIN / JUDGE / VIEWER. JSON-RPC 2.0 at `POST /api/mcp` accepts a session or a Bearer `MCP_API_KEY`. Web Probe runs at most two concurrent contexts. |
| AI and documents | NVIDIA NIM, Gemini 2.5 Flash, pdf-parse, mammoth | Retrieval over briefs and rules. Compose selects `nvidia/nemotron-3.5-lightning-30b-a3b` for text and `nvidia/nemotron-3.5-super-vl-120b-a12b` for vision. Generation falls back to Gemini when configured, then manual rules. Embeddings use `baai/bge-m3` with TF-IDF as a fallback. |
| Data and deployment | PostgreSQL 17, Prisma 6.19, Docker Compose | 7 migrations and 6 dedicated tables. Sync rounds, submissions and grades. Create a Project at the author's request. Next.js standalone ships with headless Chromium. |

<details>
<summary>Source tree</summary>

```text
hustly-shell/
├── src/app/api/
│   ├── judge/                    # evaluate, consent, showcase, stress-test
│   └── mcp/route.ts              # JSON-RPC 2.0
├── src/features/
│   ├── registry.ts
│   └── judge-engine/
│       ├── components/           # Student, JudgeDesk, Library
│       ├── judgeOrchestrator.ts
│       ├── ragEngine.ts
│       ├── webProbe.ts
│       ├── probeGuard.ts
│       ├── accessControl.ts
│       └── syncSubmission.ts
├── src/lib/ai/nvidiaClient.ts
├── prisma/                       # schema.prisma, migrations, seed-judge.cjs
├── scripts/                      # judge-*.mjs, export-submission.mjs
├── docs/submission/
├── Dockerfile
└── docker-compose.yml
```

The six tables are `JudgeRound`, `JudgeSubmission`, `EvidenceChunk`, `JudgeReview`, `StressTestRun` and `ThemeClusterStat`. See the [schema](prisma/schema.prisma), [submission sync](src/features/judge-engine/syncSubmission.ts) and [MCP handler](src/app/api/mcp/route.ts).

</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-glacier-dark.svg">
  <img src="assets/readme/winter-glacier-light.svg" alt="" width="1200">
</picture>

## <img src="assets/readme/section-05.svg" alt="" width="30" height="30"> 5. Run locally or with Docker Compose

Use Bash and Node.js 24. Run this once on a fresh clone. It creates `.env` from the [template](.env.example), generates independent random secrets and enables demo login. It stops if `.env` already exists.

```bash
git clone -b dev https://github.com/XLaiHuy/Hustly-Judge.git
cd Hustly-Judge
node <<'NODE'
const fs = require('node:fs')
const secret = () => require('node:crypto').randomBytes(32).toString('hex')
const env = fs.readFileSync('.env.example', 'utf8')
  .replace(/^POSTGRES_PASSWORD=.*/m, 'POSTGRES_PASSWORD=' + secret())
  .replace(/^JWT_SECRET=.*/m, 'JWT_SECRET=' + secret())
  .replace(/^DEMO_LOGIN=.*/m, 'DEMO_LOGIN=true')
fs.writeFileSync('.env', env, { flag: 'wx' })
NODE
```

### Docker Compose

```bash
docker compose up -d --build
docker compose logs setup
```

Once PostgreSQL 17 is healthy, `setup` applies migrations, seeds the database and exits. The web service listens on <http://127.0.0.1:3000>. Check it with `curl -fsS http://127.0.0.1:3000/api/health`. Keep the original PostgreSQL password if reusing a database volume.

### Local Node.js and PostgreSQL

For development, create a dedicated PostgreSQL 17 database. Set `DATABASE_URL` in `.env` using the pattern `postgresql://USER:PASSWORD@127.0.0.1:5432/DB_NAME`. Stop the Docker stack first if it owns port 3000.

If you do not have PostgreSQL installed, run just the Compose database and set the URL for this terminal. Use a fresh volume or the password that matches your existing volume.

```bash
docker compose run -d --name hustly-local-pg -p 127.0.0.1:55439:5432 db
until docker exec hustly-local-pg pg_isready -U hustly -d hustly; do sleep 2; done
export DATABASE_URL="$(node --env-file=.env -p "'postgresql://hustly:' + process.env.POSTGRES_PASSWORD + '@127.0.0.1:55439/hustly'")"
```

Once the database is ready, run the following in the same terminal.

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
npx playwright install chromium
npm run dev -- --hostname 127.0.0.1 --port 3000
```

In a second terminal at the repository root, check the database connection and the main routes.

```bash
curl -fsS http://127.0.0.1:3000/api/health
curl -fsS http://127.0.0.1:3000/api/feature/health
npm run smoke
```

NVIDIA and Gemini keys are optional. Leave both blank for manual mode. Keep demo data synthetic. On a VPS, put an HTTPS reverse proxy in front of the loopback port, set `SECURE_COOKIE=true` and disable demo login on any system with real data.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-sunlit-dark.svg">
  <img src="assets/readme/winter-sunlit-light.svg" alt="" width="1200">
</picture>

## <img src="assets/readme/section-06.svg" alt="" width="30" height="30"> 6. Measured results

| Check | Observed on 18 December 2026 |
|---|---|
| UI and workflow regression | 43/43 in the confirmation run, 42/43 across every run. One Pitch preset change took 529.16 ms. |
| UI coverage | 168 states and 1,504 enabled buttons and links. |
| Local load | 100 VU · 60 s · 5,830 requests · p95 **1,776 ms** · 0% HTTP errors across 6 endpoints. |
| Web Probe | 10/10 concurrent requests returned the expected outcome, including 404s and blocked targets. |
| AI | 13/13 live NVIDIA responses (100%) matched provider and schema. Missing-key manual fallback tested separately. |
| MCP and SSRF | 14/14 checks passed. |
| V2.6 and hotfix `ad0c0bd` | 6 seeded competitions, badge rules, notification deduplication and composer at 1440/390 px. |
| Docker `1444901` | 7/7 migrations, successful seed, health 200 and Chromium running in the container. |

[See the methodology, all 43 flows and limitations](docs/submission/TECHNICAL_QA_REPORT.md). The load and NVIDIA samples come from the V2.5 local audit. V2.6, the hotfix and Docker have separate verification records.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-evening-dark.svg">
  <img src="assets/readme/winter-evening-light.svg" alt="" width="1200">
</picture>

## <img src="assets/readme/section-07.svg" alt="" width="30" height="30"> 7. Privacy, data and license

The demo uses fictional teams, dossiers and results. The two evidence screenshots show public interfaces. Only upload material you have permission to share. Configured AI providers may receive submitted content. Organizers cannot browse private drafts. Published summaries omit scores, internal feedback and raw submissions.

Source code is released under the [MIT License](LICENSE). Logos and interface screenshots belong to their respective owners.

<details>
<summary>Export the Founder Memo and check Team TH’s submission</summary>

Install dependencies and Chromium as above. See the [content](docs/submission/FOUNDER_MEMO_CONTENT.md) and [print layout](docs/submission/FounderMemo.html). Substitute the actual HTTPS domain for the example below.

```bash
node scripts/export-submission.mjs --url=https://your-domain --previews-dir=output/qa-audit/submission-preview
```

This exports [FounderMemo.pdf](docs/submission/FounderMemo.pdf), validates A4 size, images and links, and renders a preview. `--url` affects only the export. Update the `data-live-url` links in both READMEs and the HTML, plus the Markdown content link before release.

The Drive folder `TH_HACK@HUSTLY_2026` must contain exactly `FounderMemo.pdf` (one A4 page) and `Video.mp4` (up to three minutes). Allow anyone with the link to view the folder. Test both URLs while signed out. Submit the folder link via HustlySpace by **23:59 on 19 December 2026**. Keep the prototype accessible through 20 December 2026.

</details>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/winter-footer-dark.svg">
  <img src="assets/readme/winter-footer-light.svg" alt="Snowy mountain landscape at sunset" width="1200">
</picture>
