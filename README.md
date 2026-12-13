# Hundy

Hundy is a Chrome extension that blocks selected social media sites.

## Install locally

1. Open `chrome://extensions` in Chrome.
2. Enable Developer mode.
3. Select **Load unpacked** and choose the Hundy folder containing `manifest.json`.
4. Open Hundy from the extensions menu.

## Use Hundy

The red rocker switch turns blocking on (I) or off (O). Select the sites you want blocked using the individual switches. X, YouTube, Reddit and Instagram appear initially. Select **Add new**, paste a website URL or domain, and choose **Add website**. For example, paste `https://www.linkedin.com/feed/` to add LinkedIn’s domain. The new switch starts off. Custom websites use the browser’s built-in blocked-page response, while the bundled platforms open Hundy’s blocked page.

For example, enabling the rocker and X blocks both x.com and twitter.com, including their subdomains. Turning off the rocker clears all site selections. Turning it back on leaves each site off until you select it again.

## Development

The extension uses Manifest V3, JavaScript, HTML, CSS and local Chrome storage. No build step or backend is required. Reload the extension from Chrome's extensions page after editing files.

See [the engineering plan](ENGINEERING-PLAN.md) for architecture and acceptance checks. Live Chrome acceptance testing is pending.
