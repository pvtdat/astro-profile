import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProjectForm } from "@/components/projects/project-form";
import { ArrowLeftIcon } from "@/components/icon";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: project }, { data: links }, { data: certifications }] =
    await Promise.all([
      supabase.from("projects").select("*").eq("id", id).single(),
      supabase
        .from("project_certifications")
        .select("certification_id")
        .eq("project_id", id),
      supabase
        .from("certifications")
        .select("id, title, issuer, published, skills")
        .order("display_order", { ascending: true }),
    ]);

  if (!project) notFound();

  const selectedCertificationIds = (links ?? []).map(
    (link) => link.certification_id,
  );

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
          Edit project
        </h1>
      </div>
      <ProjectForm
        project={project}
        certifications={certifications ?? []}
        selectedCertificationIds={selectedCertificationIds}
      />
    </section>
  );
}
