require("dotenv").config();
const db = new (require("@prisma/client").PrismaClient)();
const rows = [
  [
    "Orbit AI Challenge 2026",
    "Saigon Innovation Lab",
    "Hackathon",
    "Technology & Engineering",
    "Build a multilingual study partner that turns lecture notes into practice questions.",
    6,
  ],
  [
    "The Green Shift • Business Case 2026",
    "Delta Business School",
    "Case Competition",
    "Business & Economics",
    "Design a refill network for independent stores across the Mekong Delta.",
    4,
  ],
  [
    "Launchpad Vietnam • Startup Pitch",
    "Founders Circle",
    "Pitch / Startup",
    "Business & Economics",
    "Pitch an accessible financial tool for student founders.",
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
    "Pixel Sprint",
    "Design Collective",
    "Hackathon",
    "Graphic & UI Design",
    "Prototype a more accessible public transit map.",
    -6,
  ],
  [
    "Future Cities Forum",
    "Metro Academy",
    "Debate / MUN",
    "Policy & Society",
    "Debate a proposal for shared urban spaces.",
    -45,
  ],
];
async function seed() {
  for (const role of ["STUDENT", "ORGANIZER"]) {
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
      update: { ownerId },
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
  await db.competition.upsert({
    where: { id: "demo-draft" },
    update: {},
    create: {
      id: "demo-draft",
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
      where: { competitionId: id, name: "Final presentation", start: null },
      data: { start: sample.deadline },
    });
    const c = await db.competition.findUnique({ where: { id } });
    if (!Object.keys(c.info).length)
      await db.competition.update({
        where: { id },
        data: {
          info: {
            format: i % 3 === 2 ? "Online" : "Offline",
            sub: ["AI", "Strategy", "Finance", "Data", "UX", "Debate"][i],
            min: 1,
            max: 5,
            template: "Team competition",
          },
        },
      });
  }
  await require("./discovery.cjs")(db);
  await require("./seed-judge.cjs")(db);
  console.log("Competitions:", await db.competition.count());
}
seed()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
