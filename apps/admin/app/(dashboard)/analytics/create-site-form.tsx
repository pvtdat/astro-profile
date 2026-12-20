"use client";

import { useActionState } from "react";
import { createSite, type CreateSiteState } from "./actions";

const initialState: CreateSiteState = { status: "idle", message: "" };

export function CreateSiteForm() {
  const [state, action, pending] = useActionState(createSite, initialState);

  return <form action={action} className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
    <label className="grid gap-1 text-xs font-bold">Site name
      <input name="name" required maxLength={100} className="border border-[var(--line)] bg-white px-3 py-2 text-sm" />
    </label>
    <label className="grid gap-1 text-xs font-bold">Hostname or homepage URL
      <input name="domain" required placeholder="daily-reel-365.vercel.app" className="border border-[var(--line)] bg-white px-3 py-2 text-sm" />
    </label>
    <button type="submit" disabled={pending} className="bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
      {pending ? "Creating..." : "Create site"}
    </button>
    {state.message && <p role={state.status === "error" ? "alert" : "status"} className={`w-full text-sm ${state.status === "error" ? "text-red-700" : "text-moss"}`}>{state.message}</p>}
  </form>;
}
