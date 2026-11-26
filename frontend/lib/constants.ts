import type { BuildingType, PropertyStatus, Renovation, RequestStatus } from "@/types";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "gold";

export const PROPERTY_STATUS: Record<PropertyStatus, { label: string; tone: Tone }> = {
  draft: { label: "Черновик", tone: "neutral" },
  moderation: { label: "На модерации", tone: "info" },
  published: { label: "Опубликован", tone: "success" },
  reserved: { label: "Забронирован", tone: "warning" },
  sold: { label: "Продан", tone: "gold" },
  rented: { label: "Сдан в аренду", tone: "gold" },
  rejected: { label: "Отклонён", tone: "danger" },
  archived: { label: "Архивирован", tone: "neutral" },
};

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: Tone }> = {
  new: { label: "Новая", tone: "info" },
  in_review: { label: "На рассмотрении", tone: "warning" },
  confirmed: { label: "Подтверждена", tone: "success" },
  rejected: { label: "Отклонена", tone: "danger" },
  completed: { label: "Просмотр состоялся", tone: "gold" },
  cancelled: { label: "Отменена", tone: "neutral" },
};

export const RENOVATION: Record<Renovation, string> = {
  none: "Без отделки",
  rough: "Черновая отделка",
  cosmetic: "Косметический ремонт",
  euro: "Евроремонт",
  designer: "Дизайнерский ремонт",
};

export const BUILDING_TYPE: Record<BuildingType, string> = {
  monolith: "Монолит",
  brick: "Кирпич",
  panel: "Панель",
  block: "Блочный",
  wood: "Дерево",
  other: "Другое",
};

export const DEAL_LABEL = { sale: "Продажа", rent: "Аренда" } as const;

export const SORT_OPTIONS = [
  { value: "newest", label: "Сначала новые" },
  { value: "price_asc", label: "Сначала дешёвые" },
  { value: "price_desc", label: "Сначала дорогие" },
  { value: "popular", label: "По популярности" },
  { value: "area_desc", label: "По площади" },
] as const;

export const PRICE_PRESETS: Record<"sale" | "rent", { label: string; min?: number; max?: number }[]> = {
  sale: [
    { label: "До 5 млн сом", max: 5_000_000 },
    { label: "5–10 млн сом", min: 5_000_000, max: 10_000_000 },
    { label: "10–20 млн сом", min: 10_000_000, max: 20_000_000 },
    { label: "От 20 млн сом", min: 20_000_000 },
  ],
  rent: [
    { label: "До 40 000 сом", max: 40_000 },
    { label: "40–80 тыс. сом", min: 40_000, max: 80_000 },
    { label: "80–150 тыс. сом", min: 80_000, max: 150_000 },
    { label: "От 150 000 сом", min: 150_000 },
  ],
};

/** Типы недвижимости без комнат и этажей */
export const NON_RESIDENTIAL = ["land", "commercial", "offices"];
