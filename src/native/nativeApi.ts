import type { WellsCriterion } from "../modules/criteria";
import server from "../../src-tauri/server.json";

export type CatalogCriterion = WellsCriterion & { description_en: string };

type TauriWindow = Window & {
  __TAURI__?: { core: { invoke: <Response>(command: string) => Promise<Response> } };
};

export async function getCriterionCatalog(): Promise<CatalogCriterion[]> {
  const tauri = (window as TauriWindow).__TAURI__;
  if (tauri) {
    return tauri.core.invoke<CatalogCriterion[]>("get_criterion_catalog");
  }

  const response = await fetch("/api/criteria/catalog");
  if (!response.ok) throw new Error(`Ошибка каталога: ${response.status}`);
  return response.json() as Promise<CatalogCriterion[]>;
}

export function nativeMediaURL(url: string) {
  if (!url) return "";
  const media = new URL(url, server.mediaOrigin);
  return new URL(media.pathname + media.search, server.mediaOrigin).href;
}
