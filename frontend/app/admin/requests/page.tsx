"use client";

import { PageTitle } from "@/components/dashboard/shell";
import { RequestsTable } from "@/components/dashboard/requests-table";

export default function AdminRequestsPage() {
  return (
    <>
      <PageTitle title="Заявки на просмотр" description="Все заявки платформы. Администратор может изменить статус любой заявки" />
      <RequestsTable admin />
    </>
  );
}
