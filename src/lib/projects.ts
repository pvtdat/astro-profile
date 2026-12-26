import {
  projects as localProjects,
  type Project,
  type RelatedCertificate,
} from "../data/projects";
import {
  fetchSupabaseRest,
  getPublicSupabaseConfig,
} from "./supabase/public-client";

type SupabaseCertificationRef = {
  id: string;
  title: string;
  issuer: string;
  credential_url: string | null;
  published: boolean;
};

type SupabaseProjectCertification = {
  certification: SupabaseCertificationRef | null;
};

type SupabaseProject = {
  id: string;
  name: string;
  role: string;
  description: string[] | null;
  technologies: string[] | null;
  visibility?: "opensrc" | "public" | "private" | null;
  repository_url: string | null;
  demo_url: string | null;
  case_study_url?: string | null;
  featured: boolean;
  display_order: number;
  project_certifications?: SupabaseProjectCertification[] | null;
};

const getLocalProjects = () => localProjects;

export async function loadProjects(): Promise<Project[]> {
  const config = getPublicSupabaseConfig();
  if (!config) return getLocalProjects();

  try {
    const fetchRows = async (includeCertifications: boolean, includeVisibility: boolean) => {
      const columns = "id,name,role,description,technologies,repository_url,demo_url,featured,display_order";
      const projectColumns = includeVisibility
        ? `${columns},visibility,case_study_url`
        : columns;
      const query = new URLSearchParams({
        select: includeCertifications
          ? `${projectColumns},project_certifications(certification:certifications(id,title,issuer,credential_url,published))`
          : projectColumns,
        published: "eq.true",
        order: "display_order.asc",
      });
      return fetchSupabaseRest<SupabaseProject[]>(
        `projects?${query.toString()}`,
      );
    };

    let data: SupabaseProject[] | undefined;
    for (const [includeCertifications, includeVisibility] of [
      [true, true],
      [false, true],
      [true, false],
      [false, false],
    ]) {
      try {
        data = await fetchRows(includeCertifications, includeVisibility);
        break;
      } catch (err) {
        if ((err as { status?: number })?.status !== 400) throw err;
      }
    }

    if (!data || data.length === 0) return getLocalProjects();

    return data.map((project) => {
      const relatedCertificates: RelatedCertificate[] = (
        project.project_certifications ?? []
      )
        .map((item) => item.certification)
        .filter(
          (cert): cert is SupabaseCertificationRef =>
            Boolean(cert) && cert!.published !== false,
        )
        .map((cert) => ({
          id: cert.id,
          title: cert.title,
          issuer: cert.issuer,
          credentialUrl: cert.credential_url ?? undefined,
        }));

      return {
        id: project.id,
        name: project.name,
        role: project.role,
        description: project.description ?? [],
        technologies: project.technologies ?? [],
        visibility: project.visibility ?? "public",
        repository: project.repository_url ?? undefined,
        demo: project.demo_url ?? undefined,
        caseStudy: project.case_study_url ?? undefined,
        featured: project.featured,
        displayOrder: project.display_order,
        relatedCertificates,
      };
    });
  } catch (error) {
    console.warn(
      "Failed to load projects from Supabase; using local data.",
      error,
    );
    return getLocalProjects();
  }
}
