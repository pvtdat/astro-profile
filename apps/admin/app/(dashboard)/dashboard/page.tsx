import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { loadVisitStats } from "@/lib/goatcounter";
import { PlusIcon } from "@/components/icon";

export default async function DashboardPage() {
  const supabase = await createClient();
  const [
    { data: certifications, error: certError },
    { data: projects, error: projectError },
    { data: experiences, error: experienceError },
    visitStats,
  ] = await Promise.all([
    supabase.from("certifications").select("published, featured"),
    supabase.from("projects").select("published, featured"),
    supabase.from("experiences").select("published, kind"),
    loadVisitStats(),
  ]);

  const totalCerts = certifications?.length ?? 0;
  const publishedCerts =
    certifications?.filter((item) => item.published).length ?? 0;
  const featuredCerts =
    certifications?.filter((item) => item.featured).length ?? 0;

  const totalProjects = projects?.length ?? 0;
  const publishedProjects =
    projects?.filter((item) => item.published).length ?? 0;
  const featuredProjects =
    projects?.filter((item) => item.featured).length ?? 0;

  const totalExperiences = experiences?.length ?? 0;
  const publishedExperiences =
    experiences?.filter((item) => item.published).length ?? 0;
  const workExperiences =
    experiences?.filter((item) => item.kind === "work").length ?? 0;
  const educationExperiences =
    experiences?.filter((item) => item.kind === "education").length ?? 0;

  const certMetrics = [
    ["Total certifications", totalCerts],
    ["Published", publishedCerts],
    ["Drafts", totalCerts - publishedCerts],
    ["Featured", featuredCerts],
  ];

  const projectMetrics = [
    ["Total projects", totalProjects],
    ["Published", publishedProjects],
    ["Drafts", totalProjects - publishedProjects],
    ["Featured", featuredProjects],
  ];

  const experienceMetrics = [
    ["Total experiences", totalExperiences],
    ["Published", publishedExperiences],
    ["Work", workExperiences],
    ["Education", educationExperiences],
  ];

  return (
    <section className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="display mb-3 text-xs uppercase tracking-[0.2em] text-moss">
            Overview
          </p>
          <h1 className="text-4xl font-extrabold tracking-tight">Dashboard</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/certifications/new"
            className="flex flex-row gap-2 bg-ink px-4 py-3 text-sm font-bold text-white hover:bg-moss"
          >
            <PlusIcon /> <span>Add certification</span>
          </Link>
          <Link
            href="/projects/new"
            className="flex flex-row gap-2 border border-ink bg-white px-4 py-3 text-sm font-bold text-ink hover:border-moss hover:text-moss"
          >
            <PlusIcon /> <span>Add project</span>
          </Link>
          <Link
            href="/experiences/new"
            className="flex flex-row gap-2 border border-ink bg-white px-4 py-3 text-sm font-bold text-ink hover:border-moss hover:text-moss"
          >
            <PlusIcon /> <span>Add experience</span>
          </Link>
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
          Traffic (GoatCounter)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {visitStats.map((stat) => (
            <div
              key={stat.path}
              className="border border-[var(--line)] bg-white p-6"
            >
              <p className="display text-4xl text-moss">{stat.count}</p>
              <p className="mt-4 text-sm font-semibold text-slate-600">
                {stat.label}
              </p>
              <p className="mt-1 truncate text-xs text-slate-400">
                {stat.path}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
          Certifications
        </h2>
        {certError ? (
          <p className="border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Failed to load certifications.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {certMetrics.map(([label, value]) => (
              <div
                key={label}
                className="border border-[var(--line)] bg-white p-6"
              >
                <p className="display text-4xl text-moss">{value}</p>
                <p className="mt-4 text-sm font-semibold text-slate-600">
                  {label}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
          Projects
        </h2>
        {projectError ? (
          <p className="border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Projects table not ready yet. Run{" "}
            <code>supabase/migrations/004_projects_and_project_certifications.sql</code>{" "}
            in Supabase SQL Editor.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {projectMetrics.map(([label, value]) => (
              <div
                key={label}
                className="border border-[var(--line)] bg-white p-6"
              >
                <p className="display text-4xl text-moss">{value}</p>
                <p className="mt-4 text-sm font-semibold text-slate-600">
                  {label}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
          Experiences
        </h2>
        {experienceError ? (
          <p className="border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Experiences table not ready yet. Run{" "}
            <code>supabase/migrations/005_experiences.sql</code> in Supabase SQL
            Editor.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {experienceMetrics.map(([label, value]) => (
              <div
                key={label}
                className="border border-[var(--line)] bg-white p-6"
              >
                <p className="display text-4xl text-moss">{value}</p>
                <p className="mt-4 text-sm font-semibold text-slate-600">
                  {label}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
