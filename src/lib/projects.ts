import {
  projects as localProjects,
  type Project,
  type RelatedCertificate,
} from "../data/projects";
import { getPublicSupabaseConfig } from "./supabase/public-client";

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
  repository_url: string | null;
  demo_url: string | null;
  featured: boolean;
  display_order: number;
  project_certifications?: SupabaseProjectCertification[] | null;
};

const getLocalProjects = () => localProjects;

export async function loadProjects(): Promise<Project[]> {
  const config = getPublicSupabaseConfig();
  if (!config) return getLocalProjects();

  try {
    const fetchRows = async (includeCertifications: boolean) => {
      const query = new URLSearchParams({
        select: includeCertifications
          ? "id,name,role,description,technologies,repository_url,demo_url,featured,display_order,project_certifications(certification:certifications(id,title,issuer,credential_url,published))"
          : "id,name,role,description,technologies,repository_url,demo_url,featured,display_order",
        published: "eq.true",
        order: "display_order.asc",
      });
      return fetch(`${config.url}/rest/v1/projects?${query.toString()}`, {
        headers: {
          apikey: config.key,
          Authorization: `Bearer ${config.key}`,
        },
      });
    };

    let response = await fetchRows(true);
    if (!response.ok && response.status === 400) {
      response = await fetchRows(false);
    }
    if (!response.ok) {
      throw new Error(`Supabase REST HTTP ${response.status}`);
    }

    const data = (await response.json()) as SupabaseProject[];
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
        repository: project.repository_url ?? undefined,
        demo: project.demo_url ?? undefined,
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
