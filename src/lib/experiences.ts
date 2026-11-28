import {
  experiences as localExperiences,
  type ExperienceItem,
} from "../data/experience";
import { getPublicSupabaseConfig } from "./supabase/public-client";

type SupabaseExperience = {
  id: string;
  kind: "work" | "education";
  organization: string;
  title: string;
  period: string;
  gpa: string | null;
  description: string | null;
  achievements: string[] | null;
  logo_src: string | null;
  logo_alt: string | null;
  display_order: number;
};

const getLocalExperiences = () => localExperiences;

export async function loadExperiences(): Promise<ExperienceItem[]> {
  const config = getPublicSupabaseConfig();
  if (!config) return getLocalExperiences();

  try {
    const query = new URLSearchParams({
      select:
        "id,kind,organization,title,period,gpa,description,achievements,logo_src,logo_alt,display_order",
      published: "eq.true",
      order: "display_order.asc",
    });

    const response = await fetch(
      `${config.url}/rest/v1/experiences?${query.toString()}`,
      {
        headers: {
          apikey: config.key,
          Authorization: `Bearer ${config.key}`,
        },
      },
    );

    if (!response.ok) {
      throw new Error(`Supabase REST HTTP ${response.status}`);
    }

    const data = (await response.json()) as SupabaseExperience[];
    if (!data || data.length === 0) return getLocalExperiences();

    return data.map((item) => {
      const logo = {
        src: item.logo_src ?? "",
        alt: item.logo_alt ?? item.organization,
      };

      if (item.kind === "education") {
        return {
          kind: "education",
          school: item.organization,
          degree: item.title,
          gpa: item.gpa ?? "",
          period: item.period,
          description: item.description ?? "",
          achievements: item.achievements ?? [],
          logo,
        };
      }

      return {
        kind: "work",
        company: item.organization,
        role: item.title,
        period: item.period,
        description: item.description ?? "",
        achievements: item.achievements ?? [],
        logo,
      };
    });
  } catch (error) {
    console.warn(
      "Failed to load experiences from Supabase; using local data.",
      error,
    );
    return getLocalExperiences();
  }
}
