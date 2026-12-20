"use server";

import { revalidatePath } from "next/cache";
import { analyticsAdmin } from "@/lib/analytics/admin";

export type CreateSiteState = { status: "idle" | "success" | "error"; message: string };

export async function createSite(_previous: CreateSiteState, form: FormData): Promise<CreateSiteState> {
  const name = String(form.get("name") || "").trim();
  const input = String(form.get("domain") || "").trim().toLowerCase();
  let domain = input;
  if (/^https?:\/\//.test(input)) {
    try {
      const url = new URL(input);
      if (url.pathname !== "/" || url.search || url.hash || url.port || url.username || url.password) {
        return { status: "error", message: "Enter the website address without a path, query, port, or login details." };
      }
      domain = url.hostname;
    } catch {
      return { status: "error", message: "Enter a valid website address." };
    }
  }
  if (!name || name.length > 100) return { status: "error", message: "Enter a site name of up to 100 characters." };
  if (domain.length > 253 || !/^(localhost|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})$/.test(domain)) {
    return { status: "error", message: "Enter a hostname such as daily-reel-365.vercel.app, or its full homepage URL." };
  }
  const db = await analyticsAdmin();
  const { error } = await db.from("analytics_sites").insert({ name, domain });
  if (error) return { status: "error", message: error.code === "23505" ? "This hostname is already registered." : "Could not create site. Check the analytics database setup." };
  revalidatePath("/analytics");
  return { status: "success", message: `Site ${domain} created. Copy its public site key from the list above.` };
}

export async function updateSiteDomain(form: FormData) {
  const db = await analyticsAdmin();
  const id = String(form.get("id") || "");
  const domain = String(form.get("domain") || "").trim().toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || domain.length > 253 || !/^(localhost|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})$/.test(domain)) {
    throw new Error("Enter a valid hostname without https:// or a path.");
  }
  const { data, error } = await db.from("analytics_sites").update({ domain }).eq("id", id).select("id").single();
  if (error || !data) throw new Error("Could not update hostname. Check whether it is already used by another site.");
  revalidatePath("/analytics");
}

export async function setSiteEnabled(form: FormData) {
  const db = await analyticsAdmin();
  const id = String(form.get("id") || "");
  const enabled = form.get("enabled");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || (enabled !== "true" && enabled !== "false")) throw new Error("Invalid site.");
  const { error } = await db.from("analytics_sites").update({ enabled: enabled === "true" }).eq("id", id);
  if (error) throw new Error("Could not update site.");
  revalidatePath("/analytics");
}

export async function deleteSite(domain: string): Promise<{ status: "success" | "error"; message: string }> {
  if (typeof domain !== "string" || domain.length > 253 || !/^(localhost|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})$/.test(domain)) {
    return { status: "error", message: "Invalid site hostname. Refresh the page and try again." };
  }
  const db = await analyticsAdmin();
  // Foreign keys block deletion when any analytics data belongs to this site.
  const { data, error } = await db.from("analytics_sites").delete().eq("domain", domain).select("domain").maybeSingle();
  if (error) {
    return { status: "error", message: error.code === "23503"
      ? "This site already has analytics data. Disable it instead."
      : "Could not delete site. Check that migration 010 has been applied." };
  }
  if (!data) return { status: "error", message: "Site not found. Refresh the page." };
  revalidatePath("/analytics");
  return { status: "success", message: "Site deleted." };
}
