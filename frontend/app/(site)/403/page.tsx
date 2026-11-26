import type { Metadata } from "next";
import { ForbiddenView } from "@/components/shared/forbidden-view";

export const metadata: Metadata = { title: "Доступ запрещён" };

export default function ForbiddenPage() {
  return <ForbiddenView />;
}
