import { createClient } from "@/lib/supabase/server";
import { SkillGroupManager } from "@/components/skills/skill-group-manager";

export default async function SkillsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("skill_groups").select("*")
    .order("display_order").order("created_at").order("id");

  return (
    <section>
      <p className="display mb-3 text-xs uppercase tracking-[0.2em] text-moss">Content / Portfolio</p>
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight">Skills / Technologies</h1>
      {error ? (
        <p role="alert" className="border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          Failed to load skill groups. Apply supabase/migrations/008_skill_groups.sql in Supabase and retry.
        </p>
      ) : <SkillGroupManager groups={data ?? []} />}
    </section>
  );
}
