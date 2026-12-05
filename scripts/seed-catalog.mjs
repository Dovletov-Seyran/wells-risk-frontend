import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/modules/mock.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const { CRITERIA_MOCK } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
const descriptionsFile = new URL(
  "../../wells-risk-backend/cmd/migrate/criterion_descriptions.json",
  import.meta.url,
);
const descriptions = JSON.parse(await readFile(descriptionsFile, "utf8"));
const api = new URL(process.env.WELLS_API_ORIGIN ?? "http://localhost:18080");
const login = process.env.WELLS_SEED_LOGIN;
const password = process.env.WELLS_SEED_PASSWORD;

if (!login || !password) throw new Error("Задайте WELLS_SEED_LOGIN и WELLS_SEED_PASSWORD");

async function request(path, options) {
  const response = await fetch(new URL(path, api), options);
  if (!response.ok) throw new Error(`${options?.method ?? "GET"} ${path}: ${response.status} ${await response.text()}`);
  return response;
}

const session = await request("/api/physicians/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ login, password }),
});
const headers = { Authorization: `Bearer ${(await session.json()).access_token}` };

async function appendAsset(form, field, filename, fallback, mime) {
  const asset = new URL(`../public/${filename.replace(/^\//, "") || fallback}`, import.meta.url);
  const file = await readFile(asset);
  form.append(field, new Blob([file], { type: mime }), asset.pathname.split("/").at(-1));
}

try {
  const names = new Set();
  const catalog = await (await request("/api/criteria/catalog")).json();
  for (const { criterion_name } of catalog) names.add(criterion_name);

  for (const criterion of CRITERIA_MOCK) {
    const description_en = descriptions[criterion.criterion_name];
    if (typeof description_en !== "string") throw new Error(`Нет перевода: ${criterion.criterion_name}`);
    if (names.has(criterion.criterion_name)) continue;
    const form = new FormData();
    form.set("criterion_name", criterion.criterion_name);
    await appendAsset(form, "image", criterion.image_url, "DefaultImage.jpg", "image/jpeg");
    await appendAsset(form, "video", criterion.video_url, "DefaultVideo.mp4", "video/mp4");
    const created = await request("/api/criteria", { method: "POST", headers, body: form });
    const { criterion_id } = await created.json();
    const { short_description, criterion_group, wells_points } = criterion;
    await request(`/api/criteria/${criterion_id}/publish`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ short_description, description_en, criterion_group, wells_points }),
    });
    console.log(criterion.criterion_name);
  }
} finally {
  await request("/api/physicians/logout", { method: "POST", headers });
}
