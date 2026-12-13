import { activeSites, blockedPath, matchingSite, defaultSiteIds, siteCatalog, parseWebsite, hostPermission } from "./sites.js";

const defaults = { enabled: false, selected: {}, visible: defaultSiteIds, customSites: [] };
const rulesApi = chrome.declarativeNetRequest;
let queue = Promise.resolve();

function enqueue(operation) {
  const result = queue.then(operation);
  queue = result.catch(error => console.error("Hundy:", error));
  return result;
}

async function readSettings() {
  const { settings = defaults } = await chrome.storage.local.get("settings");
  const current = { ...defaults, ...settings };
  if (!current.enabled && Object.keys(current.selected).length) {
    current.selected = {};
    await chrome.storage.local.set({ settings: current });
  }
  for (const site of current.customSites) {
    if (current.selected[site.id] && !await chrome.permissions.contains(hostPermission(site.domains[0]))) {
      current.selected = { ...current.selected, [site.id]: false };
      await chrome.storage.local.set({ settings: current });
    }
  }
  return current;
}

async function reconcile(settings) {
  const blocking = [];
  for (const site of activeSites(settings)) {
    if (!site.id.startsWith("custom:") || await chrome.permissions.contains(hostPermission(site.domains[0]))) {
      blocking.push(site);
    }
  }
  const existing = await rulesApi.getDynamicRules();
  await rulesApi.updateDynamicRules({
    removeRuleIds: existing.map(rule => rule.id),
    addRules: blocking.map(site => ({
      id: site.ruleId,
      priority: 1,
      action: { type: "redirect", redirect: { extensionPath: blockedPath(site) } },
      condition: { requestDomains: site.domains, resourceTypes: ["main_frame"] },
    })),
  });

  if (!blocking.length) return;
  const tabs = await chrome.tabs.query({});
  const updates = tabs.map(async tab => {
    const site = matchingSite(tab.pendingUrl || tab.url, blocking);
    if (site && tab.id !== undefined) {
      const current = await chrome.tabs.get(tab.id);
      if (matchingSite(current.pendingUrl || current.url, blocking) === site) {
        await chrome.tabs.update(tab.id, { url: chrome.runtime.getURL(blockedPath(site)) });
      }
    }
  });
  // A tab can close while the update is in flight.
  await Promise.allSettled(updates);
}

chrome.runtime.onInstalled.addListener(() => enqueue(async () => reconcile(await readSettings())));
chrome.runtime.onStartup.addListener(() => enqueue(async () => reconcile(await readSettings())));
chrome.permissions.onRemoved.addListener(() => enqueue(async () => reconcile(await readSettings())));

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.url !== chrome.runtime.getURL("popup.html")) return;
  if (!["get", "set", "add"].includes(message?.type)) return;
  enqueue(async () => {
    const previous = await readSettings();
    if (message.type === "get") {
      await reconcile(previous);
      return previous;
    }
    if (message.type === "add") {
      let domain;
      try {
        domain = parseWebsite(message.url);
      } catch (error) {
        return { ...previous, formError: error.message };
      }
      const catalog = siteCatalog(previous);
      const existing = matchingSite("https://" + domain, catalog);
      if (existing && previous.visible.includes(existing.id)) {
        return { ...previous, formError: "This website is already on your list." };
      }
      if (existing) {
        const next = { ...previous, visible: [...previous.visible, existing.id] };
        await chrome.storage.local.set({ settings: next });
        return next;
      }
      if (!await chrome.permissions.contains(hostPermission(domain))) {
        return { ...previous, formError: "Allow access to this website to add it." };
      }
      const site = {
        id: "custom:" + domain,
        ruleId: Math.max(...catalog.map(item => item.ruleId)) + 1,
        name: domain,
        domains: [domain],
      };
      const next = {
        ...previous,
        visible: [...previous.visible, site.id],
        customSites: [...previous.customSites, site],
      };
      await chrome.storage.local.set({ settings: next });
      return next;
    }
    if (typeof message.value !== "boolean") throw new Error("Invalid setting");
    const next = message.site === undefined
      ? { ...previous, enabled: message.value, selected: message.value ? previous.selected : {} }
      : { ...previous, selected: { ...previous.selected, [message.site]: message.value } };
    if (message.site !== undefined) {
      const site = siteCatalog(previous).find(item => item.id === message.site);
      if (!site) throw new Error("Unknown site");
      if (!previous.enabled) return previous;
      if (message.value && site.id.startsWith("custom:") && !await chrome.permissions.contains(hostPermission(site.domains[0]))) {
        throw new Error("Website permission required");
      }
    }
    await chrome.storage.local.set({ settings: next });
    try {
      await reconcile(next);
    } catch (error) {
      await chrome.storage.local.set({ settings: previous });
      await reconcile(previous);
      throw error;
    }
    return next;
  }).then(settings => respond({ settings }), () => respond({ error: true }));
  return true;
});
