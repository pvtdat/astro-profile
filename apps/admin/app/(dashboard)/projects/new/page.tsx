import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProjectForm } from "@/components/projects/project-form";
import { ArrowLeftIcon } from "@/components/icon";

export default async function NewProjectPage() {
  const supabase = await createClient();
  const { data: certifications } = await supabase
    .from("certifications")
    .select("id, title, issuer, published, skills")
    .order("display_order", { ascending: true });

  return (
    <section>
      <div className="mb-8">
        <Link
          href="/projects"
          className="group mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-moss transition-colors hover:text-ink"
        >
          <ArrowLeftIcon
            size={14}
            className="transition-transform group-hover:-translate-x-1"
          />
          <span>Back to projects</span>
        </Link>
        <h1 className="text-4xl font-extrabold tracking-tight">
          New project
        </h1>
      </div>
      <ProjectForm certifications={certifications ?? []} />
    </section>
  );
}
