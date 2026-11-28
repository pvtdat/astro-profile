import { z } from "zod";

export const experienceSchema = z.object({
  kind: z.enum(["work", "education"]),
  organization: z.string().trim().min(1, "Organization is required"),
  title: z.string().trim().min(1, "Role or degree is required"),
  period: z.string().trim().min(1, "Period is required"),
  gpa: z.string().trim().optional(),
  description: z.string().trim().optional(),
  achievements: z.string().optional(),
  logo_src: z.string().trim().optional(),
  logo_alt: z.string().trim().optional(),
  display_order: z.number().int("Display order must be an integer"),
  published: z.boolean(),
});

export type ExperienceFormValues = z.infer<typeof experienceSchema>;
