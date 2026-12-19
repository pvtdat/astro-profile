"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSite } from "./actions";

export function DeleteSiteForm({ name, domain }: { name: string; domain: string }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function remove() {
    if (!window.confirm(`Delete ${name} (${domain})? This cannot be undone. Sites with analytics data cannot be deleted.`)) return;
    setMessage("");
    startTransition(async () => {
      try {
        const result = await deleteSite(domain);
        if (result.status === "error") setMessage(result.message);
        else router.refresh();
      } catch {
        setMessage("Could not delete site. Check the admin terminal for details.");
      }
    });
  }

  return <div>
    <button type="button" onClick={remove} disabled={pending} className="border border-red-300 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50">
      {pending ? "Deleting..." : "Delete"}
    </button>
    {message && <p role="alert" className="mt-2 max-w-xs text-xs text-red-700">{message}</p>}
  </div>;
}
