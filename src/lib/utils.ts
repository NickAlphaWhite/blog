import { postSlug } from "./permalinks.mjs";
import { getCollection } from "astro:content";

// ── Country/region editions, managed in one source of truth ──
import regionConfig from "../config/regions.json";

export const regionGroups = regionConfig.groups;
export const regionMap: Record<string, string> = Object.fromEntries(
  regionGroups.flatMap(group => group.items.map(({ code, lang }) => [code, lang]))
);
export const regionNames: Record<string, string> = Object.fromEntries(
  regionGroups.flatMap(group => group.items.map(({ code, name }) => [code, name]))
);
export const legacyRegionAliases: Record<string, string> = regionConfig.aliases;
export const allRegions = Object.keys(regionMap);
export { postSlug };
export const allLangs = [...new Set(Object.values(regionMap))];

// BCP-47 html[lang] mapping for native typography & hyphenation
export function htmlLangFor(region: string, langCode: string): string {
  if (region === "cn" || region === "sg-zh") return "zh-CN";
  if (region === "tw") return "zh-TW";
  if (region === "hk") return "zh-HK";
  if (region === "mo") return "zh-MO";
  if (langCode === "zh") return "zh-CN";
  if (langCode === "zh-tw") return "zh-TW";
  if (langCode === "zh-yue") return "zh-HK";
  if (langCode === "fr") return region === "ca-fr" ? "fr-CA" : "fr-FR";
  if (langCode === "en") {
    if (region === "uk") return "en-GB";
    if (region === "au") return "en-AU";
    if (region === "nz") return "en-NZ";
    if (region === "ca-en") return "en-CA";
    if (region === "sg-en") return "en-SG";
    return "en-US";
  }
  return langCode || "en";
}

// Strip markdown syntax to create clean plain-text excerpts
export function stripMarkdown(md?: string): string {
  if (!md) return "";
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, " ")
    .replace(/[*_~]+/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function postExcerpt(subtitle?: string, body?: string, maxLen = 96): string {
  if (subtitle && subtitle.trim()) return subtitle.trim();
  const plain = stripMarkdown(body);
  if (!plain) return "";
  return plain.length > maxLen ? plain.slice(0, maxLen).trimEnd() + "…" : plain;
}

export function estimateReadingMinutes(body?: string): number {
  const plain = stripMarkdown(body);
  if (!plain) return 1;
  const cjkCount = (plain.match(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const latinWords = plain
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const mins = Math.round(cjkCount / 320 + latinWords / 220);
  return Math.max(1, mins);
}

export function formatAppleDate(date: Date, langCode: string, region?: string): string {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  if (langCode === "zh" || langCode === "zh-tw" || langCode === "zh-yue") {
    return `${y} 年 ${m} 月 ${d} 日`;
  }
  if (langCode === "fr") {
    return new Intl.DateTimeFormat(region === "ca-fr" ? "fr-CA" : "fr-FR", {
      year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
    }).format(date);
  }
  // UK, Australia, New Zealand & Singapore use Day Month Year ("22 July 2026"); US & Canada use Month Day, Year ("July 22, 2026")
  const locale =
    region === "uk" ? "en-GB" :
    region === "au" ? "en-AU" :
    region === "nz" ? "en-NZ" :
    region === "sg-en" ? "en-SG" :
    region === "ca-en" ? "en-CA" : "en-US";
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(date);
}

// Language labels (for chooser pages)
export const langLabels: Record<string, string> = {
  zh: "简体中文", "zh-tw": "繁體中文", "zh-yue": "粵語",
  en: "English", ja: "日本語", ko: "한국어",
  fr: "Français", de: "Deutsch", es: "Español",
  it: "Italiano", pt: "Português", nl: "Nederlands",
  ru: "Русский", th: "ไทย",
};

/**
 * zh-yue / zh-tw should also match zh posts (fallback).
 * Returns a predicate so getCollection can filter correctly.
 */
export function langMatcher(langCode: string): (postLang: string) => boolean {
  return (l: string) => l === langCode;
}

// ── Slug helper ──────────────────────────────────────────────────
/** Strip the content-directory prefix and .md extension from a post ID.
 *  e.g. "cn/2025-01-01-hello" → "2025-01-01-hello"
 *  Regions have separate content directories, even when they share a language. */
export function getSlug(postId: string): string {
  return postId.replace(/^.*\//, "").replace(/\.md$/, "");
}

// ── Categories ──────────────────────────────────────────────────
export async function getCatsConfig(): Promise<Record<string, any>> {
  const fs = await import("node:fs");
  const path = await import("node:path");
  return JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "src/config/categories.json"), "utf-8"),
  );
}

export function catLabel(
  key: string,
  langCode: string,
  catsConfig: Record<string, any>,
): string {
  return catsConfig[key]?.label?.[langCode]
    || catsConfig[key]?.label?.zh
    || catsConfig[key]?.label?.en
    || key;
}

export function subLabel(
  catKey: string,
  subKey: string,
  langCode: string,
  catsConfig: Record<string, any>,
): string {
  const sc = catsConfig[catKey]?.subcategories?.[subKey];
  return typeof sc === "object" ? (sc[langCode] || sc.zh || sc.en || subKey) : (sc || subKey);
}

// ── Dropdown data builder ───────────────────────────────────────
export function buildDdObj(
  categories: string[],
  catsConfig: Record<string, any>,
  langCode: string,
  lang: string,
  byCategory: (cat: string) => any[],
) {
  return Object.fromEntries(
    categories.map((cat) => {
      const subs = catsConfig[cat]?.subcategories || {};
      return [
        cat,
        {
          label: catLabel(cat, langCode, catsConfig),
          all: `/${lang}/category/${cat}`,
          posts: byCategory(cat)
            .slice(0, 3)
            .map((p: any) => ({
              title: p.data.title,
              url: `/${lang}/${postSlug(p.id, p.data)}`,
            })),
          subcategories: Object.entries(subs).map(([key, val]: [string, any]) => ({
            name: typeof val === "object" ? (val[langCode] || val.zh || val.en || key) : (val || key),
            url: `/${lang}/category/${cat}?sub=${key}`,
          })),
        },
      ];
    }),
  );
}

// ── Search data builder ─────────────────────────────────────────
export function buildSearchPosts(
  posts: any[],
  lang: string,
  catsConfig: Record<string, any>,
  langCode: string,
) {
  return posts.map((p) => ({
    title: p.data.title,
    excerpt: postExcerpt(p.data.subtitle, p.body, 140),
    category: catLabel(p.data.category, langCode, catsConfig),
    url: `/${lang}/${postSlug(p.id, p.data)}/`,
  }));
}
