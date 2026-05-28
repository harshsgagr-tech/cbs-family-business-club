export const EVENT_CATEGORIES = [
  "PANEL",
  "MIXER",
  "TREK",
  "SOCIAL",
  "WORKSHOP",
  "SPEAKER",
  "ALUMNI",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const CATEGORY_META: Record<
  EventCategory,
  { label: string; plural: string; tokenClass: string; dotClass: string }
> = {
  PANEL: {
    label: "Panel",
    plural: "Panels",
    tokenClass: "text-category-panel",
    dotClass: "bg-category-panel",
  },
  MIXER: {
    label: "Mixer",
    plural: "Mixers",
    tokenClass: "text-category-mixer",
    dotClass: "bg-category-mixer",
  },
  TREK: {
    label: "Trek",
    plural: "Treks",
    tokenClass: "text-category-trek",
    dotClass: "bg-category-trek",
  },
  SOCIAL: {
    label: "Social",
    plural: "Socials",
    tokenClass: "text-category-social",
    dotClass: "bg-category-social",
  },
  WORKSHOP: {
    label: "Workshop",
    plural: "Workshops",
    tokenClass: "text-category-workshop",
    dotClass: "bg-category-workshop",
  },
  SPEAKER: {
    label: "Guest Speaker",
    plural: "Guest Speakers",
    tokenClass: "text-category-speaker",
    dotClass: "bg-category-speaker",
  },
  ALUMNI: {
    label: "Alumni",
    plural: "Alumni Events",
    tokenClass: "text-category-alumni",
    dotClass: "bg-category-alumni",
  },
};

export function categoryFromString(value: string | null | undefined): EventCategory {
  if (!value) return "PANEL";
  const upper = value.toUpperCase();
  return (EVENT_CATEGORIES as readonly string[]).includes(upper)
    ? (upper as EventCategory)
    : "PANEL";
}
