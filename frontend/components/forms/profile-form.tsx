"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Camera, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Avatar, Skeleton, Switch } from "@/components/ui/misc";
import { errorMessage, fieldErrors } from "@/lib/api";
import { profileService, uploadService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";

const schema = z.object({
  name: z.string().trim().min(2, "Укажите имя").max(120),
  email: z.string().trim().email("Некорректный email"),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || (v.replace(/\D/g, "").length >= 9 && v.replace(/\D/g, "").length <= 15), "Некорректный номер"),
  position: z.string().max(120).optional(),
  bio: z.string().max(2000).optional(),
  experience_years: z.string().optional(),
  specialization: z.string().max(190).optional(),
  languages: z.string().max(190).optional(),
  whatsapp: z.string().max(32).optional(),
  telegram: z.string().max(64).optional(),
  is_public: z.boolean().optional(),
});
type Values = z.infer<typeof schema>;

/** Редактирование профиля (для риелтора — с публичной анкетой). */
export function ProfileForm() {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["profile"], queryFn: profileService.get });
  const [avatar, setAvatar] = useState<string | null | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const isRealtor = data?.user.role === "realtor";

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: data
      ? {
          name: data.user.name,
          email: data.user.email,
          phone: data.user.phone ?? "",
          position: data.realtor_profile?.position ?? "",
          bio: data.realtor_profile?.bio ?? "",
          experience_years: String(data.realtor_profile?.experience_years ?? 0),
          specialization: data.realtor_profile?.specialization ?? "",
          languages: data.realtor_profile?.languages ?? "",
          whatsapp: data.realtor_profile?.whatsapp ?? "",
          telegram: data.realtor_profile?.telegram ?? "",
          is_public: data.realtor_profile?.is_public ?? true,
        }
      : undefined,
  });

  const mutation = useMutation({
    mutationFn: (v: Values) =>
      profileService.update({
        name: v.name,
        email: v.email,
        phone: v.phone || null,
        avatar_url: avatar === undefined ? data?.user.avatar_url ?? null : avatar,
        realtor_profile: isRealtor
          ? {
              position: v.position || "Риелтор",
              bio: v.bio || null,
              experience_years: Number(v.experience_years || 0),
              specialization: v.specialization || null,
              languages: v.languages || null,
              whatsapp: v.whatsapp || null,
              telegram: v.telegram || null,
              is_public: v.is_public,
            }
          : undefined,
      }),
    onSuccess: (res) => {
      setUser(res.user);
      setAvatar(undefined);
      queryClient.setQueryData(["profile"], res);
      toast.success("Профиль сохранён");
    },
    onError: (e) => {
      Object.entries(fieldErrors(e)).forEach(([k, v]) => form.setError(k as keyof Values, { message: v }));
      toast.error(errorMessage(e));
    },
  });

  async function onAvatar(file?: File) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Файл больше 5 МБ");
    setUploading(true);
    try {
      const { url } = await uploadService.avatar(file);
      setAvatar(url);
      toast.success("Фото загружено — сохраните профиль");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (isLoading || !data) return <Skeleton className="h-96 w-full rounded-md" />;
  const errors = form.formState.errors;
  const currentAvatar = avatar === undefined ? data.user.avatar_url : avatar;

  return (
    <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-6" noValidate>
      <div className="rounded-md bg-surface p-6 shadow-soft">
        <h2 className="text-lg font-semibold">Личные данные</h2>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <Avatar src={currentAvatar} name={data.user.name} className="size-20 text-xl" />
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onAvatar(e.target.files?.[0])} />
            <Button type="button" variant="outline" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
              <Camera /> Загрузить фото
            </Button>
            {currentAvatar && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setAvatar(null)}>
                <Trash2 /> Удалить
              </Button>
            )}
          </div>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Имя" htmlFor="p-name" error={errors.name?.message} required className="sm:col-span-2">
            <Input id="p-name" aria-invalid={!!errors.name} {...form.register("name")} />
          </Field>
          <Field label="Email" htmlFor="p-email" error={errors.email?.message} required>
            <Input id="p-email" type="email" aria-invalid={!!errors.email} {...form.register("email")} />
          </Field>
          <Field label="Телефон" htmlFor="p-phone" error={errors.phone?.message}>
            <Input id="p-phone" type="tel" aria-invalid={!!errors.phone} {...form.register("phone")} />
          </Field>
        </div>
      </div>

      {isRealtor && (
        <div className="rounded-md bg-surface p-6 shadow-soft">
          <h2 className="text-lg font-semibold">Публичная анкета риелтора</h2>
          <p className="mt-1 text-sm text-muted">Эти данные видят посетители на странице риелтора и в карточках объектов.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Должность" htmlFor="p-pos">
              <Input id="p-pos" {...form.register("position")} />
            </Field>
            <Field label="Опыт, лет" htmlFor="p-exp">
              <Input id="p-exp" type="number" min={0} max={60} {...form.register("experience_years")} />
            </Field>
            <Field label="Специализация" htmlFor="p-spec">
              <Input id="p-spec" {...form.register("specialization")} />
            </Field>
            <Field label="Языки" htmlFor="p-lang">
              <Input id="p-lang" placeholder="Русский, кыргызский" {...form.register("languages")} />
            </Field>
            <Field label="WhatsApp" htmlFor="p-wa" error={errors.whatsapp?.message}>
              <Input id="p-wa" type="tel" {...form.register("whatsapp")} />
            </Field>
            <Field label="Telegram" htmlFor="p-tg">
              <Input id="p-tg" placeholder="@username" {...form.register("telegram")} />
            </Field>
            <Field label="О себе" htmlFor="p-bio" className="sm:col-span-2">
              <Textarea id="p-bio" rows={4} {...form.register("bio")} />
            </Field>
            <label className="flex items-center justify-between gap-4 rounded-sm border border-line p-4 sm:col-span-2">
              <span>
                <span className="block text-sm font-semibold">Показывать анкету на сайте</span>
                <span className="block text-xs text-muted">Если выключить, профиль исчезнет из раздела «Риелторы»</span>
              </span>
              <Switch checked={form.watch("is_public")} onCheckedChange={(c) => form.setValue("is_public", c, { shouldDirty: true })} />
            </label>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" loading={mutation.isPending}>
          <Save /> Сохранить изменения
        </Button>
      </div>
    </form>
  );
}

