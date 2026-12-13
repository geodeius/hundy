import { sites, defaultSiteIds, siteCatalog, matchingSite, parseWebsite, hostPermission } from "./sites.js";

const master = document.querySelector("#enabled");
const list = document.querySelector("#sites");
const add = document.querySelector("#add");
const additional = document.querySelector("#additional-sites");
const status = document.querySelector("#status");
const website = document.querySelector("#website-url");
const formError = document.querySelector("#form-error");
let settings;

master.addEventListener("change", () => request({ type: "set", value: master.checked }));
add.addEventListener("click", () => {
  additional.hidden = !additional.hidden;
  add.setAttribute("aria-expanded", String(!additional.hidden));
  if (!additional.hidden) website.focus();
});

additional.addEventListener("submit", async event => {
  event.preventDefault();
  formError.textContent = "";
  const url = website.value;
  let domain;
  try {
    domain = parseWebsite(url);
  } catch (error) {
    formError.textContent = error.message;
    return;
  }
  const existing = matchingSite("https://" + domain, siteCatalog(settings));
  if (existing && settings.visible.includes(existing.id)) {
    formError.textContent = "This website is already on your list.";
    return;
  }
  website.disabled = true;
  additional.querySelector("button").disabled = true;
  try {
    if (!existing && !await chrome.permissions.request(hostPermission(domain))) {
      formError.textContent = "Allow access to this website to add it.";
      return;
    }
    if (await request({ type: "add", url })) {
      website.value = "";
      additional.hidden = true;
      add.setAttribute("aria-expanded", "false");
    }
  } catch {
    formError.textContent = "Couldn’t add this website. Try again.";
  } finally {
    website.disabled = false;
    additional.querySelector("button").disabled = false;
  }
});

function render() {
  master.checked = settings.enabled;
  master.disabled = false;
  const visible = new Set(settings.visible ?? defaultSiteIds);
  list.replaceChildren();
  for (const site of siteCatalog(settings)) {
    if (visible.has(site.id)) {
      const label = document.createElement("label");
      label.className = "row";
      const name = document.createElement("span");
      name.textContent = site.name;
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("role", "switch");
      input.checked = settings.enabled && Boolean(settings.selected[site.id]);
      input.disabled = !settings.enabled;
      input.addEventListener("change", async () => {
        if (input.checked && !sites.includes(site)) {
          try {
            if (!await chrome.permissions.request(hostPermission(site.domains[0]))) {
              input.checked = false;
              status.textContent = "Allow access to this website to block it.";
              return;
            }
          } catch {
            input.checked = false;
            status.textContent = "Couldn’t request website access. Try again.";
            return;
          }
        }
        await request({ type: "set", site: site.id, value: input.checked });
      });
      label.append(name, input);
      list.append(label);
    }
  }
  add.disabled = false;
  website.disabled = false;
  additional.querySelector("button").disabled = false;
}

async function request(message) {
  for (const control of document.querySelectorAll("button, input")) control.disabled = true;
  status.textContent = "";
  try {
    const result = await chrome.runtime.sendMessage(message);
    if (!result?.settings) throw new Error("Settings unavailable");
    const { formError: error, ...next } = result.settings;
    settings = next;
    if (error) {
      formError.textContent = error;
      return false;
    }
    return true;
  } catch {
    status.textContent = message.type === "get"
      ? "Couldn’t load settings. Reopen Hundy to retry."
      : "Couldn’t update blocking. Try again.";
    return false;
  } finally {
    if (settings) render();
  }
}

request({ type: "get" });
