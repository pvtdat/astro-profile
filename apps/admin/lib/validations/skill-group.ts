import { z } from "zod";

export function parseSkillLines(value: string): string[] {
  return [...new Set(value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean))];
}

export const skillGroupSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  items: z.string().refine((value) => parseSkillLines(value).length > 0, "Add at least one technology"),
  core_skills: z.string(),
  display_order: z.number().int("Display order must be an integer").min(-2147483648).max(2147483647),
  published: z.boolean(),
}).superRefine((values, context) => {
  const items = parseSkillLines(values.items);
  if (parseSkillLines(values.core_skills).some((item) => !items.includes(item))) {
    context.addIssue({ code: "custom", path: ["core_skills"], message: "Highlighted technologies must also appear in the technology list" });
  }
});

export type SkillGroupFormValues = z.infer<typeof skillGroupSchema>;
