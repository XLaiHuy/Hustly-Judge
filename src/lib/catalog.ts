import { categoryAliases } from "./options";

export const locations =
  "Online|Quốc tế|An Giang|Bà Rịa - Vũng Tàu|Bắc Giang|Bắc Kạn|Bạc Liêu|Bắc Ninh|Bến Tre|Bình Định|Bình Dương|Bình Phước|Bình Thuận|Cà Mau|Cần Thơ|Cao Bằng|Đà Nẵng|Đắk Lắk|Đắk Nông|Điện Biên|Đồng Nai|Đồng Tháp|Gia Lai|Hà Giang|Hà Nam|Hà Nội|Hà Tĩnh|Hải Dương|Hải Phòng|Hậu Giang|Hòa Bình|Hưng Yên|Khánh Hòa|Kiên Giang|Kon Tum|Lai Châu|Lâm Đồng|Lạng Sơn|Lào Cai|Long An|Nam Định|Nghệ An|Ninh Bình|Ninh Thuận|Phú Thọ|Phú Yên|Quảng Bình|Quảng Nam|Quảng Ngãi|Quảng Ninh|Quảng Trị|Sóc Trăng|Sơn La|Tây Ninh|Thái Bình|Thái Nguyên|Thanh Hóa|Thừa Thiên Huế|Tiền Giang|Hồ Chí Minh|Trà Vinh|Tuyên Quang|Vĩnh Long|Vĩnh Phúc|Yên Bái".split(
    "|",
  );
export const questionTypes = [
  "Short answer",
  "Paragraph",
  "Multiple choice",
  "Checkboxes",
  "Dropdown",
  "File upload",
  "Date",
  "Linear scale (1-5)",
];
export const choices = questionTypes.slice(2, 5);
export const fonts = [
  "Inter",
  "Plus Jakarta Sans",
  "Poppins",
  "Be Vietnam Pro",
  "Space Grotesk",
  "Sora",
  "Instrument Serif",
];
export const motions = ["None", "Fade in", "Float", "Pulse"];
export const effects = [
  "None",
  "Aurora",
  "Warp",
  "Grid",
  "Bokeh",
  "Ripple",
  "Mesh",
  "Glow",
  "Starfield",
  "Wave",
];
export const templates = [
  "Team competition",
  "Individual competition",
  "Freestyle",
];
export const formats = ["Online", "Offline", "Hybrid"];
export const colors = [
  "#99bcff",
  "#fb7185",
  "#fbbf24",
  "#a78bfa",
  "#5eead4",
  "#a3e635",
  "#f0abfc",
  "#38bdf8",
  "#f97316",
];
export function model(c: any) {
  return {
    ...c.info,
    id: c.id,
    title: c.title,
    host: c.host,
    description: c.description,
    category: categoryAliases[c.category] || c.category,
    type: c.type,
    deadline:
      c.info.deadline || new Date(c.deadline).toISOString().slice(0, 16),
    location: c.location,
    hostType: c.hostType,
    audience: c.audience,
    rounds: c.info.rounds || [],
    prizes: c.info.prizes || [],
    contacts: c.info.contacts || [],
    questions: c.registrationSchema,
  };
}
