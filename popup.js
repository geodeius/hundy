import { sites, defaultSiteIds } from "./sites.js";

const master = document.querySelector("#enabled");
const powerLabel = document.querySelector("#power-label");
const list = document.querySelector("#sites");
const add = document.querySelector("#add");
const additional = document.querySelector("#additional-sites");
const status = document.querySelector("#status");
let settings;

master.addEventListener("change", () => request({ type: "set", value: master.checked }));
add.addEventListener("click", () => {
  additional.hidden = !additional.hidden;
  add.setAttribute("aria-expanded", String(!additional.hidden));
});

function render() {
  master.checked = settings.enabled;
  powerLabel.textContent = settings.enabled ? "On" : "Off";
  master.disabled = false;
  const visible = new Set(settings.visible ?? defaultSiteIds);
  list.replaceChildren();
  additional.replaceChildren();
  for (const site of sites) {
    if (visible.has(site.id)) {
      const label = document.createElement("label");
      label.className = "row";
      const name = document.createElement("span");
      name.textContent = site.name;
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("role", "switch");
      input.checked = Boolean(settings.selected[site.id]);
      input.addEventListener("change", () => request({ type: "set", site: site.id, value: input.checked }));
      label.append(name, input);
      list.append(label);
    } else {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "site-option";
      option.textContent = site.name;
      option.addEventListener("click", async () => {
        await request({ type: "add", site: site.id });
        if (settings.visible.includes(site.id)) {
          additional.hidden = true;
          add.setAttribute("aria-expanded", "false");
        }
      });
      additional.append(option);
    }
  }
  add.hidden = additional.childElementCount === 0;
  add.disabled = false;
}

async function request(message) {
  for (const control of document.querySelectorAll("button, input")) control.disabled = true;
  status.textContent = "";
  try {
    const result = await chrome.runtime.sendMessage(message);
    if (!result?.settings) throw new Error("Settings unavailable");
    settings = result.settings;
  } catch {
    status.textContent = message.type === "get"
      ? "Couldn’t load settings. Reopen Hundy to retry."
      : "Couldn’t update blocking. Try again.";
  } finally {
    if (settings) render();
  }
}

request({ type: "get" });
