"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, MapPin, Save, Send, Star, Trash2 } from "lucide-react";
import { Panel } from "@/components/dashboard/shell";
import { PropertyMap } from "@/components/property/property-map";
import { SmartImage } from "@/components/shared/smart-image";
import { Button } from "@/components/ui/button";
import { Field, Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Badge, Checkbox, Switch } from "@/components/ui/misc";
import { useAmenities, useDistricts, usePropertyTypes } from "@/hooks/use-lookups";
import { errorMessage, fieldErrors } from "@/lib/api";
import { BUILDING_TYPE, NON_RESIDENTIAL, PROPERTY_STATUS, RENOVATION } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { propertyService, uploadService } from "@/services";
import type { BuildingType, PropertyDetail, PropertyPayload, PropertyStatus, Renovation } from "@/types";

const optionalNumber = (label: string, opts: { min?: number; max?: number; int?: boolean } = {}) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || !Number.isNaN(Number(v.replace(",", "."))), `${label}: введите число`)
    .refine((v) => v === "" || !opts.int || Number.isInteger(Number(v)), `${label}: целое число`)
    .refine((v) => v === "" || opts.min === undefined || Number(v.replace(",", ".")) >= opts.min, `${label}: не меньше ${opts.min}`)
    .refine((v) => v === "" || opts.max === undefined || Number(v.replace(",", ".")) <= opts.max, `${label}: не больше ${opts.max}`);

const currentYear = new Date().getFullYear();

const schema = z
  .object({
    title: z.string().trim().min(5, "Минимум 5 символов").max(190),
    description: z.string().trim().min(20, "Опишите объект подробнее (минимум 20 символов)").max(5000),
    property_type_id: z.string().min(1, "Выберите категорию"),
    deal_type: z.enum(["sale", "rent"]),
    price: z.string().trim().min(1, "Укажите цену").refine((v) => Number(v.replace(/\s/g, "")) > 0, "Цена должна быть больше нуля"),
    currency: z.enum(["KGS", "USD"]),
    address: z.string().trim().min(5, "Укажите адрес").max(255),
    district_id: z.string().min(1, "Выберите район"),
    latitude: optionalNumber("Широта", { min: -90, max: 90 }),
    longitude: optionalNumber("Долгота", { min: -180, max: 180 }),
    area_total: z.string().trim().min(1, "Укажите площадь").refine((v) => Number(v.replace(",", ".")) > 0, "Площадь должна быть больше нуля"),
    area_living: optionalNumber("Жилая площадь", { min: 1 }),
    rooms: optionalNumber("Комнаты", { min: 0, max: 50, int: true }),
    floor: optionalNumber("Этаж", { min: -3, max: 200, int: true }),
    floors_total: optionalNumber("Этажность", { min: 1, max: 200, int: true }),
    building_type: z.string(),
    year_built: optionalNumber("Год", { min: 1900, max: currentYear + 5, int: true }),
    renovation: z.string(),
    furnished: z.boolean(),
    amenity_ids: z.array(z.number()),
  })
  .refine((d) => !d.floor || !d.floors_total || Number(d.floor) <= Number(d.floors_total), { path: ["floor"], message: "Этаж не может быть больше этажности" })
  .refine((d) => !d.area_living || Number(d.area_living.replace(",", ".")) <= Number(d.area_total.replace(",", ".")), { path: ["area_living"], message: "Жилая площадь больше общей" });

type Values = z.infer<typeof schema>;
interface Photo {
  url: string;
  is_cover: boolean;
}

const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".").replace(/\s/g, "")));

