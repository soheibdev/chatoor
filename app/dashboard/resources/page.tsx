import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import GlobalResourcesAdminView from "@/components/admin/GlobalResourcesAdminView";

export const metadata: Metadata = { title: "Resources · Admin · CHATOOOR" };

export default function AdminResourcesPage() {
  return (
    <AdminShell title="Global Resources">
      <GlobalResourcesAdminView />
    </AdminShell>
  );
}
