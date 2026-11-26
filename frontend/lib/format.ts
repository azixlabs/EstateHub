import type { Currency, DealType } from "@/types";

const nf = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

export function formatNumber(value: number): string {
  return nf.format(value).replace(/ | /g, " ");
}

export function formatMoney(value: number, currency: Currency): string {
  const n = formatNumber(Math.round(value));
  return currency === "USD" ? `$${n}` : `${n} сом`;
}

/** Основная цена объекта + приведённая во вторую валюту. */
export function formatPrice(p: { price: number; currency: Currency; price_kgs: number; price_usd: number; deal_type?: DealType }) {
  const main = formatMoney(p.price, p.currency);
  const secondary = p.currency === "USD" ? formatMoney(p.price_kgs, "KGS") : formatMoney(p.price_usd, "USD");
  const suffix = p.deal_type === "rent" ? " / мес" : "";
  return { main: main + suffix, secondary: "≈ " + secondary + suffix };
}

export function formatCompactKgs(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1).replace(".", ",")} млн`;
  if (value >= 1_000) return `${Math.round(value / 1_000)} тыс.`;
  return formatNumber(value);
}

export function formatArea(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1).replace(".", ",")} м²`;
}

function parseDate(value: string): Date {
  // MySQL возвращает «YYYY-MM-DD HH:MM:SS» — приводим к ISO
  return new Date(value.includes("T") ? value : value.replace(" ", "T"));
}

export function formatDate(value: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }): string {
  if (!value) return "—";
  return parseDate(value).toLocaleDateString("ru-RU", opts);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = parseDate(value);
  return `${d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}, ${d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
}

export function formatRelative(value: string): string {
  const diff = (Date.now() - parseDate(value).getTime()) / 1000;
  if (diff < 60) return "только что";
  if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} дн назад`;
  return formatDate(value, { day: "numeric", month: "short" });
}

export function todayIso(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function roomsLabel(rooms: number | null): string | null {
  if (rooms === null) return null;
  if (rooms === 0) return "Студия";
  return `${rooms}-комн.`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("ru-RU", { month: "short" }).replace(".", "");
}

export function dayLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }).replace(".", "");
}
