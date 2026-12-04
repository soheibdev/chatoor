import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";
import AuditLogsView from "@/components/admin/AuditLogsView";

export const metadata: Metadata = { title: "Audit Logs · Manager · CHATOOOR" };

export default function AdminAuditLogsPage() {
  return (
    <AdminShell title="Audit Logs">
      <AuditLogsView />
    </AdminShell>
  );
}
