"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Panel, PageTitle } from "@/components/dashboard/shell";
import { PasswordForm } from "@/components/forms/profile-form";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Skeleton, Switch } from "@/components/ui/misc";
import { errorMessage, fieldErrors } from "@/lib/api";
import { adminService } from "@/services";
import type { PlatformSettings } from "@/types";

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-settings"], queryFn: adminService.settings });
  const [form, setForm] = useState<PlatformSettings | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const mutation = useMutation({
    mutationFn: (body: PlatformSettings) => adminService.updateSettings(body),
    onSuccess: (s) => {
      setForm(s);
      setErrors({});
      queryClient.setQueryData(["admin-settings"], s);
      queryClient.invalidateQueries({ queryKey: ["site"] });
      queryClient.invalidateQueries({ queryKey: ["properties"] });
      toast.success("Настройки сохранены");
    },
    onError: (e) => {
      setErrors(fieldErrors(e));
      toast.error(errorMessage(e));
    },
  });

  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (isLoading || !form) return <Skeleton className="h-96 rounded-md" />;
  const set = <K extends keyof PlatformSettings>(k: K, v: PlatformSettings[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <>
      <PageTitle title="Настройки платформы" />
      <div className="max-w-3xl space-y-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate(form);
          }}
        >
          <Panel title="Общие параметры">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Курс доллара, сом" htmlFor="s-rate" error={errors.usd_rate} hint="Используется для пересчёта цен и фильтрации">
                <Input id="s-rate" type="number" step="0.01" min={1} value={form.usd_rate} onChange={(e) => set("usd_rate", Number(e.target.value))} />
              </Field>
              <Field label="Телефон агентства" htmlFor="s-phone" error={errors.site_phone}>
                <Input id="s-phone" value={form.site_phone} onChange={(e) => set("site_phone", e.target.value)} />
              </Field>
              <Field label="Email агентства" htmlFor="s-email" error={errors.site_email}>
                <Input id="s-email" type="email" value={form.site_email} onChange={(e) => set("site_email", e.target.value)} />
              </Field>
              <Field label="Часы работы" htmlFor="s-hours" error={errors.working_hours}>
                <Input id="s-hours" value={form.working_hours} onChange={(e) => set("working_hours", e.target.value)} />
              </Field>
              <Field label="Адрес офиса" htmlFor="s-addr" error={errors.site_address} className="sm:col-span-2">
                <Input id="s-addr" value={form.site_address} onChange={(e) => set("site_address", e.target.value)} />
              </Field>
              <label className="flex items-center justify-between gap-4 rounded-sm border border-line p-4 sm:col-span-2">
                <span>
                  <span className="block text-sm font-semibold">Премодерация объявлений</span>
                  <span className="block text-xs text-muted">Если выключить, объявления риелторов публикуются без проверки</span>
                </span>
                <Switch checked={form.moderation_required} onCheckedChange={(c) => set("moderation_required", c)} />
              </label>
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="submit" loading={mutation.isPending}>
                <Save /> Сохранить
              </Button>
            </div>
          </Panel>
        </form>
        <PasswordForm />
      </div>
    </>
  );
}
