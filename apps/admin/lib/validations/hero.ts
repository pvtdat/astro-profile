import { z } from "zod";

export const heroSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  job_title: z.string().trim().min(1, "Job title is required").max(120),
  current_focus_title: z.string().trim().min(1, "Current focus title is required").max(160),
  current_focus_description: z.string().trim().min(1, "Current focus description is required").max(1000),
  avatar_url: z.string().trim().refine(
    (value) => !value || /^https?:\/\/[^\s]+$/i.test(value) || /^\/?[\w-][\w./-]*$/.test(value),
    "Enter an HTTP(S) image URL or a local asset path.",
  ),
  experience_value: z.string().trim().min(1, "Experience is required").max(20),
  primary_fields_value: z.string().trim().min(1, "Primary fields is required").max(20),
  keywords: z.string(),
});

export type HeroFormValues = z.infer<typeof heroSchema>;
