"use server";

import { revalidatePath } from "next/cache";
import { analyticsAdmin } from "@/lib/analytics/admin";

export async function createSite(form: FormData) {
  const db = await analyticsAdmin();
  const name = String(form.get("name") || "").trim();
  const domain = String(form.get("domain") || "").trim().toLowerCase();
  if (!name || name.length > 100 || domain.length > 253 || !/^(localhost|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})$/.test(domain)) throw new Error("Enter a valid name and hostname.");
  const { error } = await db.from("analytics_sites").insert({ name, domain });
  if (error) throw new Error("Could not create site. Check whether its domain already exists.");
  revalidatePath("/analytics");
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
