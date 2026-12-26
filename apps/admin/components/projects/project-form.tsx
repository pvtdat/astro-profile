"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import {
  projectSchema,
  type ProjectFormValues,
} from "@/lib/validations/project";
import type { Certification, Project } from "@/types/database";

type CertificateOption = Pick<
  Certification,
  "id" | "title" | "issuer" | "published" | "skills"
>;

export function ProjectForm({
  project,
  certifications,
  selectedCertificationIds = [],
}: {
  project?: Project;
  certifications: CertificateOption[];
  selectedCertificationIds?: string[];
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [certQuery, setCertQuery] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: project
      ? {
          name: project.name,
          role: project.role,
          description: project.description.join("\n"),
          technologies: project.technologies.join(", "),
          visibility: project.visibility ?? "public",
          repository_url: project.repository_url ?? "",
          demo_url: project.demo_url ?? "",
          case_study_url: project.case_study_url ?? "",
          display_order: project.display_order,
          featured: project.featured,
          published: project.published,
          certification_ids: selectedCertificationIds,
        }
      : {
          name: "",
          role: "",
          description: "",
          technologies: "",
          visibility: "public",
          repository_url: "",
          demo_url: "",
          case_study_url: "",
          display_order: 0,
          featured: false,
          published: true,
          certification_ids: [],
        },
  });

  const selectedIds = watch("certification_ids") ?? [];
  const visibility = watch("visibility");

  const filteredCertifications = useMemo(() => {
    const q = certQuery.trim().toLowerCase();
    if (!q) return certifications;
    return certifications.filter((cert) =>
      `${cert.title} ${cert.issuer} ${(cert.skills ?? []).join(" ")}`
        .toLowerCase()
        .includes(q),
    );
  }, [certifications, certQuery]);

  const toggleCertification = (certId: string) => {
    const exists = selectedIds.includes(certId);
    const next = exists
      ? selectedIds.filter((id) => id !== certId)
      : [...selectedIds, certId];
    setValue("certification_ids", next, { shouldDirty: true });
  };

  async function submit(values: ProjectFormValues) {
    setSaving(true);
    setMessage(null);
    try {
      const supabase = createClient();

      const payload = {
        name: values.name,
        role: values.role,
        description: (values.description ?? "")
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
        technologies: (values.technologies ?? "")
          .split(",")
          .map((tech) => tech.trim())
          .filter(Boolean),
        visibility: values.visibility,
        repository_url: values.repository_url || null,
        demo_url: values.demo_url || null,
        case_study_url: values.case_study_url || null,
        display_order: values.display_order,
        featured: values.featured,
        published: values.published,
      };

      let projectId = project?.id;

      if (project) {
        const result = await supabase
          .from("projects")
          .update(payload)
          .eq("id", project.id);
        if (result.error) throw result.error;
      } else {
        const result = await supabase
          .from("projects")
          .insert(payload)
          .select("id")
          .single();
        if (result.error) throw result.error;
        projectId = result.data.id;
      }

      if (projectId) {
        const deleteLinks = await supabase
          .from("project_certifications")
          .delete()
          .eq("project_id", projectId);
        if (deleteLinks.error) throw deleteLinks.error;

        if (values.certification_ids.length > 0) {
          const insertLinks = await supabase
            .from("project_certifications")
            .insert(
              values.certification_ids.map((certificationId) => ({
                project_id: projectId!,
                certification_id: certificationId,
              })),
            );
          if (insertLinks.error) throw insertLinks.error;
        }
      }

      window.location.assign("/projects");
    } catch (error) {
      console.error("Failed to save project", error);
      setMessage(
        error instanceof Error ? error.message : "Failed to save project.",
      );
    } finally {
      setSaving(false);
    }
  }

  const field = (
    name: keyof Omit<
      ProjectFormValues,
      "featured" | "published" | "certification_ids" | "visibility"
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
        {field(
          "name",
          "Project name",
          "text",
          "ResNet Image Classifier",
        )}
        {field("role", "Role", "text", "ML Engineer")}
        <label className="block text-sm font-semibold">
          Visibility
          <select
            {...register("visibility")}
            className="mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none focus:border-moss"
          >
            <option value="public">Public</option>
            <option value="opensrc">Open Source</option>
            <option value="private">Private • IP</option>
          </select>
          <span className="mt-1 block text-xs font-normal text-slate-500">
            {visibility === "private"
              ? "Use for registered IP. Only a case study link is shown when provided."
              : visibility === "opensrc"
                ? "Repository and demo links appear when provided."
                : "Only the live demo link appears when provided."}
          </span>
        </label>
        {field(
          "repository_url",
          "Repository URL",
          "url",
          "https://github.com/username/project",
          "Shown on the portfolio only for Open Source projects.",
        )}
        {field(
          "demo_url",
          "Live demo URL",
          "url",
          "https://demo.example.com",
          "Shown for Public and Open Source projects.",
        )}
        {field(
          "case_study_url",
          "Case study URL",
          "url",
          "https://example.com/case-study",
          "Shown only for Private projects when provided.",
        )}
        {field("display_order", "Display order", "number", "0")}
      </div>

      <label className="block text-sm font-semibold">
        Technologies
        <input
          {...register("technologies")}
          placeholder="Python, PyTorch, ResNet, CNN, Docker"
          className="mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          Separate multiple technologies with commas.
        </span>
      </label>

      <label className="block text-sm font-semibold">
        Description
        <textarea
          {...register("description")}
          rows={5}
          placeholder="Xây dựng mô hình phân loại ảnh dựa trên kiến trúc ResNet..."
          className="mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          Each line will be rendered as a separate paragraph on the portfolio.
        </span>
      </label>

      <div className="space-y-3 border border-[var(--line)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Related certificates</p>
            <p className="text-xs text-slate-500">
              Link certificates related to this project (e.g. CNN for a ResNet
              project).
            </p>
          </div>
          <span className="border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 text-xs font-semibold text-moss">
            {selectedIds.length} selected
          </span>
        </div>

        <input
          type="search"
          value={certQuery}
          onChange={(event) => setCertQuery(event.target.value)}
          placeholder="Filter certificates by title, issuer, or skill (e.g. CNN)"
          className="w-full border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
        />

        {certifications.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">
            No certifications available yet.
          </p>
        ) : filteredCertifications.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">
            No certificates match &ldquo;{certQuery}&rdquo;.
          </p>
        ) : (
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {filteredCertifications.map((cert) => {
              const checked = selectedIds.includes(cert.id);
              return (
                <label
                  key={cert.id}
                  className={`flex cursor-pointer items-start gap-3 border p-3 transition-colors ${
                    checked
                      ? "border-moss bg-[var(--paper)]"
                      : "border-[var(--line)] bg-white hover:border-slate-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCertification(cert.id)}
                    className="mt-1"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {cert.title}
                      </span>
                      {!cert.published && (
                        <span className="bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                          Draft
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{cert.issuer}</p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex gap-6">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" {...register("featured")} /> Featured
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" {...register("published")} /> Published
        </label>
      </div>

      <div className="flex gap-3">
        <Link
          href="/projects"
          className="border border-[var(--line)] px-5 py-3 text-sm font-bold"
        >
          Cancel
        </Link>
        <button
          disabled={saving}
          className="bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-moss disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save project"}
        </button>
      </div>
    </form>
  );
}
