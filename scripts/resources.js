const fs = require("fs");
const path = require("path");

const RESOURCES_FILE = path.join(__dirname, "..", "content", "resources.json");
const RESOURCE_TYPES = ["article", "site", "video", "paper"];

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeResources(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || !Array.isArray(value.entries)) {
    throw new Error("resources must contain an entries array");
  }

  return {
    title: cleanText(value.title) || "resources.",
    description: cleanText(value.description),
    entries: value.entries.map((entry, index) => {
      const title = cleanText(entry?.title);
      const url = cleanText(entry?.url);
      const type = cleanText(entry?.type);
      let parsed;
      try {
        if (/^https?:\/\//i.test(url)) parsed = new URL(url);
      } catch {}
      if (!title || !parsed?.hostname || !["http:", "https:"].includes(parsed.protocol) ||
          parsed.username || parsed.password || !RESOURCE_TYPES.includes(type)) {
        throw new Error(`resource ${index + 1}: enter a title, a valid http(s) URL and a resource type`);
      }

      return {
        title,
        url: parsed.href,
        type,
        description: cleanText(entry.description),
        author: cleanText(entry.author),
        tags: Array.isArray(entry.tags) ? [...new Set(entry.tags.map(cleanText).filter(Boolean))] : []
      };
    })
  };
}

function readResources() {
  if (!fs.existsSync(RESOURCES_FILE)) {
    return { title: "resources.", description: "Articles, sites, videos, and papers I’ve found interesting.", entries: [] };
  }
  return normalizeResources(JSON.parse(fs.readFileSync(RESOURCES_FILE, "utf8")));
}

function saveResources(value) {
  const resources = normalizeResources(value);
  fs.mkdirSync(path.dirname(RESOURCES_FILE), { recursive: true });
  fs.writeFileSync(RESOURCES_FILE, JSON.stringify(resources, null, 2) + "\n", "utf8");
  return resources;
}

module.exports = { readResources, saveResources, normalizeResources };
