import { tool } from "ai";
import { z } from "zod";
import { ActionTracker } from "../agent/action-tracker.ts";

export function createWebTools(tracker: ActionTracker) {
  return {
    fetch_url: tool({
      description: "Fetch content from a URL and return the response body.",
      inputSchema: z.object({
        url: z.string().url().describe("The URL to fetch"),
      }),
      execute: async ({ url }) => {
        try {
          const response = await fetch(url);
          const text = await response.text();
          return text.slice(0, 5000); // Limit to first 5000 chars
        } catch (error) {
          return `Error fetching URL: ${String(error)}`;
        }
      },
    }),

    parse_html: tool({
      description:
        "Parse HTML content and extract text or specific elements.",
      inputSchema: z.object({
        html: z.string().describe("HTML content to parse"),
        selector: z.string().optional().describe("CSS selector to extract"),
      }),
      execute: async ({ html, selector }) => {
        // Basic HTML parsing
        if (selector) {
          return `HTML parsing with selectors requires a DOM parser. Raw content available.`;
        }
        // Remove scripts and styles
        return html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
          .replace(/<[^>]+>/g, "")
          .slice(0, 5000);
      },
    }),
  };
}
