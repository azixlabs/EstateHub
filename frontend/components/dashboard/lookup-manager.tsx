"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SmartImage } from "@/components/shared/smart-image";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Badge, Skeleton, Switch } from "@/components/ui/misc";
import { errorMessage, fieldErrors } from "@/lib/api";
import { adminService, type LookupInput } from "@/services";
import type { District, PropertyType } from "@/types";

type Entity = "type" | "district";
type Item = PropertyType | District;

interface LookupApi {
  list: () => Promise<Item[]>;
  create: (body: LookupInput) => Promise<Item>;
  update: (id: number, body: LookupInput) => Promise<Item>;
  remove: (id: number) => Promise<unknown>;
}

const api: Record<Entity, LookupApi> = {
  type: { list: adminService.propertyTypes, create: adminService.createPropertyType, update: adminService.updatePropertyType, remove: adminService.deletePropertyType },
  district: { list: adminService.districts, create: adminService.createDistrict, update: adminService.updateDistrict, remove: adminService.deleteDistrict },
};

interface FormState {
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: string;
  is_active: boolean;
  icon: string;
  latitude: string;
  longitude: string;
}

function toForm(item?: Item): FormState {
  return {
    name: item?.name ?? "",
    slug: item?.slug ?? "",
    description: item?.description ?? "",
    image_url: item?.image_url ?? "",
    sort_order: String(item?.sort_order ?? 0),
    is_active: item?.is_active ?? true,
    icon: item && "icon" in item ? item.icon : "building",
    latitude: item && "latitude" in item && item.latitude != null ? String(item.latitude) : "",
    longitude: item && "longitude" in item && item.longitude != null ? String(item.longitude) : "",
  };
}