const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Введите текущий пароль"),
    new_password: z.string().min(8, "Минимум 8 символов").regex(/[A-Za-zА-Яа-я]/, "Добавьте буквы").regex(/\d/, "Добавьте цифры"),
    confirm: z.string(),
  })
  .refine((d) => d.new_password === d.confirm, { path: ["confirm"], message: "Пароли не совпадают" });

export function PasswordForm() {
  const form = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { current_password: "", new_password: "", confirm: "" } });
  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof passwordSchema>) => profileService.changePassword({ current_password: v.current_password, new_password: v.new_password }),
    onSuccess: () => {
      toast.success("Пароль изменён");
      form.reset();
    },
    onError: (e) => {
      Object.entries(fieldErrors(e)).forEach(([k, v]) => form.setError(k as "current_password", { message: v }));
      toast.error(errorMessage(e));
    },
  });
  const errors = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="rounded-md bg-surface p-6 shadow-soft" noValidate>
      <h2 className="text-lg font-semibold">Смена пароля</h2>
      <div className="mt-6 grid max-w-md gap-5">
        <Field label="Текущий пароль" htmlFor="pw-cur" error={errors.current_password?.message}>
          <Input id="pw-cur" type="password" autoComplete="current-password" aria-invalid={!!errors.current_password} {...form.register("current_password")} />
        </Field>
        <Field label="Новый пароль" htmlFor="pw-new" error={errors.new_password?.message} hint="Минимум 8 символов, буквы и цифры">
          <Input id="pw-new" type="password" autoComplete="new-password" aria-invalid={!!errors.new_password} {...form.register("new_password")} />
        </Field>
        <Field label="Повторите новый пароль" htmlFor="pw-conf" error={errors.confirm?.message}>
          <Input id="pw-conf" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
        </Field>
        <Button type="submit" className="justify-self-start" loading={mutation.isPending}>
          Обновить пароль
        </Button>
      </div>
    </form>
  );
}
