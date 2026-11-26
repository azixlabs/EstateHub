"use client";

import { PageTitle } from "@/components/dashboard/shell";
import { PropertiesTable } from "@/components/dashboard/properties-table";

export default function ModerationPage() {
  return (
    <>
      <PageTitle title="Модерация объявлений" description="Проверьте содержимое объявления в предпросмотре, затем одобрите или отклоните с комментарием" />
      <PropertiesTable mode="admin" defaultStatus="moderation" moderation />
    </>
  );
}
