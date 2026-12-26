import { fetchSupabaseRest, getPublicSupabaseConfig } from "./supabase/public-client";

export type HeroContent = {
  name: string;
  job_title: string;
  current_focus_title: string;
  current_focus_description: string;
  avatar_url: string | null;
  experience_value: string;
  primary_fields_value: string;
  keywords: string[];
};

export async function loadHero(): Promise<HeroContent | null> {
  if (!getPublicSupabaseConfig()) return null;

  try {
    const query = new URLSearchParams({
      select: "name,job_title,current_focus_title,current_focus_description,avatar_url,experience_value,primary_fields_value,keywords",
      id: "eq.main",
      limit: "1",
    });
    const data = await fetchSupabaseRest<HeroContent[]>(`portfolio_hero?${query}`);
    return data[0] ?? null;
  } catch (error) {
    console.warn("Failed to load portfolio hero from Supabase.", error);
    return null;
  }
}
