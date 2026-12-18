export const skills =
  "React,Next.js,TypeScript,Python,Java,SQL,AI,Machine learning,Data analysis,Cloud,Mobile,DevOps,UI design,UX research,Figma,Illustration,Video,Writing,Marketing,Sales,Finance,Strategy,Research,Pitching,Leadership,Operations,Product,English".split(
    ",",
  );
export const profileFields = {
  name: "Full name",
  bio: "Bio",
  avatar: "Avatar URL",
  cover: "Cover photo URL",
  tribe: "Tribe",
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  birthday: "Birthday",
  gender: "Gender",
  province: "Province",
  university: "University",
  cv: "CV",
  domain: "Domain / Major",
  specialization: "Specialization",
  skills: "Skillsets",
};
export const checklist = [
  "name",
  "bio",
  "avatar",
  "province",
  "university",
  "domain",
  "specialization",
  "skills",
  "tribe",
  "birthday",
  "projects",
  "competitions",
];
export function strength(p: any) {
  return Math.round(
    (100 * checklist.filter((k) => p[k]?.length).length) / checklist.length,
  );
}
export const types = [
  "Hackathon",
  "Case Competition",
  "Pitch / Startup",
  "Research / Paper",
  "Debate / MUN",
  "Thiết kế / Sáng tạo",
];
export const categories: Record<string, string[]> = {
  "Technology & Engineering": ["AI", "Software", "Robotics"],
  "Business & Economics": ["Finance", "Strategy"],
  "Science & Research": ["Data", "Environment"],
  "Policy & Society": ["Policy", "Debate"],
  Health: ["Wellness", "Medicine"],
  "Graphic & UI Design": ["Brand", "UX", "Media", "Content", "Film", "Music"],
  Sustainability: ["Climate", "Conservation"],
  Innovation: ["Startup", "Product"],
  Education: ["Language", "Teaching", "Leadership"],
};
export const statuses = ["Open", "Upcoming", "Ongoing", "Completed"];
export const sorts = ["Default", "Closing soon", "Newest", "Trending"];
