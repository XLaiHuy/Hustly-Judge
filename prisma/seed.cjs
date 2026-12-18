require("dotenv").config();
const db = new (require("@prisma/client").PrismaClient)();
const rows = [
  [
    "Orbit AI Challenge 2026",
    "Saigon Innovation Lab",
    "Hackathon",
    "Technology & Engineering",
    "Build a working AI tool for a campus problem. Demonstrate a task with public or synthetic data.",
    6,
  ],
  [
    "The Green Shift · Business Case",
    "Delta Business School",
    "Case Competition",
    "Business & Economics",
    "Design a refill network for independent stores across the Mekong Delta.",
    4,
  ],
  [
    "Launchpad Vietnam · Startup Pitch",
    "Founders Circle",
    "Pitch / Startup",
    "Business & Economics",
    "Show how a paid pilot can grow into a sustainable business.",
    11,
  ],
  [
    "Ocean Data Fellowship",
    "Coastal University",
    "Research / Paper",
    "Science & Research",
    "Map seasonal changes in coastal water quality.",
    15,
  ],
  [
    "Saigon Policy Forum · MUN",
    "Metro Academy",
    "Debate / MUN",
    "Policy & Society",
    "Negotiate a measurable city policy with a coalition and a budget.",
    17,
  ],
  [
    "Hustly Design & Film Jam",
    "Design Collective",
    "Thiết kế / Sáng tạo",
    "Graphic & UI Design",
    "Tell a local story through an accessible experience, identity or short film.",
    20,
  ],
];
async function seed() {
  for (const role of ["STUDENT", "ORGANIZER", "JUDGE"]) {
    const id = "demo-" + role.toLowerCase();
    await db.user.upsert({
      where: { id },
      update: {},
      create: {
        id,
        role,
        name: "Demo " + role,
        email: id + "@example.test",
        password: await require("bcryptjs").hash(
          require("crypto").randomUUID(),
          10,
        ),
      },
    });
  }
  const ownerId = "demo-organizer";
  for (const [
    i,
    [title, host, type, category, description, days],
  ] of rows.entries()) {
    const deadline = new Date(Date.now() + days * 86400000);
    const id = "demo-" + (i + 1);
    const data = {
      id,
      ownerId,
      title,
      host,
      type,
      category,
      description,
      deadline,
      hostType: i % 2 ? "University" : "Community",
      audience: i % 2 ? "University Student" : "Everyone",
      location: ["Ho Chi Minh City", "Ha Noi", "Online"][i % 3],
      status: days > 0 ? "Open" : days > -20 ? "Ongoing" : "Completed",
      prize: (6 - i) * 10 + "M VND",
      views: [3260, 4850, 2190, 1620, 720, 410][i],
    };
    await db.competition.upsert({
      where: { id },
      update: data,
      create: {
        ...data,
        rounds: {
          create: [
            { name: "Registration", deadline },
            {
              name: "Final presentation",
              deadline: new Date(+deadline + 21 * 86400000),
            },
          ],
        },
      },
    });
  }
  const drafts =
    process.env.JUDGE_TEST === "1"
      ? ["demo-draft", "qa-film", "qa-privacy"]
      : ["demo-draft"];
  for (const id of drafts)
    await db.competition.upsert({
      where: { id },
      update: {},
      create: {
        id,
        ...(id.startsWith("qa-")
          ? {
              rounds: {
                create: {
                  name: "Round 1",
                  deadline: new Date(Date.now() + 864000000),
                },
              },
            }
          : {}),
        ownerId,
        title: "Campus Sprint",
        host: "Orbit Lab",
        description: "Build a campus tool",
        category: "Technology & Engineering",
        type: "Hackathon",
        location: "Online",
        hostType: "Community",
        audience: "Everyone",
        deadline: new Date(Date.now() + 864000000),
        prize: "",
        status: "DRAFT",
      },
    });
  for (let i = 0; i < rows.length; i++) {
    const id = "demo-" + (i + 1);
    const sample = await db.competition.findUniqueOrThrow({ where: { id } });
    await db.round.updateMany({
      where: {
        competitionId: id,
        name: { in: ["Final presentation", "Round 2 — Final"] },
      },
      data: {
        start: sample.deadline,
        deadline: new Date(+sample.deadline + 21 * 86400000),
      },
    });
    const c = await db.competition.findUnique({ where: { id } });
    if (!Object.keys(c.info).length || i >= 4)
      await db.competition.update({
        where: { id },
        data: {
          info: {
            format: i % 3 === 2 ? "Online" : "Offline",
            sub: ["AI", "Strategy", "Finance", "Data", "Debate", "UX"][i],
            min: 1,
            max: 5,
            template: "Team competition",
          },
        },
      });
  }
  await require("./discovery.cjs")(db);
  const student = { competitionId: "demo-1", userId: "demo-student" };
  const member = await db.teamMember.findUnique({
    where: { competitionId_userId: student },
  });
  if (!member) {
    await db.team.create({
      data: {
        id: "seed-team-student",
        ...student,
        name: "Orbit Workshop",
        skills: [],
        members: { create: student },
        application: { create: { status: "Approved", responses: {} } },
      },
    });
  } else if (member.teamId === "seed-team-student") {
    await db.application.update({
      where: { teamId: member.teamId },
      data: { status: "Approved" },
    });
  }
  await require("./seed-judge.cjs")(db);
  console.log("Competitions:", await db.competition.count());
}
seed()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
