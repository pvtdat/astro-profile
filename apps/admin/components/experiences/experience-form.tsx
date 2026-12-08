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
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    experience?.logo_src || null,
  );
  const [isNewUpload, setIsNewUpload] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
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

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setValue("logo_src", file.name, { shouldValidate: true });
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      setIsNewUpload(true);
    }
  };

  const handleRemoveLogo = () => {
    setPreviewUrl(null);
    setIsNewUpload(false);
    setValue("logo_src", "");
    const fileInput = document.querySelector<HTMLInputElement>("#logo");
    if (fileInput) {
      fileInput.value = "";
    }
  };

  async function submit(values: ExperienceFormValues) {
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();
      let logoSrc = previewUrl
        ? experience?.logo_src || values.logo_src || null
        : null;
      const file = (document.querySelector<HTMLInputElement>("#logo")?.files ??
        [])[0];

      if (file) {
        if (
          !/[.]((jpe?g)|(png)|(webp))$/i.test(file.name) ||
          file.size > 5 * 1024 * 1024
        ) {
          throw new Error(
            "Logo must be JPG, PNG, or WEBP and no larger than 5 MB.",
          );
        }

        const path = `${experience?.id ?? crypto.randomUUID()}/${file.name}`;
        const upload = await supabase.storage
          .from("experiences")
          .upload(path, file, { upsert: true });
        if (upload.error) throw upload.error;

        logoSrc = supabase.storage.from("experiences").getPublicUrl(path).data
          .publicUrl;
      }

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
        logo_src: logoSrc || null,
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
        error instanceof Error && error.message.includes("Bucket not found")
          ? "Storage bucket 'experiences' is missing. Run supabase/migrations/006_experiences_storage.sql in Supabase SQL Editor."
          : error instanceof Error
            ? error.message
            : "Failed to save experience.",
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
          "logo_alt",
          "Logo alt text",
          "text",
          "DXP Software",
          "Defaults to organization name if left empty.",
        )}
      </div>

      <div className="space-y-3">
        <label className="block text-sm font-semibold">
          Organization logo
          <input
            id="logo"
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            onChange={handleLogoChange}
            className="mt-2 block w-full cursor-pointer border border-dashed border-[var(--line)] bg-white px-3 py-4 text-sm"
          />
        </label>
        <span className="block text-xs text-slate-500">
          Accepts JPG, PNG, WEBP up to 5 MB.
        </span>

        {previewUrl && (
          <div className="mt-3 rounded border border-[var(--line)] bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-moss">
                  Logo Review / Preview
                </span>
                {isNewUpload ? (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    New file chosen
                  </span>
                ) : (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Current logo
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {/^https?:\/\//i.test(previewUrl) && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-moss hover:underline"
                  >
                    Open in new tab ↗
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  className="text-xs font-semibold text-red-600 hover:text-red-800 hover:underline"
                >
                  Remove logo
                </button>
              </div>
            </div>
            <div className="flex max-h-48 w-full items-center justify-center overflow-hidden rounded border border-[var(--line)] bg-[var(--paper)] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Organization logo preview"
                className="max-h-36 max-w-full rounded object-contain shadow-sm"
              />
            </div>
          </div>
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
