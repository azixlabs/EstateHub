"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { useDistricts, usePropertyTypes } from "@/hooks/use-lookups";
import { PRICE_PRESETS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function QuickSearch({ className }: { className?: string }) {
  const router = useRouter();
  const { data: types } = usePropertyTypes();
  const { data: districts } = useDistricts();
  const [deal, setDeal] = useState<"sale" | "rent">("sale");
  const [type, setType] = useState("");
  const [district, setDistrict] = useState("");
  const [price, setPrice] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({ deal });
    if (type) params.set("type", type);
    if (district) params.set("district", district);
    if (price !== "") {
      const preset = PRICE_PRESETS[deal][Number(price)];
      if (preset.min) params.set("price_min", String(preset.min));
      if (preset.max) params.set("price_max", String(preset.max));
    }
    router.push(`/catalog?${params.toString()}`);
  }

  const fieldCls = "h-12 border-0 bg-transparent px-0 text-[15px] font-semibold shadow-none hover:border-0 focus:ring-0";

  return (
    <form onSubmit={submit} className={cn("rounded-md bg-surface p-2 shadow-lift", className)} aria-label="Быстрый поиск недвижимости">
      <div className="flex gap-1 p-1" role="tablist" aria-label="Тип сделки">
        {(["sale", "rent"] as const).map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={deal === d}
            onClick={() => {
              setDeal(d);
              setPrice("");
            }}
            className={cn("rounded-sm px-4 py-2 text-[13px] font-semibold transition-colors", deal === d ? "bg-ink text-white" : "text-muted hover:text-ink")}
          >
            {d === "sale" ? "Купить" : "Арендовать"}
          </button>
        ))}
      </div>
      <div className="grid gap-px overflow-hidden rounded-sm bg-line sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="flex flex-col bg-surface px-4 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Тип недвижимости</span>
          <NativeSelect value={type} onChange={(e) => setType(e.target.value)} className={fieldCls}>
            <option value="">Любой</option>
            {types?.map((t) => (
              <option key={t.id} value={t.slug}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="flex flex-col bg-surface px-4 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Район</span>
          <NativeSelect value={district} onChange={(e) => setDistrict(e.target.value)} className={fieldCls}>
            <option value="">Весь Бишкек</option>
            {districts?.map((d) => (
              <option key={d.id} value={d.slug}>
                {d.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="flex flex-col bg-surface px-4 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Стоимость</span>
          <NativeSelect value={price} onChange={(e) => setPrice(e.target.value)} className={fieldCls}>
            <option value="">Любая</option>
            {PRICE_PRESETS[deal].map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </NativeSelect>
        </label>
        <div className="flex items-stretch bg-surface p-2 sm:col-span-2 lg:col-span-1">
          <Button type="submit" size="lg" className="w-full lg:w-auto">
            <Search /> Найти
          </Button>
        </div>
      </div>
    </form>
  );
}
