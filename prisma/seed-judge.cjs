const { randomUUID } = require("node:crypto");
const { tfidf } = require("../src/lib/ai/nvidiaClient.ts");
const presets = require("../src/features/judge-engine/presets.json");
const {
  orbit,
  hack,
  cases,
  startup,
  research,
  policy,
  design,
} = require("./judge-samples.json");
const { practicalFix } = require("../src/features/judge-engine/feedback.ts");
const configs = [
  [
    "demo-1",
    "hack-2026",
    "Hackathon",
    8,
    hack,
    [
      "Thực tế. Đưa ra quy trình triển khai được trong sáu tuần, chi phí và giới hạn vận hành.",
      "Insight. Dẫn số liệu mô phỏng hoặc công khai, không yêu cầu quyền đọc Google Drive cá nhân hay dùng hồ sơ thật.",
      "Tầm nhìn. Xác định mốc thử, điều kiện dừng và chi phí khi mở rộng.",
      "Sáng tạo. Chỉ rõ khác biệt so với chatbot PDF và bước người dùng thực hiện sau khi nhận câu trả lời.",
      "Prototype. Demo công khai phải tương tác được, không cần tài khoản, ảnh tĩnh chỉ dùng minh họa.",
    ],
  ],
  [
    "demo-2",
    "case-2026",
    "Case Competition",
    5,
    cases,
    [
      "Insight. Tìm rào cản mua lại tại trạm nạp chất tẩy ở Cần Thơ, chỉ dùng khảo sát mô phỏng.",
      "Chiến lược. So sánh giá mỗi lần rửa và chất lượng ở cùng liều lượng, chọn kênh phù hợp từng phân khúc.",
      "Tài chính. Ngân sách tối đa 50 triệu đồng trong 6 tuần, phân bổ theo kênh và đặt ngưỡng dừng.",
      "Bằng chứng. Dùng nhóm đối chứng cùng mức giá, báo cáo tỷ lệ mua lại và giải thích sai lệch.",
    ],
  ],
  [
    "demo-1",
    "hack-final-2026",
    "Hackathon",
    3,
    [],
    [
      "Thực tế. Trình diễn trực tiếp một tác vụ trong ba phút, có phương án khi dịch vụ gián đoạn.",
      "Insight. Đối chiếu phản hồi từ hai nhóm dùng thử với vấn đề nêu ở vòng đầu.",
      "Tầm nhìn. Trình bày chi phí vận hành cho 100 người và giới hạn sử dụng dữ liệu.",
      "Sáng tạo. Chỉ ra thay đổi sau vòng sơ khảo và tác động đo được so với công cụ cũ.",
      "Prototype. Cung cấp bản chạy thử không cần đăng nhập và một kịch bản kiểm tra lỗi.",
    ],
  ],
  [
    "demo-3",
    "startup-2026",
    "Pitch / Startup",
    3,
    startup,
    [
      "Thị trường. Chọn một phân khúc trả tiền, ước lượng quy mô từ dưới lên và so sánh với đối thủ cụ thể.",
      "Mô hình kinh doanh. Nộp pitch deck nêu giá bán, lãi gộp, cách tính CAC và LTV theo cùng kỳ.",
      "Sức kéo. Phân biệt doanh thu thực thu của pilot, đơn đặt trước và tỷ lệ gia hạn.",
      "Đội ngũ. Nêu vai trò người phụ trách bán hàng và vận hành, mốc thử cùng ngưỡng ngừng đầu tư.",
    ],
  ],
  [
    "demo-4",
    "research-2026",
    "Research / Paper",
    2,
    research,
    [
      "Giả thuyết. Đặt câu hỏi có thể bác bỏ về biến động đại dương, giới hạn theo vùng và thời gian.",
      "Phương pháp. Nêu đơn vị lấy mẫu, cách xử lý quan sát thiếu và nhiễu mùa vụ.",
      "Kết quả. Báo cáo độ lớn hiệu ứng, sai số và giới hạn suy luận của tập quan sát.",
      "Khả năng tái lập. Dẫn kho dữ liệu mở, phiên bản và các bước tái tạo bảng kết quả.",
    ],
  ],
  [
    "demo-5",
    "policy-2026",
    "Debate / MUN",
    3,
    policy,
    [
      "Lập luận. Nộp văn bản lập trường về một vấn đề đô thị, chỉ rõ thẩm quyền và ngân sách triển khai.",
      "Bằng chứng. Dẫn văn bản gốc và phân biệt mục tiêu quốc tế với số liệu địa phương mô phỏng.",
      "Phản biện. Trả lời một phản đối từ nhóm chịu thiệt và đánh giá hệ quả ngoài dự kiến.",
      "Đàm phán. Đề xuất liên minh, giới hạn nhượng bộ và điều khoản giám sát sau biểu quyết.",
    ],
  ],
  [
    "demo-6",
    "design-2026",
    "Thiết kế / Sáng tạo",
    3,
    design,
    [
      "Kịch bản. Kể câu chuyện địa phương qua luồng trải nghiệm, bộ nhận diện hoặc phim ngắn có đối tượng rõ ràng.",
      "Hình ảnh. Diễn giải lựa chọn bố cục, tương phản và khả năng tiếp cận bằng thử nghiệm với người xem.",
      "Sản xuất. Nộp liên kết xem công khai, kê khai bản quyền tài nguyên, chi phí và lịch hậu kỳ.",
    ],
  ],
];
module.exports = async (db) => {
  for (const [competitionId, id, categoryType, topN, items, rules] of configs)
    await db.$transaction(
      async (tx) => {
        const { rubric, quickPicks, allowedInputs } = presets[categoryType];
        const final = id === "hack-final-2026";
        const contest = await tx.competition.findUniqueOrThrow({
          where: { id: competitionId },
        });
        const name = final ? "Round 2 — Final" : "Round 1";
        const round = await tx.round.findFirstOrThrow({
          where: { competitionId },
          orderBy: { deadline: "asc" },
          skip: final ? 1 : 0,
        });
        const briefTitle =
          contest.title + " · " + (final ? "Chung kết" : "Vòng 1");
        await tx.round.update({
          where: { id: round.id },
          data: {
            name,
            description: briefTitle,
            rules: rules.join("\n"),
            deadline: final
              ? new Date(+contest.deadline + 21 * 86400000)
              : contest.deadline,
          },
        });
        const access = { competitionId, userId: "demo-judge" };
        await tx.competitionMemberAccess.upsert({
          where: { competitionId_userId: access },
          create: { ...access, role: "JUDGE" },
          update: { role: "JUDGE" },
        });
        const vectors = tfidf(rules);
        const evidenceOrder =
          items === hack
            ? [3, 0, 3, 1, 2]
            : items === cases
              ? [0, 1, 3, 2]
              : items === policy
                ? [0, 0, 2, 3]
                : [0, 1, 2, 3];
        const config = {
          competitionId,
          competitionRoundId: round.id,
          name,
          showcasePublished: competitionId !== "demo-3",
          categoryType,
          topN,
          allowedInputs,
          rubricJson: rubric,
          quickPicksJson: quickPicks,
          personasJson: rubric.slice(0, 3).map((c) => c.name),
          briefTitle,
          briefText: rules.join("\n"),
          briefChunksJson: rules.map((content, i) => ({
            content,
            embeddingJson: vectors[i],
            citation: "Thể lệ · Mục " + (i + 1),
          })),
        };
        await tx.judgeRound.upsert({
          where: { id },
          create: { id, ...config, quickPickToken: randomUUID() },
          update: config,
        });
        // Update only the exact demo draft. Leave consent, grades and unrelated revisions intact.
        if (id === "hack-2026") {
          await tx.judgeReview.updateMany({
            where: {
              submission: {
                roundId: id,
                teamId: "seed-team-student",
                rawText: orbit.draft,
                revisionStatus: { not: "superseded" },
              },
            },
            data: { showcaseSummaryJson: orbit.profile },
          });
        }
        const docs = items.map(({ problem, solution, evidence, plan }) => ({
          problem,
          solution,
          evidence,
          plan,
        }));
        const texts = docs.map((d) => Object.values(d).join("\n"));
        if (!items.length) return;
        const embeddings = tfidf(texts);
        for (const [i, s] of items.entries()) {
          const old = await tx.judgeSubmission.findUnique({
            include: { review: true },
            where: { id: s.id },
          });
          const status = s.id === "sub_04" ? "Pending" : "Approved";
          if (
            old &&
            (old.sourceSubmissionId !== "seed-source-" + s.id ||
              old.revisionStatus === "superseded" ||
              old.sourceType !== "public_demo")
          )
            continue;
          // Model rechecks change aiModeReason even for our original fixtures.
          if (old?.review?.gradedByUserId || old?.review?.gradedByName)
            continue;
          const keepScores =
            old?.review?.humanScoresJson || old?.review?.humanFeedback;
          const teamId = "seed-team-" + s.id,
            userId = "seed-member-" + s.id,
            sourceSubmissionId = "seed-source-" + s.id;
          await tx.user.upsert({
            where: { id: userId },
            create: {
              id: userId,
              name: s.team,
              email: userId + "@example.test",
              password: randomUUID(),
              role: "STUDENT",
            },
            update: {},
          });
          await tx.demoUser.upsert({
            where: { id: userId },
            create: { id: userId },
            update: {},
          });
          await tx.team.upsert({
            where: { id: teamId },
            create: {
              id: teamId,
              competitionId,
              name: s.team,
              userId,
              skills: [],
              application: { create: { status, responses: {} } },
              members: { create: { competitionId, userId } },
            },
            update: { name: s.team, application: { update: { status } } },
          });
          const advancing = s.badge === "winner";
          const totalScore = rubric.reduce(
            (sum, c, j) => sum + (c.weight * s.scores[j]) / 5,
            0,
          );
          const links = {
            demoUrl: s.demoUrl || "",
            repoUrl: s.repoUrl || "",
            slideOrDriveUrl: s.slideOrDriveUrl
              ? new URL(
                  s.slideOrDriveUrl,
                  process.env.BASE_URL ||
                    process.env.NEXT_PUBLIC_APP_URL ||
                    "http://127.0.0.1:3217",
                ).href
              : "",
          };
          const content = {
            ...links,
            notes: texts[i],
            link: s.demoUrl || links.slideOrDriveUrl,
            teamOptInShowcase: s.consent === "approved",
          };
          await tx.submission.upsert({
            where: { id: sourceSubmissionId },
            update: content,
            create: {
              id: sourceSubmissionId,
              teamId,
              roundId: round.id,
              file: "",
              ...content,
              advancing,
              score: advancing ? totalScore : null,
              revisionStatus: advancing ? "locked" : "latest",
            },
          });
          const parts = Object.values(docs[i]),
            ev = tfidf(parts);
          const chunks = parts.map((content, j) => ({
            content,
            chunkKey: "p1_" + (j + 1),
            chunkIndex: j + 1,
            pageNumber: 1,
            embeddingJson: ev[j],
          }));
          const details = rubric.map(({ name, weight }, j) => {
            const c = chunks[evidenceOrder[j]];
            const weak =
              name === "Prototype" && !s.demoUrl
                ? "Chưa có liên kết chạy thử công khai. Người chấm chưa thể tự hoàn thành tác vụ."
                : name === "Prototype" && s.id === "sub_02"
                  ? "Đường dẫn trả lỗi 404. Người chấm không thể thử quy trình đã mô tả."
                  : name === "Prototype" && s.id === "sub_03"
                    ? "Liên kết chỉ hiển thị ảnh tĩnh. Chưa kiểm tra được phản hồi khi nhập sai."
                    : name === "Thực tế" && s.id === "sample-1"
                      ? "Đội yêu cầu quyền đọc Drive cá nhân. Phạm vi truy cập vượt quá dữ liệu cần thiết cho một lần thử."
                      : s.scores[j] <= 2
                        ? "Luồng hỏi đáp PDF dừng ở việc tìm câu trả lời. Chưa đo được người dùng tiết kiệm bao nhiêu bước so với tìm kiếm thông thường."
                        : "";
            const fatalFlaws = weak ? [weak] : [];
            return {
              name,
              weight,
              score: s.scores[j],
              verdict: s.scores[j] >= 4 ? "Thuyết phục" : "Cần xác minh",
              strengths: weak ? [] : [c.content],
              fatalFlaws,
              ruleCitation: "Thể lệ · Mục " + (j + 1) + " — " + rules[j],
              evidenceChunkKey: c.chunkKey,
              evidenceQuote: c.content,
              suggestedFix: practicalFix(name),
              confidence: 0,
            };
          });
          const review = {
            aiMode: "manual",
            aiProvider: "fallback",
            aiModeReason: "Synthetic sample",
            aiCriteriaDetailsJson: details,
            aiScoresJson: details.map((d) => ({
              name: d.name,
              score: d.score,
              chunkKey: d.evidenceChunkKey,
              note: d.suggestedFix,
              confidence: 0,
            })),
            totalScore,
            aiFeedback: s.plan,
            decision: advancing ? "selected_top_n" : "pending",
            showcaseBadge: s.badge || "none",
            optInShowcase: !!s.badge,
            showcaseSummaryJson: s.profile ?? {
              problem: s.problem,
              solution: s.solution,
              judgeHighlight: s.evidence,
              takeaway: s.plan,
            },
          };
          const twin =
            items === hack && [3, 4].includes(i) ? items[7 - i] : null;
          const missingCriteria = details
            .filter((d) => d.fatalFlaws.length)
            .map((d) => d.name);
          const data = {
            roundId: id,
            teamId,
            ownerUserId: userId,
            sourceSubmissionId,
            teamName: s.team,
            title: s.title,
            sourceType: "public_demo",
            rawText: texts[i],
            ...links,
            structuredDossierJson: docs[i],
            teamConsentStatus: s.consent || "none",
            revisionStatus: advancing ? "locked" : "latest",
            embeddingJson: embeddings[i],
            similarRefsJson: twin
              ? [{ teamName: twin.team, content: twin.solution }]
              : [],
            missingCriteria,
            triageReasons: [
              ...(twin ? ["similar_content"] : []),
              ...(missingCriteria.length ? ["missing_evidence"] : []),
            ],
            triagePriority: 0,
          };
          if (old)
            await tx.judgeSubmission.update({
              where: { id: s.id },
              data: {
                ...data,
                webProbeJson: require("@prisma/client").Prisma.DbNull,
                chunks: { deleteMany: {}, create: chunks },
                review: {
                  upsert: {
                    create: review,
                    update: keepScores
                      ? {
                          ...review,
                          totalScore: old.review.totalScore,
                          decision: old.review.decision,
                        }
                      : review,
                  },
                },
              },
            });
          else
            await tx.judgeSubmission.create({
              data: {
                id: s.id,
                ...data,
                chunks: { create: chunks },
                review: { create: review },
              },
            });
        }
      },
      { timeout: 30000 },
    );
};
