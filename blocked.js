import { sites, parseWebsite } from "./sites.js";

const siteId = new URLSearchParams(location.search).get("site");
const site = sites.find(candidate => candidate.id === siteId);
if (site) document.querySelector("#heading").textContent = site.name + " is blocked";
else if (siteId?.startsWith("custom:")) {
  try {
    const domain = parseWebsite(siteId.slice("custom:".length));
    document.querySelector("#heading").textContent = domain + " is blocked";
  } catch {
    // Invalid or missing site ID uses the generic heading.
  }
}

const leave = document.querySelector("#leave");
const canGoBack = window.navigation?.canGoBack ?? history.length > 1;
leave.textContent = canGoBack ? "Go back" : "Close tab";
leave.addEventListener("click", async () => {
  if (canGoBack) {
    history.back();
    return;
  }
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id !== undefined) await chrome.tabs.remove(tab.id);
});