function toValues(p?: PropertyDetail): Values {
  return {
    title: p?.title ?? "",
    description: p?.description ?? "",
    property_type_id: p ? String(p.type.id) : "",
    deal_type: p?.deal_type ?? "sale",
    price: p ? String(p.price) : "",
    currency: p?.currency ?? "USD",
    address: p?.address ?? "Бишкек, ",
    district_id: p ? String(p.district.id) : "",
    latitude: p?.latitude != null ? String(p.latitude) : "",
    longitude: p?.longitude != null ? String(p.longitude) : "",
    area_total: p ? String(p.area_total) : "",
    area_living: p?.area_living != null ? String(p.area_living) : "",
    rooms: p?.rooms != null ? String(p.rooms) : "",
    floor: p?.floor != null ? String(p.floor) : "",
    floors_total: p?.floors_total != null ? String(p.floors_total) : "",
    building_type: p?.building_type ?? "",
    year_built: p?.year_built != null ? String(p.year_built) : "",
    renovation: p?.renovation ?? "cosmetic",
    furnished: p?.furnished ?? false,
    amenity_ids: p?.amenities.map((a) => a.id) ?? [],
  };
}

export function PropertyForm({ property }: { property?: PropertyDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: types } = usePropertyTypes();
  const { data: districts } = useDistricts();
  const { data: amenities } = useAmenities();
  const [photos, setPhotos] = useState<Photo[]>(property?.images.map((i) => ({ url: i.url, is_cover: i.is_cover })) ?? []);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isEdit = !!property;

  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(property) });
  const errors = form.formState.errors;
  const typeSlug = types?.find((t) => String(t.id) === form.watch("property_type_id"))?.slug;
  const residential = !typeSlug || !NON_RESIDENTIAL.includes(typeSlug);
  const lat = num(form.watch("latitude"));
  const lng = num(form.watch("longitude"));
  const selectedAmenities = form.watch("amenity_ids");

  const mutation = useMutation({
    mutationFn: ({ values, status }: { values: Values; status?: PropertyStatus }) => {
      const payload: PropertyPayload = {
        title: values.title,
        description: values.description,
        property_type_id: Number(values.property_type_id),
        district_id: Number(values.district_id),
        deal_type: values.deal_type,
        price: num(values.price)!,
        currency: values.currency,
        address: values.address,
        latitude: num(values.latitude),
        longitude: num(values.longitude),
        area_total: num(values.area_total)!,
        area_living: num(values.area_living),
        rooms: residential ? num(values.rooms) : null,
        floor: num(values.floor),
        floors_total: num(values.floors_total),
        building_type: (values.building_type || null) as BuildingType | null,
        year_built: num(values.year_built),
        renovation: values.renovation as Renovation,
        furnished: values.furnished,
        amenity_ids: values.amenity_ids,
        images: photos,
        ...(status ? { status } : {}),
      };
      return isEdit ? propertyService.update(property.id, payload) : propertyService.create(payload);
    },
    onSuccess: (p) => {
      queryClient.invalidateQueries({ queryKey: ["manage-properties"] });
      queryClient.invalidateQueries({ queryKey: ["property", p.id] });
      queryClient.invalidateQueries({ queryKey: ["realtor-stats"] });
      toast.success(isEdit ? "Изменения сохранены" : p.status === "moderation" ? "Объявление отправлено на модерацию" : p.status === "published" ? "Объявление опубликовано" : "Черновик сохранён");
      router.push("/realtor/properties");
    },
    onError: (e) => {
      const fe = fieldErrors(e);
      Object.entries(fe).forEach(([k, v]) => {
        if (k === "images") setPhotoError(v);
        else form.setError(k as keyof Values, { message: v });
      });
      toast.error(errorMessage(e));
    },
  });

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    const tooBig = list.find((f) => f.size > 5 * 1024 * 1024);
    if (tooBig) return setPhotoError(`Файл ${tooBig.name} больше 5 МБ`);
    const wrong = list.find((f) => !["image/jpeg", "image/png", "image/webp"].includes(f.type));
    if (wrong) return setPhotoError(`Файл ${wrong.name}: разрешены JPEG, PNG и WebP`);
    if (photos.length + list.length > 20) return setPhotoError("Можно добавить не более 20 фотографий");
    setPhotoError(null);
    setUploadProgress(0);
    try {
      const uploaded = await uploadService.images(list, setUploadProgress);
      setPhotos((prev) => [...prev, ...uploaded.map((u, i) => ({ url: u.url, is_cover: prev.length === 0 && i === 0 }))]);
      toast.success(`Загружено фото: ${uploaded.length}`);
    } catch (e) {
      setPhotoError(fieldErrors(e).files ?? errorMessage(e));
    } finally {
      setUploadProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function setCover(index: number) {
    setPhotos((prev) => prev.map((p, i) => ({ ...p, is_cover: i === index })));
  }
  function move(index: number, dir: -1 | 1) {
    setPhotos((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  function removePhoto(index: number) {
    setPhotos((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length && !next.some((p) => p.is_cover)) next[0] = { ...next[0], is_cover: true };
      return next;
    });
  }

  function submit(status?: PropertyStatus) {
    if (photos.length === 0) {
      setPhotoError("Добавьте хотя бы одну фотографию");
      toast.error("Добавьте хотя бы одну фотографию");
      document.getElementById("photos")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    form.handleSubmit(
      (values) => mutation.mutate({ values, status }),
      () => toast.error("Проверьте правильность заполнения формы"),
    )();
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(isEdit ? undefined : "moderation");
      }}
      className="grid gap-6 xl:grid-cols-[1fr_320px]"
      noValidate
    >
      <div className="min-w-0 space-y-6">
        <Panel title="Основная информация">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Название" htmlFor="f-title" error={errors.title?.message} required className="sm:col-span-2">
              <Input id="f-title" placeholder="Например: Трёхкомнатная квартира с видом на горы" aria-invalid={!!errors.title} {...form.register("title")} />
            </Field>
            <Field label="Категория" htmlFor="f-type" error={errors.property_type_id?.message} required>
              <NativeSelect id="f-type" aria-invalid={!!errors.property_type_id} {...form.register("property_type_id")}>
                <option value="">Выберите…</option>
                {types?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Тип сделки" required>
              <div className="grid grid-cols-2 gap-1 rounded-sm bg-sand p-1">
                {(["sale", "rent"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => form.setValue("deal_type", d)}
                    aria-pressed={form.watch("deal_type") === d}
                    className={cn("h-9 rounded-xs text-sm font-semibold transition", form.watch("deal_type") === d ? "bg-surface shadow-soft" : "text-muted")}
                  >
                    {d === "sale" ? "Продажа" : "Аренда"}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={form.watch("deal_type") === "rent" ? "Цена за месяц" : "Цена"} htmlFor="f-price" error={errors.price?.message} required>
              <Input id="f-price" inputMode="decimal" aria-invalid={!!errors.price} {...form.register("price")} />
            </Field>
            <Field label="Валюта" htmlFor="f-cur">
              <NativeSelect id="f-cur" {...form.register("currency")}>
                <option value="USD">Доллар США (USD)</option>
                <option value="KGS">Кыргызский сом (KGS)</option>
              </NativeSelect>
            </Field>
            <Field label="Описание" htmlFor="f-desc" error={errors.description?.message} required className="sm:col-span-2" hint="Расскажите о планировке, состоянии, инфраструктуре и условиях сделки">
              <Textarea id="f-desc" rows={7} aria-invalid={!!errors.description} {...form.register("description")} />
            </Field>
          </div>
        </Panel>

        <Panel title="Расположение">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Адрес" htmlFor="f-addr" error={errors.address?.message} required className="sm:col-span-2">
              <Input id="f-addr" aria-invalid={!!errors.address} {...form.register("address")} />
            </Field>
            <Field label="Район" htmlFor="f-district" error={errors.district_id?.message} required className="sm:col-span-2">
              <NativeSelect id="f-district" aria-invalid={!!errors.district_id} {...form.register("district_id")}>
                <option value="">Выберите…</option>
                {districts?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Широта" htmlFor="f-lat" error={errors.latitude?.message}>
              <Input id="f-lat" inputMode="decimal" placeholder="42.8746" {...form.register("latitude")} />
            </Field>
            <Field label="Долгота" htmlFor="f-lng" error={errors.longitude?.message}>
              <Input id="f-lng" inputMode="decimal" placeholder="74.5698" {...form.register("longitude")} />
            </Field>
          </div>
          <p className="mb-2 mt-5 flex items-center gap-1.5 text-xs text-muted">
            <MapPin className="size-3.5" aria-hidden /> Нажмите на карту, чтобы указать точное расположение
          </p>
          <div className="overflow-hidden rounded-sm border border-line">
            <PropertyMap
              single
              points={lat !== null && lng !== null ? [{ id: 1, lat, lng, label: "" }] : []}
              center={lat !== null && lng !== null ? [lat, lng] : undefined}
              zoom={lat !== null ? 14 : 12}
              onPick={(la, ln) => {
                form.setValue("latitude", String(la), { shouldValidate: true });
                form.setValue("longitude", String(ln), { shouldValidate: true });
              }}
              className="h-[300px] w-full"
            />
          </div>
        </Panel>

        <Panel title="Характеристики">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Общая площадь, м²" htmlFor="f-area" error={errors.area_total?.message} required>
              <Input id="f-area" inputMode="decimal" aria-invalid={!!errors.area_total} {...form.register("area_total")} />
            </Field>
            {residential && (
              <>
                <Field label="Жилая площадь, м²" htmlFor="f-living" error={errors.area_living?.message}>
                  <Input id="f-living" inputMode="decimal" {...form.register("area_living")} />
                </Field>
                <Field label="Комнат" htmlFor="f-rooms" error={errors.rooms?.message} hint="0 — студия">
                  <Input id="f-rooms" inputMode="numeric" {...form.register("rooms")} />
                </Field>
              </>
            )}
            {typeSlug !== "land" && (
              <>
                <Field label="Этаж" htmlFor="f-floor" error={errors.floor?.message}>
                  <Input id="f-floor" inputMode="numeric" {...form.register("floor")} />
                </Field>
                <Field label="Этажность" htmlFor="f-floors" error={errors.floors_total?.message}>
                  <Input id="f-floors" inputMode="numeric" {...form.register("floors_total")} />
                </Field>
                <Field label="Год постройки" htmlFor="f-year" error={errors.year_built?.message}>
                  <Input id="f-year" inputMode="numeric" {...form.register("year_built")} />
                </Field>
                <Field label="Тип здания" htmlFor="f-bt">
                  <NativeSelect id="f-bt" {...form.register("building_type")}>
                    <option value="">Не указан</option>
                    {Object.entries(BUILDING_TYPE).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </>
            )}
            <Field label="Ремонт" htmlFor="f-ren">
              <NativeSelect id="f-ren" {...form.register("renovation")}>
                {Object.entries(RENOVATION).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <label className="flex items-center justify-between gap-3 rounded-sm border border-line px-4 py-3 sm:col-span-2 lg:col-span-1 lg:self-end">
              <span className="text-sm font-semibold">С мебелью</span>
              <Switch checked={form.watch("furnished")} onCheckedChange={(c) => form.setValue("furnished", c)} />
            </label>
          </div>
        </Panel>

        <Panel title="Удобства">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {amenities?.map((a) => {
              const checked = selectedAmenities.includes(a.id);
              return (
                <label key={a.id} className={cn("flex cursor-pointer items-center gap-2.5 rounded-sm border px-3 py-2.5 text-sm transition", checked ? "border-forest bg-forest-soft/60" : "border-line hover:border-sand-deep")}>
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(c) => form.setValue("amenity_ids", c ? [...selectedAmenities, a.id] : selectedAmenities.filter((x) => x !== a.id))}
                  />
                  {a.name}
                </label>
              );
            })}
          </div>
        </Panel>

        <Panel title={`Фотографии · ${photos.length}`} className="scroll-mt-24">
          <div id="photos" />
          <p className="-mt-3 mb-4 text-xs text-muted">JPEG, PNG или WebP до 5 МБ, не меньше 200×150 px. Отметьте обложку звёздочкой и расставьте порядок стрелками.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p, i) => (
              <div key={p.url + i} className={cn("group relative aspect-[4/3] overflow-hidden rounded-sm bg-sand ring-2", p.is_cover ? "ring-gold" : "ring-transparent")}>
                <SmartImage src={p.url} alt={`Фото ${i + 1}`} sizes="200px" />
                {p.is_cover && <Badge className="absolute left-2 top-2 bg-gold text-ink">Обложка</Badge>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-ink/80 to-transparent p-2 pt-6 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="grid size-7 place-items-center rounded-xs bg-white/90 text-ink disabled:opacity-40" aria-label="Переместить влево">
                      <ArrowLeft className="size-3.5" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} className="grid size-7 place-items-center rounded-xs bg-white/90 text-ink disabled:opacity-40" aria-label="Переместить вправо">
                      <ArrowRight className="size-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setCover(i)} className="grid size-7 place-items-center rounded-xs bg-white/90 text-ink" aria-label="Сделать обложкой">
                      <Star className={cn("size-3.5", p.is_cover && "fill-gold text-gold")} />
                    </button>
                    <button type="button" onClick={() => removePhoto(i)} className="grid size-7 place-items-center rounded-xs bg-white/90 text-danger" aria-label="Удалить фото">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadProgress !== null}
              className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-sm border-2 border-dashed border-sand-deep text-sm text-muted transition hover:border-forest hover:text-forest"
            >
              {uploadProgress !== null ? (
                <>
                  <Loader2 className="size-6 animate-spin" aria-hidden /> {uploadProgress}%
                </>
              ) : (
                <>
                  <ImagePlus className="size-6" strokeWidth={1.5} aria-hidden /> Добавить фото
                </>
              )}
            </button>
          </div>
          <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files)} />
          {photoError && (
            <p className="mt-3 text-sm font-medium text-danger" role="alert">
              {photoError}
            </p>
          )}
        </Panel>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
        <Panel>
          {isEdit ? (
            <>
              <p className="text-xs text-muted">Текущий статус</p>
              <Badge tone={PROPERTY_STATUS[property.status].tone} dot className="mt-2">
                {PROPERTY_STATUS[property.status].label}
              </Badge>
              {property.moderation_comment && <p className="mt-3 rounded-sm bg-danger-soft p-3 text-xs text-danger">Модератор: {property.moderation_comment}</p>}
              <div className="mt-5 space-y-2">
                <Button type="submit" className="w-full" loading={mutation.isPending && !mutation.variables?.status}>
                  <Save /> Сохранить изменения
                </Button>
                {["draft", "rejected", "archived"].includes(property.status) && (
                  <Button type="button" variant="forest" className="w-full" loading={mutation.isPending && mutation.variables?.status === "moderation"} onClick={() => submit("moderation")}>
                    <Send /> Сохранить и отправить на модерацию
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold">Публикация</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">После проверки модератором объявление появится в каталоге. Черновик видите только вы.</p>
              <div className="mt-5 space-y-2">
                <Button type="submit" className="w-full" loading={mutation.isPending && mutation.variables?.status === "moderation"}>
                  <Send /> Отправить на модерацию
                </Button>
                <Button type="button" variant="outline" className="w-full" loading={mutation.isPending && mutation.variables?.status === "draft"} onClick={() => submit("draft")}>
                  <Save /> Сохранить черновик
                </Button>
              </div>
            </>
          )}
          <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => router.back()}>
            Отмена
          </Button>
        </Panel>
      </aside>
    </form>
  );
}
