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

export function activeSites(settings) {
  return settings.enabled ? sites.filter(site => settings.selected[site.id]) : [];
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
  return "/blocked.html?site=" + site.id;
}
