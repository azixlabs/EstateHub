"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Checkbox, Switch } from "@/components/ui/misc";
import { useDistricts, usePropertyTypes, useDebounce } from "@/hooks/use-lookups";
import { RENOVATION } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useCatalogParams, type FilterKey } from "./use-catalog-params";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-5 first:pt-0 last:border-0">
      <legend className="mb-3 text-[13px] font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}

/** Поле, которое обновляет URL с задержкой (не на каждое нажатие клавиши). */
function DebouncedInput({ value, onCommit, ...props }: { value: string; onCommit: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const [local, setLocal] = useState(value);
  const debounced = useDebounce(local, 500);
  useEffect(() => setLocal(value), [value]);
  useEffect(() => {
    if (debounced !== value) onCommit(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  return <Input value={local} onChange={(e) => setLocal(e.target.value)} {...props} />;
}

function Range({ minKey, maxKey, unit, placeholder }: { minKey: FilterKey; maxKey: FilterKey; unit?: string; placeholder?: [string, string] }) {
  const { params, update } = useCatalogParams();
  return (
    <div className="grid grid-cols-2 gap-2">
      <DebouncedInput
        type="number"
        inputMode="numeric"
        min={0}
        value={params[minKey] ?? ""}
        onCommit={(v) => update({ [minKey]: v })}
        placeholder={placeholder?.[0] ?? `от${unit ? `, ${unit}` : ""}`}
        aria-label={`Минимум${unit ? `, ${unit}` : ""}`}
        className="h-10"
      />
      <DebouncedInput
        type="number"
        inputMode="numeric"
        min={0}
        value={params[maxKey] ?? ""}
        onCommit={(v) => update({ [maxKey]: v })}
        placeholder={placeholder?.[1] ?? `до${unit ? `, ${unit}` : ""}`}
        aria-label={`Максимум${unit ? `, ${unit}` : ""}`}
        className="h-10"
      />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn("h-9 min-w-11 rounded-sm border px-3 text-[13px] font-semibold transition-colors", active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-soft hover:border-ink")}
    >
      {children}
    </button>
  );
}

export function CatalogFilters({ className }: { className?: string }) {
  const { params, update, reset, toggleInList, activeCount } = useCatalogParams();
  const { data: types } = usePropertyTypes();
  const { data: districts } = useDistricts();
  const list = (key: FilterKey) => (params[key] ?? "").split(",").filter(Boolean);

  return (
    <div className={cn("text-sm", className)}>
      <Group title="Поиск">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <DebouncedInput value={params.q ?? ""} onCommit={(v) => update({ q: v })} placeholder="Название, улица, район" className="h-10 pl-9" aria-label="Поиск по названию или адресу" />
        </div>
      </Group>

      <Group title="Тип сделки">
        <div className="grid grid-cols-3 gap-1 rounded-sm bg-sand p-1">
          {[
            { v: "", l: "Все" },
            { v: "sale", l: "Продажа" },
            { v: "rent", l: "Аренда" },
          ].map((o) => (
            <button
              key={o.v}
              type="button"
              aria-pressed={(params.deal ?? "") === o.v}
              onClick={() => update({ deal: o.v })}
              className={cn("h-8 rounded-xs text-[13px] font-semibold transition", (params.deal ?? "") === o.v ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink")}
            >
              {o.l}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Тип недвижимости">
        <div className="space-y-2.5">
          {types?.map((t) => (
            <label key={t.id} className="flex cursor-pointer items-center gap-2.5">
              <Checkbox checked={list("type").includes(t.slug)} onCheckedChange={() => toggleInList("type", t.slug)} />
              <span className="flex-1">{t.name}</span>
              <span className="text-xs text-muted">{t.properties_count}</span>
            </label>
          ))}
        </div>
      </Group>

      <Group title="Район">
        <div className="space-y-2.5">
          {districts?.map((d) => (
            <label key={d.id} className="flex cursor-pointer items-center gap-2.5">
              <Checkbox checked={list("district").includes(d.slug)} onCheckedChange={() => toggleInList("district", d.slug)} />
              <span className="flex-1">{d.name}</span>
              <span className="text-xs text-muted">{d.properties_count}</span>
            </label>
          ))}
        </div>
      </Group>

      <Group title="Стоимость, сом">
        <Range minKey="price_min" maxKey="price_max" placeholder={["от", "до"]} />
        <p className="mt-2 text-xs text-muted">Цены в долларах пересчитываются по курсу агентства</p>
      </Group>

      <Group title="Комнаты">
        <div className="flex flex-wrap gap-1.5">
          {[
            { v: "0", l: "Студия" },
            { v: "1", l: "1" },
            { v: "2", l: "2" },
            { v: "3", l: "3" },
            { v: "4+", l: "4+" },
          ].map((o) => (
            <Chip key={o.v} active={list("rooms").includes(o.v)} onClick={() => toggleInList("rooms", o.v)}>
              {o.l}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Площадь, м²">
        <Range minKey="area_min" maxKey="area_max" />
      </Group>

      <Group title="Этаж">
        <Range minKey="floor_min" maxKey="floor_max" />
      </Group>

      <Group title="Ремонт">
        <div className="space-y-2.5">
          {Object.entries(RENOVATION).map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2.5">
              <Checkbox checked={list("renovation").includes(value)} onCheckedChange={() => toggleInList("renovation", value)} />
              {label}
            </label>
          ))}
        </div>
      </Group>

      <Group title="Мебель">
        <div className="flex gap-1.5">
          {[
            { v: "", l: "Не важно" },
            { v: "1", l: "С мебелью" },
            { v: "0", l: "Без мебели" },
          ].map((o) => (
            <Chip key={o.v} active={(params.furnished ?? "") === o.v} onClick={() => update({ furnished: o.v })}>
              {o.l}
            </Chip>
          ))}
        </div>
      </Group>

      <Group title="Год постройки">
        <Range minKey="year_min" maxKey="year_max" placeholder={["с", "по"]} />
      </Group>

      <Group title="Доступность">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <Label htmlFor="only-available" className="cursor-pointer font-medium">
            Только доступные объекты
          </Label>
          <Switch id="only-available" checked={params.available === "1"} onCheckedChange={(c) => update({ available: c ? "1" : "" })} />
        </label>
        <p className="mt-2 text-xs text-muted">Скрыть забронированные, проданные и сданные</p>
      </Group>

      {activeCount > 0 && (
        <Button variant="outline" className="mt-2 w-full" onClick={reset}>
          <RotateCcw /> Сбросить фильтры ({activeCount})
        </Button>
      )}
    </div>
  );
}
