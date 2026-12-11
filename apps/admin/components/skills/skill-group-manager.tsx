"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { parseSkillLines, skillGroupSchema, type SkillGroupFormValues } from "@/lib/validations/skill-group";
import type { SkillGroup, SkillGroupInput } from "@/types/database";

const emptyValues: SkillGroupFormValues = {
  title: "", items: "", core_skills: "", display_order: 0, published: true,
};

export function SkillGroupManager({ groups }: { groups: SkillGroup[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<SkillGroupFormValues>({
    resolver: zodResolver(skillGroupSchema), defaultValues: emptyValues,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!isOpen) {
      dialog.close();
      return;
    }
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      dialog.close();
    };
  }, [isOpen]);

  function closeDialog() {
    if (busy) return;
    setIsOpen(false);
    setError(null);
  }

  function edit(group: SkillGroup | null) {
    setEditingId(group?.id ?? null);
    reset(group ? {
      title: group.title,
      items: group.items.join("\n"),
      core_skills: group.core_skills.join("\n"),
      display_order: group.display_order,
      published: group.published,
    } : emptyValues);
    setError(null);
    setMessage(null);
    setIsOpen(true);
  }

  async function save(values: SkillGroupFormValues) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const payload: SkillGroupInput = {
        title: values.title,
        items: parseSkillLines(values.items),
        core_skills: parseSkillLines(values.core_skills),
        display_order: values.display_order,
        published: values.published,
      };
      const supabase = createClient();
      const result = editingId
        ? await supabase.from("skill_groups").update(payload).eq("id", editingId).select("id").single()
        : await supabase.from("skill_groups").insert(payload).select("id").single();
      if (result.error) throw result.error;
      setIsOpen(false);
      setEditingId(null);
      reset(emptyValues);
      setMessage("Skill group saved.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to save skill group.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(group: SkillGroup) {
    if (!window.confirm(`Delete "${group.title}" and its technologies?`)) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await createClient().from("skill_groups").delete().eq("id", group.id).select("id").single();
      if (result.error) throw result.error;
      setMessage("Skill group deleted.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to delete skill group.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none focus:border-moss";

  return (
    <div className="space-y-8">
      {error && !isOpen && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="border border-[var(--line)] bg-white p-3 text-sm">{message}</p>}
      <div className="flex justify-end">
        <button type="button" disabled={busy} onClick={() => edit(null)} className="bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-moss disabled:opacity-50">New skill group</button>
      </div>
      <div className="overflow-x-auto border border-[var(--line)] bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[var(--paper)] text-xs uppercase text-slate-500">
            <tr>{["Group", "Technologies", "Order", "Status", "Actions"].map((label) => <th key={label} className="px-5 py-4">{label}</th>)}</tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <tr key={group.id} className="border-t border-[var(--line)]">
                <td className="px-5 py-4 font-semibold">{group.title}</td>
                <td className="max-w-sm px-5 py-4 text-slate-600">{group.items.join(", ")}</td>
                <td className="px-5 py-4">{group.display_order}</td>
                <td className="px-5 py-4">{group.published ? "Published" : "Draft"}</td>
                <td className="whitespace-nowrap px-5 py-4">
                  <button type="button" disabled={busy} onClick={() => edit(group)} className="mr-4 font-semibold text-moss disabled:opacity-50">Edit</button>
                  <button type="button" disabled={busy} onClick={() => remove(group)} className="text-red-700 disabled:opacity-50">Delete</button>
                </td>
              </tr>
            ))}
            {groups.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-600">No skill groups yet. Select New skill group to create one.</td></tr>}
          </tbody>
        </table>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="skill-group-dialog-title"
        onCancel={(event) => { event.preventDefault(); closeDialog(); }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto border border-[var(--line)] bg-white p-0 text-ink shadow-2xl backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] px-5 py-4 sm:px-6">
          <h2 id="skill-group-dialog-title" className="text-2xl font-bold">{editingId ? "Edit skill group" : "New skill group"}</h2>
          <button type="button" disabled={busy} onClick={closeDialog} aria-label="Close skill group form" className="shrink-0 px-3 py-2 text-xl hover:bg-[var(--paper)] disabled:opacity-50">×</button>
        </div>
        <form onSubmit={handleSubmit(save)} className="p-5 sm:p-6">
          {error && <p role="alert" className="mb-5 border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
            <label className="block text-sm font-semibold">
              Group title
              <input {...register("title")} autoFocus maxLength={120} className={inputClass} />
              {errors.title && <span className="mt-1 block text-xs text-red-700">{errors.title.message}</span>}
            </label>
            <label className="block text-sm font-semibold">
              Technologies (one per line, in display order)
              <textarea {...register("items")} rows={8} className={inputClass} />
              {errors.items && <span className="mt-1 block text-xs text-red-700">{errors.items.message}</span>}
            </label>
            <label className="block text-sm font-semibold">
              Highlighted technologies (one per line, matching the list above)
              <textarea {...register("core_skills")} rows={4} className={inputClass} />
              {errors.core_skills && <span className="mt-1 block text-xs text-red-700">{errors.core_skills.message}</span>}
            </label>
            <label className="block text-sm font-semibold">
              Display order (smaller values first)
              <input type="number" step={1} {...register("display_order", { valueAsNumber: true })} className={inputClass} />
              {errors.display_order && <span className="mt-1 block text-xs text-red-700">{errors.display_order.message}</span>}
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" {...register("published")} /> Published</label>
            <div className="flex gap-3">
              <button type="submit" className="bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-moss">{busy ? "Saving..." : editingId ? "Save changes" : "Create group"}</button>
              <button type="button" onClick={closeDialog} className="border border-[var(--line)] px-5 py-3 text-sm font-bold">Cancel</button>
            </div>
          </fieldset>
        </form>
      </dialog>
    </div>
  );
}
