"use client";

import { PageTitle } from "@/components/dashboard/shell";
import { RequestsTable } from "@/components/dashboard/requests-table";

export default function RealtorRequestsPage() {
  return (
    <>
      <PageTitle title="Заявки клиентов" description="Подтверждайте, переносите или отклоняйте заявки на просмотр" />
      <RequestsTable />
    </>
  );
}
