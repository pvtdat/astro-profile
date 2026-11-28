import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ExperienceTable } from "@/components/experiences/experience-table";
import { PlusIcon } from "@/components/icon";

export default async function ExperiencesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .order("display_order", { ascending: true });

  return (
    <section>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="display mb-3 text-xs uppercase tracking-[0.2em] text-moss">
            Content / Portfolio
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight">
            Experiences
          </h1>
        </div>
        <Link
          href="/experiences/new"
          className="flex flex-row gap-2 bg-ink px-4 py-3 text-sm font-bold text-white hover:bg-moss"
        >
          <PlusIcon /> <span>Add experience</span>
        </Link>
      </div>
      {error ? (
        <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          Failed to load experiences. Make sure{" "}
          <code>supabase/migrations/005_experiences.sql</code> has been run in
          Supabase.
        </div>
      ) : (
        <ExperienceTable experiences={data ?? []} />
      )}
    </section>
  );
}
