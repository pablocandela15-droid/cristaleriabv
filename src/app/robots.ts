import type { MetadataRoute } from "next";
import { site } from "@/content/site";

/**
 * Buscadores y asistentes de IA (ChatGPT, Claude, Perplexity, Gemini, Apple…)
 * pueden leer toda la web pública, para que la recomienden y la citen.
 */
const BOTS_IA = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin"] },
      { userAgent: BOTS_IA, allow: "/", disallow: ["/admin"] },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
