"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Project } from "@/types/database";

export type ProjectRow = Project & {
  relatedCertifications: Array<{
    id: string;
    title: string;
    issuer: string;
  }>;
};

export function ProjectTable({
  projects: initial,
}: {
  projects: ProjectRow[];
}) {
  const [projects, setProjects] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const rows = useMemo(
    () =>
      projects
        .filter((item) =>
          `${item.name} ${item.role} ${item.technologies.join(" ")} ${item.relatedCertifications.map((c) => c.title).join(" ")}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .filter(
          (item) =>
            filter === "all" ||
            (filter === "published" ? item.published : item.featured),
        ),
    [projects, filter, query],
  );

  async function remove(item: ProjectRow) {
    if (
      !window.confirm(`Delete “${item.name}”? This action cannot be undone.`)
    ) {
      return;
    }
    const { error } = await createClient()
      .from("projects")
      .delete()
      .eq("id", item.id);
    if (!error) {
      setProjects((items) =>
        items.filter((current) => current.id !== item.id),
      );
    }
  }

  return (
    <div className="border border-[var(--line)] bg-white">
      <div className="flex flex-wrap gap-3 border-b border-[var(--line)] p-4">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, role, tech, or certificate"
          className="min-w-[220px] flex-1 border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
        />
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm"
        >
          <option value="all">All</option>
          <option value="published">Published</option>
          <option value="featured">Featured</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="p-12 text-center">
          <p className="font-bold">No projects yet.</p>
          <p className="mt-2 text-sm text-slate-600">
            Create your first project.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[var(--paper)] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4">Name</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Visibility</th>
                <th className="px-5 py-4">Related Certificates</th>
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.id} className="border-t border-[var(--line)]">
                  <td className="px-5 py-4 font-semibold">
                    <Link
                      href={`/projects/${item.id}`}
                      className="font-semibold text-moss hover:underline"
                    >
                      {item.name}
                    </Link>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{item.role}</td>
                  <td className="px-5 py-4 text-slate-600">
                    {item.visibility === "opensrc"
                      ? "Open Source"
                      : item.visibility === "private"
                        ? "Private • IP"
                        : "Public"}
                  </td>
                  <td className="px-5 py-4">
                    {item.relatedCertifications.length === 0 ? (
                      <span className="text-xs text-slate-400">None</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {item.relatedCertifications.map((cert) => (
                          <span
                            key={cert.id}
                            className="inline-block border border-[var(--line)] bg-[var(--paper)] px-2 py-0.5 text-xs font-medium text-slate-700"
                            title={cert.issuer}
                          >
                            {cert.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {item.display_order}
                  </td>
                  <td className="px-5 py-4">
                    {item.published ? (
                      <span className="text-moss">Published</span>
                    ) : (
                      <span className="text-slate-500">Draft</span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      href={`/projects/${item.id}`}
                      className="mr-4 font-semibold text-moss hover:underline"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => remove(item)}
                      className="text-red-700 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
