import { requireAdmin } from "@/lib/auth/dal";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <section className="admin-wrapper">{children}</section>;
}
