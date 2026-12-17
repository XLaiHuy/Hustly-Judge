const { randomUUID } = require("node:crypto");
const { tfidf } = require("../src/lib/ai/nvidiaClient.ts");
const presets = require("../src/features/judge-engine/presets.json");
const samples = require("./judge-samples.json");
const extra = [
  [
    "Pulse",
    "Judge Engine",
    "Gắn vào pool để chấm theo barem kèm dẫn chứng, có phương án chạy khi mất mạng.",
  ],
  [
    "Vector",
    "EduPath",
    "Khảo sát sinh viên năm nhất và thiết kế lộ trình kỹ năng để chọn cuộc thi phù hợp.",
  ],
  ["Echo", "Booklet Assistant", "Chatbot trả lời câu hỏi thể lệ 24/7 từ PDF."],
  [
    "Lotus",
    "Mentor Map",
    "Ghép cố vấn với đội thi theo khung giờ, thử nghiệm trên 3 câu lạc bộ.",
  ],
  [
    "Reef",
    "Check-in",
    "Quét mã QR để điểm danh tại hội trường với bộ nhớ đệm ngoại tuyến.",
  ],
  [
    "Lime",
    "GreenLoop",
    "Thử nghiệm trạm refill tại ký túc xá, doanh thu từ phí thành viên sau 9 tháng.",
  ],
  [
    "Lens",
    "Pitch Coach",
    "Ghi âm tự nguyện và đo tốc độ thuyết trình để luyện pitch.",
  ],
  [
    "Orbit",
    "Rules Bot",
    "Nhóm làm chatbot AI trả lời thể lệ cuộc thi 24/7 từ Booklet PDF.",
  ],
];
module.exports = async (db) => {
  for (const [categoryType, { rubric, quickPicks }] of Object.entries(
    presets,
  )) {
    const id = {
      Hackathon: "hack-2026",
      Case: "case-2026",
      Custom: "film-2026",
    }[categoryType];
    const hack = categoryType === "Hackathon";
    const round = await db.judgeRound.upsert({
      where: { id },
      update: {},
      create: {
        id,
        competitionId: hack
          ? "demo-1"
          : categoryType === "Case"
            ? "demo-2"
            : "demo-5",
        name: hack
          ? "HACK@HUSTLY 2026"
          : categoryType === "Case"
            ? "Case Marketing"
            : "Phim ngắn",
        categoryType,
        topN: 8,
        allowedInputs: hack
          ? ["pdf_text", "web_url", "github_repo"]
          : ["pdf_text", "web_url"],
        rubricJson: rubric,
        personasJson: rubric.slice(0, 3).map((c) => "Giám khảo " + c.name),
        quickPicksJson: quickPicks,
        quickPickToken: randomUUID(),
      },
    });
    if (!hack) continue;
    const docs = [
      ...samples,
      ...extra.map(([team, title, text], i) => ({
        team: "Team " + team,
        title,
        id: "sample-" + i,
        pages: [{ page: 1, chunks: [{ text, id: "a" }] }],
        scores: [4, 3, 3, 3, 3],
        feedback: "Hãy bổ sung kết quả thử nghiệm và chi phí.",
        decision: "pending",
        optIn: false,
      })),
    ];
    const texts = docs.map((s) =>
      s.pages.map((p) => p.chunks.map((c) => c.text).join("\n")).join("\f"),
    );
    const vectors = tfidf(texts);
    for (const [i, s] of docs.entries()) {
      const chunks = s.pages.flatMap((p) =>
        p.chunks.map((c, j) => ({
          pageNumber: p.page,
          chunkIndex: j + 1,
          chunkKey: "p" + p.page + "_" + (j + 1),
          content: c.text,
        })),
      );
      const keys = s.pages.flatMap((p) => p.chunks.map((c) => c.id));
      const chunkVectors = tfidf(chunks.map((c) => c.content));
      const aiScoresJson = rubric.map(({ name }, j) => ({
        name,
        score: s.scores[j],
        chunkKey:
          chunks[s.critChunks ? keys.indexOf(s.critChunks[j]) : 0].chunkKey,
        confidence: 0,
        note: s.critNotes?.[j] ?? "Bài mẫu",
      }));
      const missingCriteria = aiScoresJson
        .filter((a) => a.score <= 2)
        .map((a) => a.name);
      const triageReasons =
        [
          ["borderline_top_n", "missing_evidence"],
          ["broken_demo", "missing_evidence"],
          ["broken_demo", "score_variance"],
          ["similar_content"],
        ][i] ?? [];
      const probe = s.probe;
      await db.judgeSubmission.upsert({
        where: { id: s.id },
        update: {},
        create: {
          id: s.id,
          roundId: round.id,
          teamName: s.team,
          title: s.title,
          rawText: texts[i],
          sourceType: "public_demo",
          embeddingJson: vectors[i],
          demoUrl: probe?.url,
          webProbeJson: probe
            ? {
                status: "sample",
                mode: "manual",
                httpStatus: probe.ok ? 200 : 404,
                interactiveCount: [9, 0, 0, 4][i],
                isStaticShell: probe.isStatic,
                isBrokenOrStatic: !probe.ok || probe.isStatic,
                visionSummary: probe.desc,
                consoleErrors: [],
              }
            : undefined,
          missingCriteria,
          extractionStatus: missingCriteria.length ? "partial_missing" : "ok",
          triageReasons,
          triagePriority: Math.max(0, 80 - i * 10),
          similarRefsJson:
            i === 3
              ? [
                  {
                    teamName: "Team Pixel",
                    content: samples[1].pages[0].chunks[0].text,
                  },
                ]
              : [],
          chunks: {
            create: chunks.map((c, j) => ({
              ...c,
              embeddingJson: chunkVectors[j],
            })),
          },
          review: {
            create: {
              aiScoresJson,
              totalScore: rubric.reduce(
                (n, c, j) => n + (c.weight * s.scores[j]) / 5,
                0,
              ),
              aiFeedback: s.feedback,
              decision: s.decision,
              optInShowcase: s.optIn,
            },
          },
        },
      });
    }
    for (const [i, c] of rubric.entries()) {
      const key = "hack-issue-" + i;
      await db.themeClusterStat.upsert({
        where: { id: key },
        update: {},
        create: {
          id: key,
          roundId: id,
          criterionName: c.name,
          issueSummary: "Cần bổ sung dẫn chứng cho " + c.name,
          affectedCount: docs.filter((d) => d.scores[i] <= 2).length,
          totalChecked: docs.length,
        },
      });
    }
  }
};
