# Greybreak

Scout a route through an occupied coastal town, cut the lights, and slip away. Or hold your ground on the causeway as the next wave pushes in.

[Play in your browser](https://greybreak.pages.dev/) · [Download offline HTML (2.9 MB)](https://github.com/AlexMakesItRun/greybreak/releases/download/v1.0.0/greybreak-v1.0.0.html) · [Full 2K PBR & Audio Pack](https://github.com/AlexMakesItRun/greybreak/releases/tag/v1.0.0) · [简体中文](#简体中文)

![Greybreak 4x sniper scope overlooking the coastal fortress and fishing trawler](docs/screenshots/01-scope-coast.png)

## What's in v1.0.0

- **10 open campaign missions.** Pick any mission in any order. Scout high and low routes, mark targets, sabotage equipment, and complete optional side objectives.
- **10 endless defence maps.** Hold Causeway Fort, drop bridges, board up broken panes in the Winter Glasshouse, and deploy MG42 nests or 81 mm mortars.
- **12 authentic weapons & tactical kit.** Kar98k + ZF39, PPK, M249, RPG-7V, M82A1, Desert Eagle, M134, MP5SD, AK-47, SVD, MG42, and 81 mm mortar — plus Sound lures, Breaker clips, grenades, and mines.
- **2K PBR materials, per-map skies & 3D hero landmarks.** Supports optional 2K seamless PBR sets (biomes, characters, weapons, tactical props), per-map 2K equirectangular skies, and binary `.glb` 3D landmarks with pause-resident caching and frustum culling.
- **Tactile gunplay & optics.** Picture-in-picture sniper scope with optical vignette and illuminated reticle, directional brass shell ejection, barrel smoke wisps, and material-matched 3D impact sparks.
- **Dynamic 5-state score & studio audio pack.** Supports 341 optional sound events with a built-in audition page (`audio-audition.html`) and seamless procedural Web Audio fallback offline.
- **Controls, saves & bilingual UI.** Keyboard + mouse and tactical Xbox controller layout, save export/import, live 3D title & armoury scenes, and one-click English / Simplified Chinese toggle.

| Night Shift at the Brickworks | The Slow Convoy | Causeway Fort Defence |
| --- | --- | --- |
| ![Night Shift at the Brickworks](docs/screenshots/02-kiln-sunset.png) | ![The Slow Convoy with 3D searchlight tower](docs/screenshots/03-snow-tower.png) | ![Causeway Fort endless defence](docs/screenshots/04-hold-defence.png) |

## Play offline

- **Quick single-file edition (`2.9 MB`):** Download [greybreak-v1.0.0.html](https://github.com/AlexMakesItRun/greybreak/releases/download/v1.0.0/greybreak-v1.0.0.html) (or open `web/index.html`) directly in any modern browser with WebGL2 support. No server, account, or internet connection required.
- **Full 2K PBR + 3D Heroes + 341-Sound edition:** Download `greybreak-v1.0.0-full-assets.zip` from the [v1.0.0 Release](https://github.com/AlexMakesItRun/greybreak/releases/tag/v1.0.0), unzip, and serve locally (macOS users can double-click `Play-Greybreak.command`; or run `python3 -m http.server 8790` in the unzipped folder and open `http://127.0.0.1:8790/`).

The online game has no ads and no accounts. Play statistics are off by default. Optional feedback is completely separate from gameplay.

## Self-hosting

The standalone game lives in `web/index.html`. To host the full experience with optional feedback and statistics on Cloudflare Pages Free + D1, follow the [deployment guide](docs/DEPLOYMENT.md) and [API reference](docs/API-DOC.md).

| File under `web/` | Purpose |
| --- | --- |
| `index.html` | Single-file WebGL2 game (works standalone or with optional `assets/` & `audio-pack/`) |
| `audio-audition.html` | Interactive audition page for all 341 optional sound events |
| `feedback.html` | Bilingual feedback form and privacy notice |
| `admin.html` | Token-protected owner console (contains no data) |
| `_worker.js` and `_routes.json` | Serve the API at `/api/*` |
| `_headers` | Static cache-control and security headers for Cloudflare Pages |
| `schema.sql` | Initialize D1 separately — keep out of the public Pages upload |

## 简体中文

《灰色行动》（Greybreak）v1.0.0 是一款免费的 3D 海岸潜行狙击与无尽防守网页游戏，免注册、无广告。包含 10 关开放式潜行战役、10 张无尽防守地图、独立实弹靶场与 12 件经典武器。

v1.0.0 全面升级了 2K PBR 材质与逐关全景天空盒、多 `.glb` 3D 英雄地标高模、5 状态动态交响配乐与 341 组电影级音效、画中画 4× 狙击镜光学质感、定向黄铜抛壳与材质命中火花，并支持存档导出/导入、键鼠与手柄映射以及中英文一键切换。

[在线试玩](https://greybreak.pages.dev/) · [下载离线单文件（2.9 MB）](https://github.com/AlexMakesItRun/greybreak/releases/download/v1.0.0/greybreak-v1.0.0.html) · [完整 2K 高清资源包](https://github.com/AlexMakesItRun/greybreak/releases/tag/v1.0.0)

## Credits

Greybreak is an independent personal project made with AI assistance. It has no affiliation with any other game franchise.

《灰色行动》是借助 AI 制作的个人独立作品。联系邮箱为 greybreak@proton.me，项目采用 [MIT 许可](LICENSE)。

Alex Makes Things · greybreak@proton.me · [MIT License](LICENSE)
