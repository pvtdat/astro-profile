"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { heroSchema, type HeroFormValues } from "@/lib/validations/hero";
import type { PortfolioHero, PortfolioHeroInput } from "@/types/database";

const emptyValues: HeroFormValues = {
  name: "Dat Pham",
  job_title: "Software & AI Engineer",
  current_focus_title: "AI RnD & Product Engineering",
  current_focus_description: "Mình vừa nghiên cứu, huấn luyện mô hình AI, vừa trực tiếp lập trình phần mềm để đưa mô hình vào vận hành thực tế thay vì chỉ dừng lại ở bước thử nghiệm.",
  avatar_url: "",
  experience_value: "",
  primary_fields_value: "",
  keywords: "",
};

function formValues(hero: PortfolioHero | null): HeroFormValues {
  return hero ? {
    name: hero.name,
    job_title: hero.job_title,
    current_focus_title: hero.current_focus_title,
    current_focus_description: hero.current_focus_description,
    avatar_url: hero.avatar_url ?? "",
    experience_value: hero.experience_value,
    primary_fields_value: hero.primary_fields_value,
    keywords: hero.keywords.join("\n"),
  } : emptyValues;
}

export function HeroForm({ hero: initialHero }: { hero: PortfolioHero | null }) {
  const router = useRouter();
  const [hero, setHero] = useState(initialHero);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<HeroFormValues>({
    resolver: zodResolver(heroSchema),
    defaultValues: formValues(initialHero),
  });
  const avatarUrl = watch("avatar_url");
  const preview = filePreview || (/^https?:\/\//i.test(avatarUrl) ? avatarUrl : null);

  useEffect(() => {
    if (!file) {
      setFilePreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function clearFile() {
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function save(values: HeroFormValues) {
    setBusy(true);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    let uploadedPath: string | null = null;
    try {
      let avatar = values.avatar_url || null;
      if (file) {
        const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
        const extension = extensions[file.type];
        if (!extension || file.size > 5 * 1024 * 1024) {
          throw new Error("Avatar must be JPG, PNG, or WEBP and no larger than 5 MB.");
        }
        const path = `main/${crypto.randomUUID()}.${extension}`;
        const upload = await supabase.storage.from("avatars").upload(path, file);
        if (upload.error) throw upload.error;
        uploadedPath = path;
        avatar = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      }

      const payload: PortfolioHeroInput = {
        id: "main",
        name: values.name,
        job_title: values.job_title,
        current_focus_title: values.current_focus_title,
        current_focus_description: values.current_focus_description,
        avatar_url: avatar,
        experience_value: values.experience_value,
        primary_fields_value: values.primary_fields_value,
        keywords: values.keywords.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
      };
      const result = hero
        ? await supabase.from("portfolio_hero").update(payload).eq("id", "main").select().single()
        : await supabase.from("portfolio_hero").insert(payload).select().single();
      if (result.error) throw result.error;
      uploadedPath = null;
      setHero(result.data);
      reset(formValues(result.data));
      clearFile();
      setMessage("Hero content saved.");
      router.refresh();
    } catch (cause) {
      if (uploadedPath) await supabase.storage.from("avatars").remove([uploadedPath]);
      setError(cause instanceof Error ? cause.message : "Failed to save Hero content.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete all portfolio Hero content, including the name, job title, current focus, avatar, statistics, and keywords?")) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const supabase = createClient();
      const result = await supabase.from("portfolio_hero").delete().eq("id", "main").select().single();
      if (result.error) throw result.error;
      setHero(null);
      reset(emptyValues);
      clearFile();
      setMessage("Hero content deleted. Create new content below to display it again.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to delete Hero content.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-2 w-full border border-[var(--line)] bg-white px-3 py-3 font-normal outline-none focus:border-moss";

  return (
    <form onSubmit={handleSubmit(save)} className="max-w-3xl space-y-6">
      {error && <p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="border border-[var(--line)] bg-white p-3 text-sm">{message}</p>}
      {!hero && <p className="text-sm text-slate-600">No Hero content yet. Fill in the fields to create it.</p>}
      <fieldset disabled={busy} className="space-y-6 disabled:opacity-60">
        <div className="grid gap-5 md:grid-cols-2">
          <label className="block text-sm font-semibold">
            Name
            <input {...register("name")} maxLength={100} className={inputClass} />
            {errors.name && <span className="mt-1 block text-xs text-red-700">{errors.name.message}</span>}
          </label>
          <label className="block text-sm font-semibold">
            Job title
            <input {...register("job_title")} maxLength={120} className={inputClass} />
            {errors.job_title && <span className="mt-1 block text-xs text-red-700">{errors.job_title.message}</span>}
          </label>
        </div>
        <div className="space-y-5">
          <label className="block text-sm font-semibold">
            Current focus title (Định hướng hiện tại)
            <input {...register("current_focus_title")} maxLength={160} className={inputClass} />
            {errors.current_focus_title && <span className="mt-1 block text-xs text-red-700">{errors.current_focus_title.message}</span>}
          </label>
          <label className="block text-sm font-semibold">
            Current focus description
            <textarea {...register("current_focus_description")} maxLength={1000} rows={4} className={inputClass} />
            {errors.current_focus_description && <span className="mt-1 block text-xs text-red-700">{errors.current_focus_description.message}</span>}
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Avatar URL / asset path
          <input {...register("avatar_url")} className={inputClass} />
          {errors.avatar_url && <span className="mt-1 block text-xs text-red-700">{errors.avatar_url.message}</span>}
          <span className="mt-1 block text-xs font-normal text-slate-500">Use a public image URL or a path relative to the portfolio public folder.</span>
        </label>
        <label className="block text-sm font-semibold">
          Upload avatar
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className={inputClass} />
          <span className="mt-1 block text-xs font-normal text-slate-500">JPG, PNG, WEBP up to 5 MB. A selected file replaces the URL when saved.</span>
        </label>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Avatar preview" className="h-48 w-48 rounded object-cover" />
        )}
        {(avatarUrl || file) && <button type="button" onClick={() => { clearFile(); setValue("avatar_url", "", { shouldDirty: true }); }} className="text-sm font-semibold text-red-700">Remove avatar</button>}
        <div className="grid gap-5 md:grid-cols-2">
          <label className="block text-sm font-semibold">
            Years of experience (display value)
            <input {...register("experience_value")} maxLength={20} className={inputClass} />
            {errors.experience_value && <span className="mt-1 block text-xs text-red-700">{errors.experience_value.message}</span>}
          </label>
          <label className="block text-sm font-semibold">
            Primary fields (display value)
            <input {...register("primary_fields_value")} maxLength={20} className={inputClass} />
            {errors.primary_fields_value && <span className="mt-1 block text-xs text-red-700">{errors.primary_fields_value.message}</span>}
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Field keywords
          <textarea {...register("keywords")} rows={6} className={inputClass} />
          <span className="mt-1 block text-xs font-normal text-slate-500">One keyword per line, in display order. Remove a line to delete a keyword.</span>
        </label>
        <div className="flex gap-3">
          <button type="submit" className="bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-moss disabled:opacity-50">{busy ? "Saving..." : hero ? "Save Hero" : "Create Hero"}</button>
          {hero && <button type="button" onClick={remove} className="border border-red-200 px-5 py-3 text-sm font-bold text-red-700">Delete Hero content</button>}
        </div>
      </fieldset>
    </form>
  );
}
