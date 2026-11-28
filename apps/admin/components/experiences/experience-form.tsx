"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import {
  experienceSchema,
  type ExperienceFormValues,
} from "@/lib/validations/experience";
import type { Experience } from "@/types/database";

export function ExperienceForm({ experience }: { experience?: Experience }) {
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceSchema),
    defaultValues: experience
      ? {
          kind: experience.kind,
          organization: experience.organization,
          title: experience.title,
          period: experience.period,
          gpa: experience.gpa ?? "",
          description: experience.description,
          achievements: experience.achievements.join("\n"),
          logo_src: experience.logo_src ?? "",
          logo_alt: experience.logo_alt ?? "",
          display_order: experience.display_order,
          published: experience.published,
        }
      : {
          kind: "work",
          organization: "",
          title: "",
          period: "",
          gpa: "",
          description: "",
          achievements: "",
          logo_src: "",
          logo_alt: "",
          display_order: 0,
          published: true,
        },
  });

  const kind = watch("kind");

  async function submit(values: ExperienceFormValues) {
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();

      const payload = {
        kind: values.kind,
        organization: values.organization,
        title: values.title,
        period: values.period,
        gpa: values.kind === "education" ? values.gpa || null : null,
        description: values.description ?? "",
        achievements: (values.achievements ?? "")
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
        logo_src: values.logo_src || null,
        logo_alt: values.logo_alt || values.organization || null,
        display_order: values.display_order,
        published: values.published,
      };

      if (experience) {
        const result = await supabase
          .from("experiences")
          .update(payload)
          .eq("id", experience.id);
        if (result.error) throw result.error;
      } else {
        const result = await supabase.from("experiences").insert(payload);
        if (result.error) throw result.error;
      }

      window.location.assign("/experiences");
    } catch (error) {
      console.error("Failed to save experience", error);
      setMessage(
        error instanceof Error ? error.message : "Failed to save experience.",
      );
    } finally {
      setSaving(false);
    }
  }

  const field = (
    name: keyof Omit<
      ExperienceFormValues,
      "kind" | "published" | "description" | "achievements"
    >,
    label: string,
    type = "text",
    placeholder?: string,
    helperText?: string,
  ) => (
    <label className="block text-sm font-semibold">
      {label}
      <input
        type={type}
        placeholder={placeholder}
        {...register(
          name,
          type === "number" ? { valueAsNumber: true } : undefined,
        )}
        className="mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
      />
      {helperText && (
        <span className="mt-1 block text-xs font-normal text-slate-500">
          {helperText}
        </span>
      )}
      {errors[name] && (
        <span className="mt-1 block text-xs font-normal text-red-700">
          {errors[name]?.message}
        </span>
      )}
    </label>
  );

  return (
    <form onSubmit={handleSubmit(submit)} className="max-w-3xl space-y-6">
      {message && (
        <p
          role="alert"
          className="border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {message}
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block text-sm font-semibold">
          Kind
          <select
            {...register("kind")}
            className="mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none focus:border-moss"
          >
            <option value="work">Work</option>
            <option value="education">Education</option>
          </select>
        </label>

        {field("period", "Period", "text", "Jun 2025 - Hiện tại")}

        {field(
          "organization",
          kind === "education" ? "School / University" : "Company",
          "text",
          kind === "education" ? "Ton Duc Thang University" : "DXP Software",
        )}

        {field(
          "title",
          kind === "education" ? "Degree" : "Role",
          "text",
          kind === "education"
            ? "Bachelor of Software Engineering"
            : "Junior Software Engineer",
        )}

        {kind === "education" &&
          field("gpa", "GPA (out of 10)", "text", "8.42")}

        {field("display_order", "Display order", "number", "0")}

        {field(
          "logo_src",
          "Logo path or URL",
          "text",
          "experience/dxp-software.png",
          "Relative path in public/ or full https:// URL",
        )}

        {field(
          "logo_alt",
          "Logo alt text",
          "text",
          "DXP Software",
          "Defaults to organization name if left empty.",
        )}
      </div>

      <label className="block text-sm font-semibold">
        Description
        <textarea
          {...register("description")}
          rows={3}
          placeholder="Phát triển và bảo trì các hệ thống Web, Backoffice..."
          className="mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
        />
      </label>

      <label className="block text-sm font-semibold">
        Achievements / Highlights
        <textarea
          {...register("achievements")}
          rows={6}
          placeholder="Thiết kế và phát triển các module Frontend/Backend bằng **TypeScript**."
          className="mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          One bullet per line. Wrap text with <code>**bold**</code> to
          highlight keywords.
        </span>
      </label>

      <div className="flex gap-6">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" {...register("published")} /> Published
        </label>
      </div>

      <div className="flex gap-3">
        <Link
          href="/experiences"
          className="border border-[var(--line)] px-5 py-3 text-sm font-bold"
        >
          Cancel
        </Link>
        <button
          disabled={saving}
          className="bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-moss disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save experience"}
        </button>
      </div>
    </form>
  );
}
