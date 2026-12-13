export const sites = [
  { id: "x", ruleId: 1, name: "X (Twitter)", domains: ["x.com", "twitter.com"] },
  { id: "youtube", ruleId: 2, name: "YouTube", domains: ["youtube.com", "youtu.be"] },
  { id: "reddit", ruleId: 3, name: "Reddit", domains: ["reddit.com", "redd.it"] },
  { id: "instagram", ruleId: 4, name: "Instagram", domains: ["instagram.com"] },
  { id: "facebook", ruleId: 5, name: "Facebook", domains: ["facebook.com", "fb.com"] },
  { id: "tiktok", ruleId: 6, name: "TikTok", domains: ["tiktok.com"] },
  { id: "threads", ruleId: 7, name: "Threads", domains: ["threads.net", "threads.com"] },
];

export const defaultSiteIds = sites.slice(0, 4).map(site => site.id);

export function siteCatalog(settings) {
  return [...sites, ...(settings.customSites ?? [])];
}

export function activeSites(settings) {
  return settings.enabled ? siteCatalog(settings).filter(site => settings.selected[site.id]) : [];
}

export function parseWebsite(value) {
  const text = value.trim();
  if (!text || /\s/.test(text)) throw new Error("Enter a valid website URL.");
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : "https://" + text);
  } catch {
    throw new Error("Enter a valid website URL.");
  }
  const domain = url.hostname.toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password
      || !domain.includes(".") || !domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))
      || /^\d+(?:\.\d+){3}$/.test(domain)) {
    throw new Error("Enter a valid website domain or HTTP(S) URL.");
  }
  return domain;
}

export function hostPermission(domain) {
  return { origins: ["*://*." + domain + "/*"] };
}

export function matchingSite(url, candidates) {
  if (!url) return undefined;
  const { protocol, hostname } = new URL(url);
  if (protocol !== "http:" && protocol !== "https:") return undefined;
  const host = hostname.replace(/\.$/, "");
  return candidates.find(site =>
    site.domains.some(domain => host === domain || host.endsWith("." + domain))
  );
}

export function blockedPath(site) {
  return "/blocked.html?site=" + encodeURIComponent(site.id);
}
