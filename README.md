# Greybreak

A free browser-based 3D coastal stealth marksman game built as a single offline-capable HTML file with **WebGL2** and procedural **Web Audio** — no sign-up, no ads, and zero external runtime dependencies.

**Play online:** [https://greybreak.pages.dev/](https://greybreak.pages.dev/)

![Greybreak Title Screen](docs/screenshots/01-title.png)

## Highlights

- **6 open coastal stealth missions** — choose high or low routes, scout, sabotage, and play in any order.
- **4 endless defence maps** — Causeway fort, Cinderpit, Whitefell, and Tollmere.
- **Practice range** — tune zeroing, wind, and long-range shots at your own pace.
- **Controls** — keyboard + mouse and standard controller support, with rebindable inputs.
- **Bilingual UI** — English by default, with one-click Simplified Chinese toggle.
- **Offline single-HTML build** — works directly from disk with no server or network required.
- **Privacy-first** — no ads, no mandatory accounts; optional play statistics default to **off**, and optional feedback is completely separate from gameplay.

## Screenshots

| Campaign | Mission | Defence |
| --- | --- | --- |
| ![Campaign](docs/screenshots/02-campaign.png) | ![Mission](docs/screenshots/03-mission.png) | ![Defence](docs/screenshots/04-defence.png) |

## Play Offline

1. Download **`greybreak-v0.5.3.html`** from the [Releases](https://github.com/AlexMakesItRun/greybreak/releases) page (or open `web/index.html` from this repository).
2. Double-click the file to open it in any modern browser with WebGL2 support (Chrome, Safari, Edge, Firefox).
3. Offline play runs completely locally. The optional feedback form and statistics require an online deployment.

## Repository Layout

```text
web/
  index.html         Single-file game (WebGL2 + procedural Web Audio)
  feedback.html      Optional bilingual feedback form & privacy notice
  admin.html         Token-protected owner console (contains no data)
  _worker.js         Dependency-free Cloudflare Pages Function (/api/*)
  _routes.json       Routes only /api/* to the Worker
  schema.sql         Cloudflare D1 SQLite schema
docs/
  DEPLOYMENT.md      Self-hosting guide for Cloudflare Pages Free + D1
  API-DOC.md         Public, admin, and read-only summary API reference
  screenshots/       In-game screenshots
```

## Self-Hosting

You can host your own copy for free on Cloudflare Pages + D1. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/API-DOC.md](docs/API-DOC.md).

## Contact & Notes

- This is a personal indie project built with AI assistance, unaffiliated with any third-party game franchise.
- Privacy questions or feedback: `greybreak@proton.me`
- Licensed under the [MIT License](LICENSE).

---

## 简体中文简介（《灰色行动》）

《灰色行动》（Greybreak）是一款基于 **WebGL2** 与程序化 **Web Audio** 的免费 3D 海岸潜行狙击网页游戏，单文件离线可玩，不用注册、没有广告，无任何外部运行时依赖。

- **在线试玩**：[https://greybreak.pages.dev/](https://greybreak.pages.dev/)
- **离线游玩**：前往 [Releases](https://github.com/AlexMakesItRun/greybreak/releases) 下载 `greybreak-v0.5.3.html`（或直接打开仓库内的 `web/index.html`），双击用现代浏览器打开即可。
- **核心内容**：6 关开放式海岸潜行战役（高/低双路线，任意顺序开局）、4 张无尽防守图、独立练习靶场，支持键鼠与手柄，默认英文并可一键切换简体中文。
- **说明**：个人借助 AI 制作的独立作品，与任何第三方游戏品牌无关。联系邮箱：`greybreak@proton.me`。协议：[MIT License](LICENSE)。
