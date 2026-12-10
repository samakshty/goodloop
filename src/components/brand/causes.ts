export const CAUSES = {
  blood: { label: "Blood donation", hindi: "रक्तदान", emoji: "🩸" },
  food: { label: "Food drive", hindi: "अन्नदान", emoji: "🍲" },
  clothes: { label: "Clothes drive", hindi: "वस्त्रदान", emoji: "👕" },
  education: { label: "Teaching", hindi: "शिक्षा", emoji: "📚" },
  environment: { label: "Clean-up & environment", hindi: "पर्यावरण", emoji: "🌱" },
  health: { label: "Health camp", hindi: "स्वास्थ्य", emoji: "⚕️" },
  animals: { label: "Animal welfare", hindi: "पशु सेवा", emoji: "🐾" },
  community: { label: "Community", hindi: "समुदाय", emoji: "🤝" },
} as const;

export type Cause = keyof typeof CAUSES;

/** Best-effort mapping from free text (event type / category) to a cause. Falls back to "community". */
export function causeFromText(text?: string | null): Cause {
  const t = (text ?? "").toLowerCase();
  if (/blood|donat.*camp|plasma/.test(t)) return "blood";
  if (/food|meal|ration|langar|kitchen/.test(t)) return "food";
  if (/cloth|garment|wardrobe/.test(t)) return "clothes";
  if (/teach|educat|tutor|school|literacy/.test(t)) return "education";
  if (/clean|tree|plant|environment|green|beach|river/.test(t)) return "environment";
  if (/health|medical|eye|checkup|clinic/.test(t)) return "health";
  if (/animal|dog|cat|shelter|pet/.test(t)) return "animals";
  return "community";
}
