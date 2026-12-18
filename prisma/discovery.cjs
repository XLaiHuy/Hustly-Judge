// Demo-only fixtures with stable keys. Never reset read flags or edited profiles.
const bcrypt = require("bcryptjs");
const { randomUUID } = require("node:crypto");
function tile(i) {
  const [a, b] = [
    ["#3339cf", "#7fe7f9"],
    ["#056150", "#adfa96"],
    ["#ec6454", "#ffce67"],
    ["#542d95", "#f5b6ef"],
  ][i];
  const paths = [
    "M20 74Q32 15 48 50T80 26",
    "M50 76Q10 65 24 28Q70 25 50 76M50 76Q84 70 79 45Q52 40 50 76",
    "M18 70 46 21 66 67 80 42",
    "M20 36 50 18 80 36 50 54ZM20 50 50 69 80 50M20 64 50 82 80 64",
  ];
  return (
    "data:image/svg+xml;base64," +
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="' +
        a +
        '"/><stop offset="1" stop-color="' +
        b +
        '"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><circle cx="87" cy="9" r="40" fill="white" opacity=".12"/><path d="' +
        paths[i] +
        '" fill="none" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ).toString("base64")
  );
}
module.exports = async function discovery(db) {
  const userId = "demo-student",
    organizer = "demo-organizer",
    competitionId = "demo-5";
  const profile = {
    bio: "Mình thích thiết kế sản phẩm giúp sinh viên học cùng nhau.",
    province: "Đà Nẵng",
    university: "Học viện Sao Mai",
    domain: "Thiết kế",
    specialization: "Thiết kế trải nghiệm",
    tribe: "Ocea",
    skills: ["Figma", "React"],
    birthday: "2003-05-14",
    gender: "Nữ",
  };
  await db.user.updateMany({
    where: { id: userId, profile: { equals: {} } },
    data: { profile },
  });
  const people = ["Mây Lam", "Minh San", "Hạ An", "Nam Phong"];
  for (const [i, name] of people.entries()) {
    const id = "sample-" + i;
    await db.user.upsert({
      where: { id },
      update: {},
      create: {
        id,
        name,
        role: "STUDENT",
        email: id + "@example.test",
        password: await bcrypt.hash(randomUUID(), 10),
      },
    });
    const key = { userId: id, competitionId: "demo-" + (i + 1) };
    await db.match.upsert({
      where: { competitionId_userId: key },
      update: {},
      create: {
        ...key,
        info: {
          university: "Học viện Sao Mai",
          domain: "Thiết kế",
          specialization: "Sản phẩm số",
          skills: ["Figma"],
          looking: ["React"],
        },
      },
    });
  }
  for (const [id, min, max] of [
    ["demo-2", 2, 3],
    ["demo-3", 4, 4],
  ]) {
    const { info } = await db.competition.findUniqueOrThrow({ where: { id } });
    if (info.min === 1 && info.max === 5)
      await db.competition.update({
        where: { id },
        data: { info: { ...info, min, max } },
      });
  }
  const projects = [
    [
      "Lumi • Góc học tập",
      "Cùng tạo một không gian học nhóm trực tuyến có đồng hồ tập trung, chia sẻ ghi chú và lịch ôn tập.",
      "Product",
      "1-3 months",
    ],
    [
      "Mầm Xanh",
      "Kết nối các nhóm tình nguyện trồng cây và chăm sóc vườn nhỏ tại trường.",
      "Volunteer",
      "3-6 months",
    ],
    [
      "Dấu phố",
      "Ghi lại ký ức về những góc phố qua tranh minh họa và âm thanh.",
      "Creative",
      "1-2 weeks",
    ],
    [
      "Sóng học đường",
      "Khảo sát thói quen học tập và xây dựng thư viện dữ liệu mở cho sinh viên.",
      "Research",
      "6+ months",
    ],
  ];
  for (const [i, [title, description, type, duration]] of projects.entries()) {
    const id = "sample-project-" + i;
    await db.project.upsert({
      where: { id },
      update: {},
      create: {
        id,
        title,
        description,
        ownerId: "sample-" + i,
        status: i < 2 ? "Active" : "Completed",
        createdAt: new Date(Date.now() - i * 86400000),
        info: {
          duration,
          type,
          cover: tile(i),
          privacy: "Public",
          recruiting: i ? "Not yet" : "Open now",
          links: "",
        },
        roles: {
          create: i
            ? []
            : [
                {
                  title: "Thiết kế giao diện",
                  skills: "Figma",
                  description: "Thiết kế và thử nghiệm giao diện học nhóm.",
                  needed: 1,
                },
                {
                  title: "Lập trình viên",
                  skills: "React",
                  description: "Xây dựng phòng học trực tuyến.",
                  needed: 2,
                },
              ],
        },
      },
    });
    for (let j = 1; j <= 4 - i; j++) {
      const follower = {
        userId: j === 4 ? organizer : "sample-" + ((i + j) % 4),
        projectId: id,
      };
      await db.projectFollow.upsert({
        where: { projectId_userId: follower },
        update: {},
        create: follower,
      });
    }
  }
  const contest = await db.competition.findUniqueOrThrow({
    where: { id: competitionId },
    include: { rounds: true },
  });
  if (contest.rounds.every((r) => r.deadline < new Date())) {
    const deadline = new Date(Date.now() - 2 * 86400000);
    await db.competition.update({
      where: { id: competitionId },
      data: { deadline, status: "Ongoing" },
    });
    await db.round.updateMany({
      where: { competitionId, name: "Final presentation" },
      data: { start: deadline, deadline: new Date(Date.now() + 19 * 86400000) },
    });
  }
  if (
    !(await db.teamMember.findUnique({
      where: { competitionId_userId: { userId, competitionId } },
    }))
  ) {
    await db.team.create({
      data: {
        name: "Pixel Pioneers",
        competition: { connect: { id: competitionId } },
        user: {
          connectOrCreate: { where: { id: userId }, create: { id: userId } },
        },
        skills: [],
        members: { create: { userId, competitionId } },
        application: { create: { status: "Approved", responses: {} } },
      },
    });
  }
  for (const id of [userId, organizer]) {
    for (const [i, message] of [
      "Saigon Policy Forum · Đã công bố chủ đề tranh biện",
      "Lịch của Orbit AI Challenge 2026 đã thay đổi",
      "The Green Shift • Cập nhật thể lệ và các mốc thời gian",
    ].entries()) {
      const dedupe = "discovery-" + id + i;
      await db.notification.upsert({
        where: { dedupe },
        update: {message},
        create: {
          userId: id,
          message,
          dedupe,
          href: "/c/demo-" + [5, 1, 2][i],
          createdAt: new Date(Date.now() - [42, 780, 1080][i] * 60000),
          read: i === 2,
        },
      });
    }
  }
};
