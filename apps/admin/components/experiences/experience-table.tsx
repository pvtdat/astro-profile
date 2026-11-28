"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Experience } from "@/types/database";

export function ExperienceTable({
  experiences: initial,
}: {
  experiences: Experience[];
}) {
  const [experiences, setExperiences] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const rows = useMemo(
    () =>
      experiences
        .filter((item) =>
          `${item.organization} ${item.title} ${item.period} ${item.description}`
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .filter((item) => {
          if (filter === "all") return true;
          if (filter === "published") return item.published;
          return item.kind === filter;
        }),
    [experiences, filter, query],
  );

  async function remove(item: Experience) {
    if (
      !window.confirm(
        `Delete “${item.title} — ${item.organization}”? This action cannot be undone.`,
      )
    ) {
      return;
    }
    const { error } = await createClient()
      .from("experiences")
      .delete()
      .eq("id", item.id);
    if (!error) {
      setExperiences((items) =>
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
          placeholder="Search organization, role/degree, or period"
          className="min-w-[220px] flex-1 border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm font-normal outline-none placeholder:font-light placeholder:text-slate-400 focus:border-moss"
        />
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm"
        >
          <option value="all">All</option>
          <option value="work">Work</option>
          <option value="education">Education</option>
          <option value="published">Published</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="p-12 text-center">
          <p className="font-bold">No experiences yet.</p>
          <p className="mt-2 text-sm text-slate-600">
            Create your first work or education entry.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[var(--paper)] text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4">Role / Degree</th>
                <th className="px-5 py-4">Organization</th>
                <th className="px-5 py-4">Kind</th>
                <th className="px-5 py-4">Period</th>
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
                      href={`/experiences/${item.id}`}
                      className="font-semibold text-moss hover:underline"
                    >
                      {item.title}
                    </Link>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {item.organization}
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-block border border-[var(--line)] bg-[var(--paper)] px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                      {item.kind}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{item.period}</td>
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
                      href={`/experiences/${item.id}`}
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
