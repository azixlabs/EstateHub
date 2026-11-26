"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dayLabel, formatNumber, monthLabel } from "@/lib/format";

/**
 * Палитра графиков (проверена валидатором dataviz: яркость, хрома, различимость при дальтонизме, контраст).
 * Порядок фиксирован: 1 — основной ряд, 2 — второй ряд, 3 — третий.
 */
export const SERIES = ["#1F7A55", "#B9853A", "#3B6FB6"] as const;
const GRID = "#ECE8E1";
const AXIS = "#747A76";

interface TooltipRow {
  name?: string | number;
  value?: number | string;
  color?: string;
}

function ChartTooltip({ active, payload, label, labelFormat }: { active?: boolean; payload?: TooltipRow[]; label?: string | number; labelFormat?: (l: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-sm border border-line bg-surface px-3 py-2 text-xs shadow-lift">
      <p className="mb-1.5 font-semibold text-ink">{labelFormat ? labelFormat(String(label)) : label}</p>
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 text-ink-soft">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden />
          {p.name}: <b className="text-ink">{formatNumber(Number(p.value))}</b>
        </p>
      ))}
    </div>
  );
}

const axisProps = { stroke: AXIS, fontSize: 11, tickLine: false, axisLine: false } as const;

/** Динамика одного показателя по дням (просмотры или заявки) — одна ось, один ряд. */
export function DailyAreaChart({ data, dataKey, name, color = SERIES[0], height = 240 }: { data: { date: string }[]; dataKey: string; name: string; color?: string; height?: number }) {
  const id = `grad-${dataKey}`;
  return (
    <div style={{ height }} role="img" aria-label={`${name} по дням за 30 дней`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="date" tickFormatter={dayLabel} {...axisProps} minTickGap={24} />
          <YAxis allowDecimals={false} {...axisProps} width={44} />
          <Tooltip content={<ChartTooltip labelFormat={dayLabel} />} cursor={{ stroke: AXIS, strokeDasharray: "3 3" }} />
          <Area type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2} fill={`url(#${id})`} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Столбцы по дням (счётные события, например заявки). */
export function DailyBarChart({ data, dataKey, name, color = SERIES[1], height = 200 }: { data: { date: string }[]; dataKey: string; name: string; color?: string; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label={`${name} по дням за 30 дней`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="date" tickFormatter={dayLabel} {...axisProps} minTickGap={24} />
          <YAxis allowDecimals={false} {...axisProps} width={44} />
          <Tooltip content={<ChartTooltip labelFormat={dayLabel} />} cursor={{ fill: "rgba(23,45,38,0.05)" }} />
          <Bar dataKey={dataKey} name={name} fill={color} radius={[4, 4, 0, 0]} maxBarSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Регистрации по месяцам: два ряда (посетители, риелторы) в стопке, с легендой. */
export function RegistrationsChart({ data, height = 260 }: { data: { month: string; visitors: number; realtors: number }[]; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label="Регистрации пользователей по месяцам">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="month" tickFormatter={monthLabel} {...axisProps} />
          <YAxis allowDecimals={false} {...axisProps} width={44} />
          <Tooltip content={<ChartTooltip labelFormat={monthLabel} />} cursor={{ fill: "rgba(23,45,38,0.05)" }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} formatter={(value) => <span style={{ color: "#2B4139" }}>{value}</span>} />
          <Bar dataKey="visitors" name="Посетители" stackId="a" fill={SERIES[0]} stroke="#fff" strokeWidth={2} maxBarSize={36} />
          <Bar dataKey="realtors" name="Риелторы" stackId="a" fill={SERIES[1]} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Горизонтальный рейтинг (категории, районы, статусы) — одна величина, один цвет, подписи значений. */
export function BarList({ items, color = SERIES[0], unit }: { items: { label: string; value: number; hint?: string }[]; color?: string; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3.5">
      {items.map((i) => (
        <li key={i.label} className="group" title={`${i.label}: ${formatNumber(i.value)}${unit ? ` ${unit}` : ""}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate font-medium text-ink">{i.label}</span>
            <span className="shrink-0 tabular-nums text-ink-soft">
              {formatNumber(i.value)}
              {unit && <span className="text-muted"> {unit}</span>}
              {i.hint && <span className="ml-2 text-xs text-muted">{i.hint}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-sand">
            <div className="h-full rounded-full transition-[width,opacity] duration-700 group-hover:opacity-85" style={{ width: `${(i.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
