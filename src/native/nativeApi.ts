import type { WellsCriterion } from "../modules/criteria";
import server from "../../src-tauri/server.json";

export type CatalogCriterion = WellsCriterion & { description_en: string };

// tauri-plugin-cors-fetch: запросы к веб-сервису идут через Rust без ограничений CORS,
// остальные (загрузка весов SigLIP) — обычным fetch WebView.
type CorsFetchWindow = Window & {
  enableCORSFetch?: (enable: boolean) => void;
  hookedFetch?: typeof fetch;
};

const tauri = window as CorsFetchWindow;
tauri.enableCORSFetch?.(false);

// В Tauri адрес веб-сервиса — IP ноутбука в локальной сети, в браузере — прокси Vite.
const destApi = tauri.hookedFetch ? server.apiOrigin : "";

let imageURLs: string[] = [];

// WebView macOS не загружает http-изображения в странице tauri://localhost,
// поэтому в Tauri изображение скачивается через cors-fetch и показывается как blob.
async function loadImage(url: string) {
  if (!url || !tauri.hookedFetch) return url;
  const response = await tauri.hookedFetch(nativeMediaURL(url));
  if (!response.ok) return "";
  const imageURL = URL.createObjectURL(await response.blob());
  imageURLs.push(imageURL);
  return imageURL;
}

export async function getCriterionCatalog(): Promise<CatalogCriterion[]> {
  const request = tauri.hookedFetch ?? fetch;
  const response = await request(`${destApi}/api/criteria/catalog`);
  if (!response.ok) throw new Error(`Ошибка каталога: ${response.status}`);
  const criteria = await response.json() as CatalogCriterion[];

  imageURLs.forEach((url) => URL.revokeObjectURL(url));
  imageURLs = [];
  return Promise.all(criteria.map(async (criterion) => ({
    ...criterion,
    image_url: await loadImage(criterion.image_url),
  })));
}

export function nativeMediaURL(url: string) {
  if (!url) return "";
  const media = new URL(url, server.mediaOrigin);
  return new URL(media.pathname + media.search, server.mediaOrigin).href;
}
