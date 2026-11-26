"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Reveal } from "@/components/shared/motion";
import { useSiteInfo } from "@/hooks/use-lookups";
import { errorMessage, fieldErrors } from "@/lib/api";
import { contactService } from "@/services";

const schema = z.object({
  name: z.string().trim().min(2, "Укажите имя").max(120),
  email: z.string().trim().email("Некорректный email"),
  phone: z.string().trim().max(32).optional(),
  subject: z.string().trim().max(190).optional(),
  message: z.string().trim().min(10, "Сообщение должно содержать минимум 10 символов").max(3000),
  website: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export function ContactSection() {
  const { data: site } = useSiteInfo();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: "", email: "", phone: "", subject: "", message: "", website: "" } });
  const mutation = useMutation({
    mutationFn: contactService.send,
    onSuccess: () => {
      toast.success("Сообщение отправлено", { description: "Мы ответим в течение рабочего дня" });
      form.reset();
    },
    onError: (e) => {
      Object.entries(fieldErrors(e)).forEach(([k, v]) => form.setError(k as keyof Values, { message: v }));
      toast.error(errorMessage(e));
    },
  });
  const errors = form.formState.errors;

  return (
    <section id="contact" className="container-page scroll-mt-24 py-16 lg:py-24" aria-labelledby="contact-title">
      <div className="grid gap-12 overflow-hidden rounded-md bg-surface shadow-soft lg:grid-cols-[1fr_1.3fr]">
        <div className="bg-ink p-8 text-white sm:p-10">
          <p className="eyebrow">Обратная связь</p>
          <h2 id="contact-title" className="display mt-4 text-[2rem] leading-tight">Расскажите, что вы ищете</h2>
          <p className="mt-4 text-sm leading-relaxed text-white/60">Подберём варианты, ответим на вопросы об ипотеке и оформлении сделки. Консультация бесплатна.</p>
          <ul className="mt-10 space-y-5 text-sm">
            {site?.phone && (
              <li className="flex items-center gap-3">
                <Phone className="size-4 text-gold" aria-hidden /> {site.phone}
              </li>
            )}
            {site?.email && (
              <li className="flex items-center gap-3">
                <Mail className="size-4 text-gold" aria-hidden /> {site.email}
              </li>
            )}
            {site?.address && (
              <li className="flex items-center gap-3">
                <MapPin className="size-4 text-gold" aria-hidden /> {site.address}
              </li>
            )}
            {site?.working_hours && (
              <li className="flex items-center gap-3">
                <Clock className="size-4 text-gold" aria-hidden /> {site.working_hours}
              </li>
            )}
          </ul>
        </div>
        <Reveal className="p-6 sm:p-10 lg:pl-0">
          <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="grid gap-4 sm:grid-cols-2" noValidate>
            <Field label="Имя" htmlFor="c-name" error={errors.name?.message} required>
              <Input id="c-name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
            </Field>
            <Field label="Email" htmlFor="c-email" error={errors.email?.message} required>
              <Input id="c-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
            </Field>
            <Field label="Телефон" htmlFor="c-phone" error={errors.phone?.message}>
              <Input id="c-phone" type="tel" autoComplete="tel" placeholder="+996" {...form.register("phone")} />
            </Field>
            <Field label="Тема" htmlFor="c-subject" error={errors.subject?.message}>
              <Input id="c-subject" placeholder="Покупка, продажа, аренда…" {...form.register("subject")} />
            </Field>
            <Field label="Сообщение" htmlFor="c-message" error={errors.message?.message} required className="sm:col-span-2">
              <Textarea id="c-message" rows={5} aria-invalid={!!errors.message} {...form.register("message")} />
            </Field>
            <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...form.register("website")} />
            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted">Отправляя форму, вы соглашаетесь на обработку персональных данных.</p>
              <Button type="submit" loading={mutation.isPending}>
                <Send /> Отправить
              </Button>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
