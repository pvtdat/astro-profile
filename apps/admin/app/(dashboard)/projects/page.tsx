import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  ProjectTable,
  type ProjectRow,
} from "@/components/projects/project-table";
import { PlusIcon } from "@/components/icon";

type ProjectWithJoin = Omit<ProjectRow, "relatedCertifications"> & {
  project_certifications?: Array<{
    certification: {
      id: string;
      title: string;
      issuer: string;
    } | null;
  }>;
};

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(
      "*, project_certifications(certification:certifications(id, title, issuer))",
    )
    .order("display_order", { ascending: true });

  const projects: ProjectRow[] = ((data ?? []) as ProjectWithJoin[]).map(
    ({ project_certifications, ...project }) => ({
      ...project,
      relatedCertifications: (project_certifications ?? [])
        .map((item) => item.certification)
        .filter(
          (
            cert,
          ): cert is { id: string; title: string; issuer: string } =>
            Boolean(cert),
        ),
    }),
  );

  return (
    <section>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="display mb-3 text-xs uppercase tracking-[0.2em] text-moss">
            Content / Portfolio
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight">Projects</h1>
        </div>
        <Link
          href="/projects/new"
          className="flex flex-row gap-2 bg-ink px-4 py-3 text-sm font-bold text-white hover:bg-moss"
        >
          <PlusIcon /> <span>Add project</span>
        </Link>
      </div>
      {error ? (
        <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          Failed to load projects. Make sure{" "}
          <code>supabase/migrations/004_projects_and_project_certifications.sql</code>{" "}
          has been run in Supabase.
        </div>
      ) : (
        <ProjectTable projects={projects} />
      )}
    </section>
  );
}
