# Greybreak

Scout a route through an occupied coastal town, cut the lights, and slip away. Or hold your ground as the tide opens a new route for the next wave.

[Play in your browser](https://greybreak.pages.dev/) · [Download the offline game](https://github.com/AlexMakesItRun/greybreak/releases/download/v0.6.0/greybreak-v0.6.0.html) · [简体中文](#简体中文)

![Greybreak main menu overlooking the lighthouse](docs/screenshots/01-title.png)

## Play your way

- **10 campaign missions.** Pick any mission in any order. Scout high and low routes, complete the objective and get out. Each of the four new missions has an optional objective.
- **10 endless defence maps.** Drop a bridge deck to buy 40 seconds, fall back through the orchard terraces or board up broken panes in the Winter Glasshouse.
- **10 weapons and two tactical tools.** Draw a shielded Warder away with a Sound lure, or trigger a switch from a distance with a Breaker clip.
- **Practice range.** Try the sights, adjust for wind and check your shots at long range.

Use a keyboard and mouse or a standard controller. You can rebind the controls and switch between English and Simplified Chinese from the title screen.

| Campaign | Winter Glasshouse | Endless defence |
| --- | --- | --- |
| ![Ten campaign missions](docs/screenshots/02-campaign.png) | ![Looking out through the glasshouse doors](docs/screenshots/03-mission.png) | ![Ten defence maps](docs/screenshots/04-defence.png) |

## Play offline

Download [greybreak-v0.6.0.html](https://github.com/AlexMakesItRun/greybreak/releases/download/v0.6.0/greybreak-v0.6.0.html) and open it in a browser with WebGL2 support. You can also open `web/index.html` directly. The game renders its 3D scenes with WebGL2 and generates sound with Web Audio. No server, account or internet connection is required to play.

The online game has no ads. Play statistics are off by default. Feedback is optional and separate from play statistics. Both features require an online deployment.

## Self-hosting

The standalone game is in `web/index.html`. To add the feedback page and optional statistics, follow the [Cloudflare Pages and D1 deployment guide](docs/DEPLOYMENT.md) and [API reference](docs/API-DOC.md).

| File under `web/` | Purpose |
| --- | --- |
| `feedback.html` | Bilingual feedback form and privacy notice |
| `admin.html` | Owner console that requires a token to access data |
| `_worker.js` and `_routes.json` | Serve the API at `/api/*` |
| `schema.sql` | Set up D1 separately. Keep this file out of the Pages upload. |

## 简体中文

《灰色行动》是一款免费的 3D 海岸潜行射击游戏。你可以在 10 关战役中自由选择任务，也可以在 10 张无尽防守地图上迎战一波波敌人。想先试枪，可以去独立靶场练习测距和风偏。

这一版增加了 4 关战役、6 张防守地图和 3 把枪。带上声音诱饵引开重盾兵，或用断路夹远程触发机关。游戏支持键鼠和手柄，主菜单可切换简体中文。

[在线试玩](https://greybreak.pages.dev/) · [下载离线单文件](https://github.com/AlexMakesItRun/greybreak/releases/download/v0.6.0/greybreak-v0.6.0.html)

下载后用支持 WebGL2 的浏览器打开即可游玩，无需注册，没有广告。游玩统计默认关闭，反馈和统计功能仅在线上提供。

## Credits

Greybreak is an independent personal project made with AI assistance. It has no affiliation with any other game franchise.

《灰色行动》是借助 AI 制作的个人独立作品。联系邮箱为 greybreak@proton.me，项目采用 [MIT 许可](LICENSE)。

Alex Makes Things · greybreak@proton.me · [MIT License](LICENSE)
