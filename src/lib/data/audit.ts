import { createClient } from "@/lib/supabase/server";

export type AuditEntry = {
  id: number;
  action: string;
  actorName: string;
  createdAt: string;
  code: string | null;
};

/** The latest audit rows. RLS only returns them to admins. */
export async function listAudit(limit = 20): Promise<AuditEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, action, actor_id, created_at, details")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load the audit log: ${error.message}`);

  const actorIds = [...new Set(data.map((r) => r.actor_id).filter((id): id is string => Boolean(id)))];
  const { data: profiles } = actorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", actorIds)
    : { data: [] };
  const names = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

  return data.map((r) => ({
    id: r.id,
    action: r.action,
    actorName: (r.actor_id && names.get(r.actor_id)) || "System",
    createdAt: r.created_at,
    code:
      r.details && typeof r.details === "object" && !Array.isArray(r.details) && typeof r.details.code === "string"
        ? r.details.code
        : null,
  }));
}
