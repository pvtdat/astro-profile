import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import test from "node:test";
import ts from "typescript";

let moduleId = 0;
function importSource(source) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}#${moduleId++}`);
}

async function loadSkills(rows, configured = true, fail = false) {
  const source = await readFile(new URL("../src/lib/skills.ts", import.meta.url), "utf8");
  return importSource(source.replace(
    /import \{ fetchSupabaseRest, getPublicSupabaseConfig \} from "\.\/supabase\/public-client";/,
    `const getPublicSupabaseConfig = () => ${configured ? "({})" : "null"};
     const fetchSupabaseRest = async (path) => {
       const query = new URLSearchParams(path.split('?')[1]);
       if (!path.startsWith('skill_groups?') || query.get('published') !== 'eq.true' || query.get('order') !== 'display_order.asc,created_at.asc,id.asc') throw new Error('Invalid public query');
       if (${fail}) throw new Error('Upstream unavailable');
       return ${JSON.stringify(rows)};
     };`,
  ));
}

test("loads published skill groups with their highlighted technologies", async () => {
  const { loadSkillGroups } = await loadSkills([{ title: "Frontend", items: ["React", "CSS"], core_skills: ["React"] }]);
  assert.deepEqual(await loadSkillGroups(), [{ title: "Frontend", items: ["React", "CSS"], coreSkills: ["React"] }]);
});

test("empty, unconfigured, and failed reads never restore deleted hardcoded groups", async (t) => {
  t.mock.method(console, "warn", () => {});
  for (const args of [[[]], [[], false], [[], true, true]]) {
    const { loadSkillGroups } = await loadSkills(...args);
    assert.deepEqual(await loadSkillGroups(), []);
  }
});

test("validates required technologies, highlighted subset, and integer ordering", async () => {
  const source = await readFile(new URL("../apps/admin/lib/validations/skill-group.ts", import.meta.url), "utf8");
  const require = createRequire(import.meta.url);
  const zodUrl = pathToFileURL(require.resolve("zod")).href;
  const { skillGroupSchema, parseSkillLines } = await importSource(source.replace('from "zod"', `from ${JSON.stringify(zodUrl)}`));
  const valid = { title: " Frontend ", items: "React\r\nCSS\nReact\n", core_skills: "React", display_order: 0, published: true };
  assert.equal(skillGroupSchema.parse(valid).title, "Frontend");
  assert.deepEqual(parseSkillLines(valid.items), ["React", "CSS"]);
  for (const override of [{ title: " " }, { items: "\n " }, { core_skills: "Python" }, { display_order: 1.5 }, { display_order: 2147483648 }]) {
    assert.equal(skillGroupSchema.safeParse({ ...valid, ...override }).success, false);
  }
  assert.equal(skillGroupSchema.safeParse({ ...valid, core_skills: "", published: false }).success, true);
});
