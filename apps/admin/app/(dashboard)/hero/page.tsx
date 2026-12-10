import { createClient } from "@/lib/supabase/server";
import { HeroForm } from "@/components/hero/hero-form";

export default async function HeroPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("portfolio_hero")
    .select("*")
    .eq("id", "main")
    .maybeSingle();

  return (
    <section>
      <div className="mb-10">
        <p className="display mb-3 text-xs uppercase tracking-[0.2em] text-moss">Content / Portfolio</p>
        <h1 className="text-4xl font-extrabold tracking-tight">Portfolio Hero</h1>
      </div>
      {error ? (
        <div role="alert" className="border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          Failed to load Hero content. Apply supabase/migrations/007_portfolio_hero.sql in Supabase and retry.
        </div>
      ) : <HeroForm hero={data} />}
    </section>
  );
}
