"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Search, ShieldCheck, Unlock, Users } from "lucide-react";
import { PageTitle } from "@/components/dashboard/shell";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState, ErrorState, Pagination } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { Avatar, Badge, Skeleton } from "@/components/ui/misc";
import { useDebounce } from "@/hooks/use-lookups";
import { errorMessage } from "@/lib/api";
import { formatDate, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adminService } from "@/services";
import { useAuthStore } from "@/stores/auth-store";
import type { Role } from "@/types";

const ROLE_LABEL: Record<Role, string> = { admin: "Администратор", realtor: "Риелтор", user: "Посетитель" };

export default function AdminUsersPage() {
  const me = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(q, 400);
  const { data, isLoading, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ["admin-users", debounced, role, status, page],
    queryFn: () => adminService.users({ q: debounced, role, status, page }),
    placeholderData: keepPreviousData,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
  };
  const roleMutation = useMutation({
    mutationFn: ({ id, r }: { id: number; r: Role }) => adminService.setUserRole(id, r),
    onSuccess: (u) => {
      toast.success(`Роль изменена: ${ROLE_LABEL[u.role]}`);
      invalidate();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  async function toggleBlock(id: number, blocked: boolean) {
    try {
      await adminService.setUserStatus(id, blocked ? "active" : "blocked");
      toast.success(blocked ? "Пользователь разблокирован" : "Пользователь заблокирован");
      invalidate();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageTitle title="Пользователи" description="Роли, блокировка и активность аккаунтов" />
      <div className="rounded-md bg-surface shadow-soft">
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="Имя, email или телефон" className="h-10 pl-9" aria-label="Поиск пользователей" />
          </div>
          <NativeSelect value={role} onChange={(e) => (setRole(e.target.value), setPage(1))} className="h-10" aria-label="Роль">
            <option value="">Все роли</option>
            {Object.entries(ROLE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} className="h-10" aria-label="Статус">
            <option value="">Все статусы</option>
            <option value="active">Активные</option>
            <option value="blocked">Заблокированные</option>
          </NativeSelect>
        </div>
        {error ? (
          <ErrorState className="m-4" message={errorMessage(error)} onRetry={() => refetch()} />
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : !data?.data.length ? (
          <EmptyState className="m-4 border-0" icon={Users} title="Пользователи не найдены" />
        ) : (
          <div className={cn("transition-opacity", isPlaceholderData && "opacity-60")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    <th className="px-4 py-3 font-medium">Пользователь</th>
                    <th className="px-3 py-3 font-medium">Роль</th>
                    <th className="px-3 py-3 font-medium">Статус</th>
                    <th className="px-3 py-3 font-medium">Активность</th>
                    <th className="px-3 py-3 font-medium">Регистрация</th>
                    <th className="px-4 py-3 text-right font-medium">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((u) => {
                    const self = u.id === me?.id;
                    const blocked = u.status === "blocked";
                    return (
                      <tr key={u.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar src={u.avatar_url} name={u.name} className="size-9 text-xs" />
                            <div className="min-w-0">
                              <p className="font-semibold">
                                {u.name} {self && <span className="text-xs font-normal text-muted">(вы)</span>}
                              </p>
                              <p className="text-xs text-muted">
                                {u.email}
                                {u.phone ? ` · ${u.phone}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <NativeSelect
                            value={u.role}
                            disabled={self || roleMutation.isPending}
                            onChange={(e) => roleMutation.mutate({ id: u.id, r: e.target.value as Role })}
                            className="h-9 w-40 text-[13px]"
                            aria-label={`Роль пользователя ${u.name}`}
                          >
                            {Object.entries(ROLE_LABEL).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </NativeSelect>
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={blocked ? "danger" : "success"} dot>
                            {blocked ? "Заблокирован" : "Активен"}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">
                          {u.role === "realtor" ? `${u.properties_count} объявл.` : `${u.requests_count} заявок`}
                          <br />
                          {u.last_login_at ? `вход ${formatRelative(u.last_login_at)}` : "не входил"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">{formatDate(u.created_at)}</td>
                        <td className="px-4 py-3 text-right">
                          {!self && (
                            <ConfirmDialog
                              title={blocked ? "Разблокировать пользователя?" : "Заблокировать пользователя?"}
                              description={blocked ? `${u.name} снова сможет входить в аккаунт.` : `${u.name} будет немедленно разлогинен и не сможет войти.`}
                              confirmLabel={blocked ? "Разблокировать" : "Заблокировать"}
                              destructive={!blocked}
                              onConfirm={() => toggleBlock(u.id, blocked)}
                              trigger={
                                <Button variant={blocked ? "outline" : "ghost"} size="sm" className={blocked ? "" : "text-danger hover:bg-danger-soft"}>
                                  {blocked ? <Unlock /> : <Ban />} {blocked ? "Разблокировать" : "Заблокировать"}
                                </Button>
                              }
                            />
                          )}
                          {self && (
                            <span className="inline-flex items-center gap-1 text-xs text-muted">
                              <ShieldCheck className="size-3.5" aria-hidden /> текущий аккаунт
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row">
              <p className="text-xs text-muted">Всего: {data.meta.total}</p>
              <Pagination page={page} lastPage={data.meta.last_page} onChange={setPage} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
