import type { SkillGroup } from "../data/skills";
import { fetchSupabaseRest, getPublicSupabaseConfig } from "./supabase/public-client";

type SupabaseSkillGroup = {
  title: string;
  items: string[];
  core_skills: string[];
};

export async function loadSkillGroups(): Promise<SkillGroup[]> {
  if (!getPublicSupabaseConfig()) return [];

  try {
    const query = new URLSearchParams({
      select: "title,items,core_skills",
      published: "eq.true",
      order: "display_order.asc,created_at.asc,id.asc",
    });
    const data = await fetchSupabaseRest<SupabaseSkillGroup[]>(`skill_groups?${query}`);
    return data.map((group) => ({
      title: group.title,
      items: group.items,
      coreSkills: group.core_skills,
    }));
  } catch (error) {
    console.warn("Failed to load skill groups from Supabase.", error);
    return [];
  }
}