function slugify(s: string) {
  const map: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ы: "y", э: "e", ю: "yu", я: "ya", ө: "o", ү: "u", ң: "n" };
  return s
    .toLowerCase()
    .split("")
    .map((c) => map[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function LookupManager({ entity, title }: { entity: Entity; title: string }) {
  const queryClient = useQueryClient();
  const key = ["admin-lookup", entity];
  const { data, isLoading, error, refetch } = useQuery({ queryKey: key, queryFn: api[entity].list });
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [form, setForm] = useState<FormState>(toForm());
  const [errors, setErrors] = useState<Record<string, string>>({});

  const open = (item: Item | "new") => {
    setEditing(item);
    setForm(toForm(item === "new" ? undefined : item));
    setErrors({});
  };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: [entity === "type" ? "property-types" : "districts"] });
  };

  const save = useMutation({
    mutationFn: () => {
      const body: LookupInput = {
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || null,
        image_url: form.image_url.trim() || null,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
        ...(entity === "type" ? { icon: form.icon || "building" } : { latitude: form.latitude ? Number(form.latitude) : null, longitude: form.longitude ? Number(form.longitude) : null }),
      };
      return editing === "new" ? api[entity].create(body) : api[entity].update((editing as Item).id, body);
    },
    onSuccess: () => {
      toast.success("Сохранено");
      invalidate();
      setEditing(null);
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.error(errorMessage(e));
    },
  });

  async function remove(item: Item) {
    try {
      await api[entity].remove(item.id);
      toast.success("Запись удалена");
      invalidate();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  const set = (k: keyof FormState, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => open("new")}>
          <Plus /> Добавить
        </Button>
      </div>
      <div className="rounded-md bg-surface shadow-soft">
        {error ? (
          <ErrorState className="m-4" message={errorMessage(error)} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : !data?.length ? (
          <EmptyState className="m-4 border-0" icon={FolderTree} title={`${title}: записей нет`} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-muted">
                  <th className="px-4 py-3 font-medium">Название</th>
                  <th className="px-3 py-3 font-medium">Идентификатор</th>
                  <th className="px-3 py-3 font-medium">Объявлений</th>
                  <th className="px-3 py-3 font-medium">Порядок</th>
                  <th className="px-3 py-3 font-medium">Статус</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr key={item.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-xs bg-sand">
                          <SmartImage src={item.image_url} alt="" sizes="56px" />
                        </div>
                        <div>
                          <p className="font-semibold">{item.name}</p>
                          {item.description && <p className="line-clamp-1 max-w-sm text-xs text-muted">{item.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs">{item.slug}</td>
                    <td className="px-3 py-3">
                      {item.total_properties} <span className="text-xs text-muted">({item.properties_count} акт.)</span>
                    </td>
                    <td className="px-3 py-3">{item.sort_order}</td>
                    <td className="px-3 py-3">
                      <Badge tone={item.is_active ? "success" : "neutral"}>{item.is_active ? "Активна" : "Скрыта"}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => open(item)} aria-label={`Редактировать ${item.name}`}>
                          <Pencil />
                        </Button>
                        <ConfirmDialog
                          title={`Удалить «${item.name}»?`}
                          description={item.total_properties > 0 ? `Запись используется в ${item.total_properties} объявлениях — сервер не позволит её удалить. Вместо этого скройте её.` : "Действие нельзя отменить."}
                          confirmLabel="Удалить"
                          destructive
                          onConfirm={() => remove(item)}
                          trigger={
                            <Button variant="ghost" size="icon-sm" className="text-danger hover:bg-danger-soft" aria-label={`Удалить ${item.name}`}>
                              <Trash2 />
                            </Button>
                          }
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <DialogHeader>
              <DialogTitle>{editing === "new" ? "Новая запись" : "Редактирование"}</DialogTitle>
            </DialogHeader>
            <DialogBody className="grid gap-4 sm:grid-cols-2">
              <Field label="Название" htmlFor="l-name" error={errors.name} required className="sm:col-span-2">
                <Input
                  id="l-name"
                  value={form.name}
                  onChange={(e) => {
                    set("name", e.target.value);
                    if (editing === "new") set("slug", slugify(e.target.value));
                  }}
                />
              </Field>
              <Field label="Идентификатор (slug)" htmlFor="l-slug" error={errors.slug} hint="Латиница, цифры, дефис" required>
                <Input id="l-slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} />
              </Field>
              <Field label="Порядок сортировки" htmlFor="l-sort" error={errors.sort_order}>
                <Input id="l-sort" type="number" min={0} value={form.sort_order} onChange={(e) => set("sort_order", e.target.value)} />
              </Field>
              <Field label="Описание" htmlFor="l-desc" error={errors.description} className="sm:col-span-2">
                <Textarea id="l-desc" rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
              <Field label="Ссылка на изображение" htmlFor="l-img" error={errors.image_url} className="sm:col-span-2">
                <Input id="l-img" value={form.image_url} onChange={(e) => set("image_url", e.target.value)} placeholder="https://…" />
              </Field>
              {entity === "district" ? (
                <>
                  <Field label="Широта центра" htmlFor="l-lat" error={errors.latitude}>
                    <Input id="l-lat" value={form.latitude} onChange={(e) => set("latitude", e.target.value)} />
                  </Field>
                  <Field label="Долгота центра" htmlFor="l-lng" error={errors.longitude}>
                    <Input id="l-lng" value={form.longitude} onChange={(e) => set("longitude", e.target.value)} />
                  </Field>
                </>
              ) : (
                <Field label="Иконка (Lucide)" htmlFor="l-icon" error={errors.icon}>
                  <Input id="l-icon" value={form.icon} onChange={(e) => set("icon", e.target.value)} />
                </Field>
              )}
              <label className="flex items-center justify-between gap-3 rounded-sm border border-line px-4 py-3 sm:col-span-2">
                <span className="text-sm font-semibold">Показывать на сайте</span>
                <Switch checked={form.is_active} onCheckedChange={(c) => set("is_active", c)} />
              </label>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Отмена
              </Button>
              <Button type="submit" loading={save.isPending}>
                Сохранить
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
