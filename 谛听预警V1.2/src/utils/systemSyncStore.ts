import { Article, Topic } from "../types";
import { SchemeItem } from "../components/SchemeSettingsView";

const SCHEMES_KEY = "diting_synced_schemes_v1";
const TOPICS_KEY = "diting_synced_topics_v1";
const WAREHOUSE_ARTICLES_KEY = "diting_synced_warehouse_articles_v1";
const WAREHOUSE_MAP_KEY = "diting_synced_article_warehouses_v1";

export function saveSyncedSchemes(schemes: SchemeItem[]) {
  try {
    localStorage.setItem(SCHEMES_KEY, JSON.stringify(schemes));
    window.dispatchEvent(new CustomEvent("diting-sync-schemes"));
  } catch {
    // ignore storage errors
  }
}

export function loadSyncedSchemes(): SchemeItem[] | null {
  try {
    const raw = localStorage.getItem(SCHEMES_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSyncedTopics(topics: Topic[]) {
  try {
    localStorage.setItem(TOPICS_KEY, JSON.stringify(topics));
    window.dispatchEvent(new CustomEvent("diting-sync-topics"));
  } catch {
    // ignore storage errors
  }
}

export function loadSyncedTopics(): Topic[] | null {
  try {
    const raw = localStorage.getItem(TOPICS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function recordWarehousedArticle(
  article: Article,
  warehouseNames: string[]
) {
  try {
    // 1. Save article in warehoused articles pool
    const rawArticles = localStorage.getItem(WAREHOUSE_ARTICLES_KEY);
    const list: Article[] = rawArticles ? JSON.parse(rawArticles) : [];
    const existsIdx = list.findIndex((a) => a.id === article.id);
    const enriched: Article = { ...article, inDatabase: true };
    if (existsIdx >= 0) {
      list[existsIdx] = enriched;
    } else {
      list.unshift(enriched);
    }
    localStorage.setItem(WAREHOUSE_ARTICLES_KEY, JSON.stringify(list.slice(0, 200)));

    // 2. Save article -> warehouseNames mapping
    const rawMap = localStorage.getItem(WAREHOUSE_MAP_KEY);
    const map: Record<string, string[]> = rawMap ? JSON.parse(rawMap) : {};
    const current = map[article.id] || [];
    map[article.id] = Array.from(new Set([...current, ...warehouseNames]));
    localStorage.setItem(WAREHOUSE_MAP_KEY, JSON.stringify(map));

    window.dispatchEvent(new CustomEvent("diting-sync-warehouse"));
  } catch {
    // ignore storage errors
  }
}

export function loadWarehousedArticles(): {
  articles: Article[];
  warehouseMap: Record<string, string[]>;
} {
  try {
    const rawArticles = localStorage.getItem(WAREHOUSE_ARTICLES_KEY);
    const rawMap = localStorage.getItem(WAREHOUSE_MAP_KEY);
    return {
      articles: rawArticles ? JSON.parse(rawArticles) : [],
      warehouseMap: rawMap ? JSON.parse(rawMap) : {},
    };
  } catch {
    return { articles: [], warehouseMap: {} };
  }
}
