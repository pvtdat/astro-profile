import { z } from "zod";

export const heroSchema = z.object({
  avatar_url: z.string().trim().refine(
    (value) => !value || /^https?:\/\/[^\s]+$/i.test(value) || /^\/?[\w-][\w./-]*$/.test(value),
    "Enter an HTTP(S) image URL or a local asset path.",
  ),
  experience_value: z.string().trim().min(1, "Experience is required").max(20),
  primary_fields_value: z.string().trim().min(1, "Primary fields is required").max(20),
  keywords: z.string(),
});

export type HeroFormValues = z.infer<typeof heroSchema>;
