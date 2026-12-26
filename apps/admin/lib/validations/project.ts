import { z } from "zod";

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),
  role: z.string().trim().min(1, "Role is required"),
  description: z.string().optional(),
  technologies: z.string().optional(),
  visibility: z.enum(["opensrc", "public", "private"]),
  repository_url: z
    .string()
    .url("Enter a valid URL")
    .or(z.literal(""))
    .optional(),
  demo_url: z
    .string()
    .url("Enter a valid URL")
    .or(z.literal(""))
    .optional(),
  case_study_url: z
    .string()
    .url("Enter a valid URL")
    .or(z.literal(""))
    .optional(),
  display_order: z.number().int("Display order must be an integer"),
  featured: z.boolean(),
  published: z.boolean(),
  certification_ids: z.array(z.string()),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;
