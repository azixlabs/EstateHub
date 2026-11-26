"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { SmartImage } from "@/components/shared/smart-image";
import { homeForRole, useAuth } from "@/hooks/use-auth";
import { errorMessage, fieldErrors } from "@/lib/api";

const AUTH_IMAGE = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80";

function safeNext(next: string | null): string | null {
  // разрешаем только внутренние относительные пути
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} className="pr-11" {...props} />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-sm text-muted hover:text-ink" aria-label={show ? "Скрыть пароль" : "Показать пароль"}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="container-page grid min-h-[calc(100dvh-73px)] gap-10 py-10 lg:grid-cols-[1fr_1fr] lg:py-14">
      <div className="flex flex-col justify-center lg:pr-10">
        <div className="mx-auto w-full max-w-md">
          <h1 className="display text-[2.3rem] leading-tight">{title}</h1>
          <p className="mt-3 text-[15px] text-muted">{subtitle}</p>
          <div className="mt-10">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden rounded-md lg:block">
        <SmartImage src={AUTH_IMAGE} alt="Современный дом" sizes="50vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
        <blockquote className="absolute inset-x-10 bottom-10 text-white">
          <p className="display text-[1.7rem] leading-snug">«Дом — это не место на карте, а то, как вы себя в нём чувствуете».</p>
          <footer className="mt-3 text-sm text-white/70">Команда EstateHub</footer>
        </blockquote>
      </div>
    </div>
  );
}

const loginSchema = z.object({
  email: z.string().trim().email("Введите корректный email"),
  password: z.string().min(1, "Введите пароль"),
});

const DEMO = [
  { label: "Администратор", email: "admin@estatehub.test", password: "Admin123!" },
  { label: "Риелтор", email: "realtor@estatehub.test", password: "Realtor123!" },
  { label: "Посетитель", email: "user@estatehub.test", password: "User123!" },
];

export function LoginForm() {
  const { login, user } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  useEffect(() => {
    if (user) router.replace(next ?? homeForRole(user.role));
  }, [user, next, router]);

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setFormError(null);
    try {
      const u = await login(values.email, values.password);
      toast.success(`Добро пожаловать, ${u.name.split(" ")[0]}!`);
      router.replace(next ?? homeForRole(u.role));
    } catch (e) {
      setFormError(errorMessage(e, "Не удалось войти"));
    }
  }

  const errors = form.formState.errors;
  return (
    <>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {formError && (
          <p className="rounded-sm border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
            {formError}
          </p>
        )}
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
        </Field>
        <Field label="Пароль" htmlFor="password" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register("password")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          <LogIn /> Войти
        </Button>
        <p className="text-center text-sm text-muted">
          Нет аккаунта?{" "}
          <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-forest hover:underline">
            Зарегистрироваться
          </Link>
        </p>
      </form>
      <div className="mt-10 rounded-md border border-dashed border-sand-deep p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Демонстрационные аккаунты</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {DEMO.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => {
                form.setValue("email", d.email);
                form.setValue("password", d.password);
              }}
              className="rounded-sm border border-line bg-surface px-3 py-2 text-left text-xs transition hover:border-ink"
            >
              <span className="block font-semibold text-ink">{d.label}</span>
              <span className="block truncate text-muted">{d.email}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Укажите имя").max(120),
    email: z.string().trim().email("Введите корректный email"),
    phone: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || (v.replace(/\D/g, "").length >= 9 && v.replace(/\D/g, "").length <= 15), "Некорректный номер телефона"),
    password: z
      .string()
      .min(8, "Минимум 8 символов")
      .max(72)
      .regex(/[A-Za-zА-Яа-я]/, "Пароль должен содержать буквы")
      .regex(/\d/, "Пароль должен содержать цифры"),
    password_confirmation: z.string(),
  })
  .refine((d) => d.password === d.password_confirmation, { path: ["password_confirmation"], message: "Пароли не совпадают" });

export function RegisterForm() {
  const { register: registerUser, user } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", phone: "", password: "", password_confirmation: "" },
  });

  useEffect(() => {
    if (user) router.replace(next ?? homeForRole(user.role));
  }, [user, next, router]);

  async function onSubmit(values: z.infer<typeof registerSchema>) {
    setFormError(null);
    try {
      await registerUser({ name: values.name, email: values.email, phone: values.phone || undefined, password: values.password });
      toast.success("Аккаунт создан");
      router.replace(next ?? "/account");
    } catch (e) {
      Object.entries(fieldErrors(e)).forEach(([k, v]) => form.setError(k as "email", { message: v }));
      setFormError(errorMessage(e, "Не удалось зарегистрироваться"));
    }
  }

  const errors = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {formError && (
        <p className="rounded-sm border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
          {formError}
        </p>
      )}
      <Field label="Имя и фамилия" htmlFor="name" error={errors.name?.message} required>
        <Input id="name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" htmlFor="email" error={errors.email?.message} required>
          <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
        </Field>
        <Field label="Телефон" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="+996" aria-invalid={!!errors.phone} {...form.register("phone")} />
        </Field>
      </div>
      <Field label="Пароль" htmlFor="password" error={errors.password?.message} hint="Минимум 8 символов, буквы и цифры" required>
        <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
      </Field>
      <Field label="Повторите пароль" htmlFor="password_confirmation" error={errors.password_confirmation?.message} required>
        <PasswordInput id="password_confirmation" autoComplete="new-password" aria-invalid={!!errors.password_confirmation} {...form.register("password_confirmation")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
        <UserPlus /> Создать аккаунт
      </Button>
      <p className="text-center text-sm text-muted">
        Уже есть аккаунт?{" "}
        <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-forest hover:underline">
          Войти
        </Link>
      </p>
      <p className="text-center text-xs text-muted">Регистрация доступна для посетителей. Риелторов добавляет администратор агентства.</p>
    </form>
  );
}
