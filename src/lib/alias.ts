const CAMPUS_WORDS = [
  "VIT",
  "Hostel",
  "Quad",
  "Campus",
  "Tech",
  "Vellore",
  "Katpadi",
  "GDN",
  "MEN",
  "AB",
];

const TAGS = [
  "Falcon",
  "Tiger",
  "Eagle",
  "Panther",
  "Hawk",
  "Wolf",
  "Bear",
  "Fox",
  "Lion",
  "Cobra",
  "Squad",
  "Crew",
  "Team",
  "Pack",
  "Clan",
  "Spark",
  "Storm",
  "Blaze",
  "Frost",
  "Wave",
];

function randElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randNum(): string {
  return String(Math.floor(Math.random() * 90) + 10);
}

export function generateAlias(): string {
  const campus = randElement(CAMPUS_WORDS);
  const tag = randElement(TAGS);
  const num = randNum();
  return `${campus}_${tag}_${num}`;
}
