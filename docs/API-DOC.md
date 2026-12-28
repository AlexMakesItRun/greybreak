# Greybreak R009.1a API

All addresses start with `/api/v1/`. Requests and answers are JSON in UTF-8. Days and times are UTC. Nothing here is cached or open to other sites.

| Method | Address | For | Access |
| --- | --- | --- | --- |
| GET | `config` | Feedback form | Open |
| POST | `feedback` | Send feedback | Open |
| POST | `feedback/delete` | Sender deletes one message | Deletion code |
| POST | `feedback/forget` | Clear a feedback browser ID | The ID itself |
| POST | `telemetry` | Play statistics | Open, with the consent mark |
| POST | `telemetry/forget` | Delete everything tied to a statistics ID | The ID itself |
| GET | `agent/summary` | Read-only totals for an agent | `AGENT_TOKEN` |
| GET | `admin/status`, `admin/feedback`, `admin/summary` | Owner view | `ADMIN_TOKEN` |
| POST | `admin/feedback/delete`, `admin/cleanup` | Owner view | `ADMIN_TOKEN` |

## Access

Send `Authorization: Bearer <token>`. A token in the address is ignored. Each token opens only its own addresses.

- No token or a wrong one: 401.
- Token missing on the server, shorter than 24 characters, or the same for both: 503 `not_configured`. The part stays closed.

## Errors

    { "ok": false, "error": { "code": "degraded", "message": { "en": "...", "zh": "..." } } }

| Status | Codes |
| --- | --- |
| 400, 413, 415 | `bad_request`, `too_large` |
| 401, 403 | `unauthorized`, `forbidden` (another site), `check_failed` (visitor check) |
| 404, 405 | `not_found`, `method` |
| 422 | `invalid` with `field`, or `empty` |
| 429 | `too_many`, with `Retry-After` |
| 503 | `degraded` (daily budget used, with `Retry-After`), `not_configured`, `unavailable` |

## Agent summary

    curl -H "Authorization: Bearer $AGENT_TOKEN" "https://<site>/api/v1/agent/summary?from=2027-01-01&to=2027-01-31"

| Filter | Values | If left out |
| --- | --- | --- |
| `from`, `to` | `YYYY-MM-DD`, both included, up to 366 days apart | The last 90 days |
| `version` | Such as `R008.0a` | All |
| `actual_platform` | `windows` `macos` `linux` `other` `unknown` `skipped` | All |
| `desired_platform` | `windows` `macos` `linux` `web_only` `unknown` `skipped` | All |

Any other parameter gives 400. Statistics hold no desired platform; with that filter they are not narrowed, and `telemetry.filters_not_applied` says so.

**`null` means no data, not yet complete, or held back. It never means zero.**

| Part of the answer | Contents |
| --- | --- |
| `schema_version` | `"1.0"` |
| `generated_at`, `range`, `filters` | What was asked |
| `feedback.feedback_count` | Every record |
| `feedback.deduplicated_sample_count` | One per browser ID, the newest as of `to`, plus every record without an ID |
| `feedback.ratings`, `difficulty`, `actual_platform`, `desired_platform` | From the deduplicated sample. Ratings give `answers`, `mean`, `distribution` |
| `feedback.issues` | From every record |
| `desktop_survey` | The price question, below |
| `telemetry.consenting_browsers` | Browser IDs first seen in the range |
| `telemetry.browsers_that_entered_play` | Of those, how many entered a mission, defence or the range |
| `telemetry.session_starts`, `sessions_with_play` | Sessions |
| `telemetry.average_active_seconds_per_session`, `..._per_played_session` | Play only. Pauses, menus, the map screen and hidden tabs are excluded |
| `telemetry.modes`, `maps` | `starts`, `active_seconds`, `active_share` |
| `telemetry.first_session` | `exit_reasons`, and `exit_stages` split by reason. `still_open` is kept apart |
| `telemetry.platforms`, `diagnostics` | Distributions. Device details only from players who added them |
| `telemetry.retention` | `d1`, `d7` and `cohorts` |
| `coverage` | `degraded_days` and `caveats`. Please repeat the caveats with any figure |

It never holds an IP address, browser ID, nickname or text a player wrote.

### Return after 1 and 7 days

A cohort is the browsers whose first session start fell on one UTC day. `d1` counts those that started a session exactly one UTC day later, `d7` seven days later. A cohort counts
only when that later day is over; until then its value is `null`. The overall figures use complete cohorts only.

### Price question

- `valid_answers`: everyone who chose an answer. Skipped ones are in `skipped_answers`.
- `willing_to_pay`: `numerator` is answers naming 2.99, 4.99, 9.99 or 14.99_plus. `denominator` is all valid answers, so undecided counts in the base but never as willing.
- `willing_to_pay_of_decided`: the same count over valid answers without undecided.
- `by_desired_platform`: groups and cells under 5 are `null`, zero included, and so is any further figure that would let one be worked out.
- With a platform filter the main figures follow the same rule. Without one they are exact.

### Exit reasons

| Reason | Meaning |
| --- | --- |
| `normal_end` | The run had reached its own end: mission won or lost, defence overrun, all targets on the range hit |
| `voluntary_exit` | Left from a pause, a menu or the title before that |
| `unknown_interrupt` | The page went away in the middle of play, or no word came for 30 minutes. Crash, reload and closing the window cannot be told apart |

Stages are short codes such as `title`, `fog.find2`, `storm.won`, `pit.wave_5_9` or `range`.

### Maps

The service has known 21 map codes since R006.0a and is unchanged. Since R006.0 all 21 are in the game and none is reserved any more. R006.1 and the three stages of R007 add no map, stage or field. `telemetry.maps` always lists all 21, with zero
for those nobody has played.

| Mode | Codes |
| --- | --- |
| `campaign` | `coast` `fog` `rail` `tide` `snow` `storm` `dam` `kiln` `reed` `cable` |
| `defence` | `hold` `pit` `frost` `mere` `slip` `tiers` `span` `silo` `palm` `mill` |
| `practice` | `range` |

Stage codes of missions 7 to 10: `dam.gallery` `dam.valves` `dam.out`, `kiln.ledger` `kiln.press` `kiln.out`, `reed.barge` `reed.lock` `reed.out`, `cable.lower` `cable.summit`
`cable.out`, each mission also with `.won`. All ten defence maps use `.wave_1`, `.wave_2_4`, `.wave_5_9` and `.wave_10_plus`, for example
`slip.wave_1` or `mill.wave_10_plus`. An update may name up to 21 maps.

## Sending feedback

    POST /api/v1/feedback
    { "schema": 1, "receipt": "<32 random hex digits>", "version": "R008.0a", "lang": "en",
      "ratings": { "overall": 4, "visuals": 5, "audio": 4, "controls": 3 }, "difficulty": "just_right",
      "category": "bug", "details": "...", "suggestions": "...", "nickname": "...",
      "actual_platform": "macos", "desired_platform": "macos", "price": "9.99",
      "consent": { "diagnostics": false, "ip": false, "browser_id": false } }

| Field | Rule |
| --- | --- |
| `schema`, `receipt`, `version`, `lang` | Required. `receipt` is the deletion code; the server keeps only its digest. The same code sent twice is stored once |
| `ratings` | 1 to 5 each |
| `difficulty` | `too_easy` `just_right` `too_hard` |
| `category` | `none` `bug` `crash` `performance` `controls` `visuals` `audio` `difficulty` `saves` `translation` `accessibility` `idea` `other` |
| `details`, `suggestions` | 2,000 characters each. `nickname`: 40 |
| `price` | `free_only` `2.99` `4.99` `9.99` `14.99_plus` `undecided`, or left out |
| `diagnostics`, `browser_id` | Read only with their consent, otherwise ignored |
| `turnstile_token` | Needed when the visitor check is on |

The answer, 201 or 200 for a repeat, has `stored`, which says whether device details, browser ID and IP were kept. Unknown fields are refused.

A browser ID is `YYYYMMDD-` and 32 random hex digits. The day in it lets the server enforce the 30 days.

## Play statistics

`event: "start"` opens a session: `browser_id`, `session_id`, `version`, `platform`. `event: "update"` carries totals so far: `seq`, `stage`, `exit`, and `maps` with
`map`, `starts` and `active_s`. Both need `consent: true`. Totals only grow and are cut to the time that has really passed, so repeats and late arrivals change nothing.

## Owner addresses

- `admin/feedback`: the filters above, `category`, `limit` (1 to 50) and `before` (from `next_before`).
- `admin/feedback/delete`: `{ "ids": [1, 2] }`, up to 50.
- `admin/cleanup`: clears everything expired and reports what remains. Repeat while `complete` is false.
- `admin/status`: how much is stored and expired, and today's use against the budget.
- `admin/summary`: the same as the agent summary.

# The game's weapons and emplacements (R008.1a)

None of this goes through the service either. It is written down for whoever changes the game or makes files for it.

## The ten weapons

| No. | Key in packs (sound) | Model pack | Magazine and reserve | Seconds a round | Reload, s | Damage | Muzzle speed, m/s | Loudness, m | Sight |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 Kar98k, 7.92 x 57 | `kar98k` | `kar98k` | 5 and 500 | 1.15 | 2.5 | 125 | 340 | 62 | ZF39, 4 to 12 |
| 1 Walther PPK/S, suppressed | `ppk_sup` | `ppk` | 8 and 500 | 0.17 | 1.45 | 50 | 205 | 18 | iron |
| 2 M249 SAW | `m249` | `m249` | 100 and 500 | 0.077 | 3.2 | 44 | 330 | 86 | iron |
| 3 RPG-7V | `rpg7_launch` | `rpg7` | 1 and 9 | 0.6 | 2.8 | 190 | 115 | 128 | PGO-7, 3 |
| 4 Barrett M82A1 | `m82a1` | `m82a1` | 10 and 500 | 0.85 | 3.6 | 480 | 460 | 135 | Mark 4, 6 to 12 |
| 5 Desert Eagle .50 AE | `deagle` | `deagle` | 7 and 500 | 0.28 | 1.9 | 145 | 245 | 78 | iron |
| 6 M134 Minigun | `m134` | `m134` | 10,000 and 500 | 0.028 | 5.6 | 36 | 325 | 120 | - |
| 7 HK MP5SD3 | `mp5sd` | `mp5sd` | 30 and 320 | 0.075 | 1.75 | 32 | 225 | 26 | iron |
| 8 AK-47 / AKM | `ak47` | `ak47` | 30 and 300 | 0.1 | 2.1 | 52 | 300 | 70 | iron |
| 9 Dragunov SVD | `svd` | `svd` | 10 and 120 | 0.3 | 2.3 | 85 | 390 | 76 | PSO-1, 4 |

Places in the loadout: long guns 0, 4, 9; sidearms and the short gun 1, 5, 7; automatics 2, 6, 8; the launcher 3 is always carried. Sounds are asked for under the real name first (`kar98k`), then under the older name (`rifle`), so older packs go on working.
Loudness is how far a guard hears the shot in the open. In the defence and on the range the reserve never runs out.

**Telescopes.** At Medium and High the image stands in the eyepiece (a second, smaller picture of the world), at Low or with the setting on Full screen it fills the picture. The marks are drawn for the flight of the weapon's own round:
Kar98k three-post reticle with a line for every hundred metres, M82A1 cross with dots, SVD four chevrons with a lead scale and a curve for a man 1.7 m high, RPG-7V lines 2 to 5 (hundreds of metres), lead ticks and a curve for something 2.7 m high.
To measure with a curve: put the feet on the level line and read the number where the head touches the curve.

## The rocket (weapon 3)

| Stage | What happens |
| --- | --- |
| 0 s | Leaves the tube at 115 m/s. Flame, dust and smoke behind the tube; the warhead is no longer in the muzzle |
| 0.12 s | The motor lights. Speed rises smoothly towards 290 m/s (rate 3.8 a second), with a bright tail, a ribbon of white smoke and a slight weave that is only seen, not felt by the aim |
| Hit | Damage falls with distance from the burst. Sparks, metal fragments, dirt and smoke after the surface it struck |
| Reload, 2.8 s | A new warhead is brought from the left, set on the muzzle and pushed home with a click |

## MG42 and 81 mm mortar on the forts

| | MG42 | 81 mm mortar |
| --- | --- | --- |
| Comes | One for every 100 attackers put down, up to ten | At 200 put down, and stronger for every further 200, as the howitzer did |
| Fires | Bursts of 14 to 22 rounds, one every 0.050 s (1,200 a minute), a pause between bursts | One or more bombs, 1.45 s apart |
| Path | Tracers; the barrel glows after long bursts and cools | Tube at 55 to 75 degrees; the bomb climbs 42 to 75 m, points along its path and comes down nose first; flight about 4 to 5 s |

The bomb's place is a formula of time, not a simulation, so a save holds it and it falls where it was going to.

## The practice range

One MG42 and one mortar stand beside the firing line. **T** or the button on the left (MG42 + 81mm Mortar, in both languages) fires one burst and one salvo. They have their own targets down the range; the seven gongs ignore them.
The key marks a place in campaign and defence as before, and the button is not shown there.

# Files beside the page

None of this goes through the service. The page fetches these files itself, from its own address only, and only when it is served over HTTP.

## `assets/manifest.json`

Read once, after the title is up. Plain ASCII JSON.

    {
      "schema_version": "1.0",
      "kind": "greybreak.assets",
      "textures": {
        "fortress_ashlar": {
          "kind": "pbr", "width": 2048, "height": 2048,
          "maps": {
            "albedo": { "path": "textures/fortress_ashlar_albedo.webp", "format": "webp", "channels": "RGB", "colorspace": "srgb", "bytes": 2217206, "sha256": "..." },
            "normal": { "path": "textures/fortress_ashlar_normal.webp", "format": "webp", "channels": "XYZ tangent space, +Y up (OpenGL)", "colorspace": "linear", "bytes": 0, "sha256": "..." },
            "orm":    { "path": "textures/fortress_ashlar_orm.webp", "format": "webp", "channels": "R=AO G=Roughness B=Metallic", "colorspace": "linear", "bytes": 0, "sha256": "..." }
          },
          "tiles": [ { "name": "ashlar_wall", "rect": [0, 0, 1024, 1024], "metres": [2.4, 2.4] } ]
        },
        "foliage_atlas": { "kind": "atlas", "path": "textures/foliage_atlas.webp", "format": "webp", "width": 1024, "height": 1024, "cells": [ { "name": "pine_bough_a", "rect": [0, 0, 512, 512], "pivot": [6, 256] } ], "bytes": 0, "sha256": "..." },
        "sky_coast_ibl": { "kind": "sky", "path": "textures/sky_coast_ibl.webp", "format": "webp", "width": 2048, "height": 1024,
                           "projection": "equirectangular", "encoding": "srgb", "gain": 1.12, "bytes": 0, "sha256": "..." }
      },
      "models": {
        "kar98k": { "path": "models/kar98k.mesh.json", "format": "greybreak.mesh 1.0", "use": "viewmodel", "parts": ["rifle", "lens", "bolt", "mag", "clip", "sling"], "vertices": 0, "triangles": 0, "bytes": 0, "sha256": "..." }
      }
    }

| Field | Meaning |
| --- | --- |
| `schema_version` | `"1"` or `"1.x"`. Anything else: the folder is ignored. Lists of 1.0 and 1.1 are read as before. Hero models (below) need 1.2 or later, several to a map 1.3. **1.3 and 1.4 are read alike**: the skies of single maps, the ten materials and the two fields of hero models (R009.0a) work under both. The file in this folder is still that of R037 and says `"1.3"` |
| `path` | Relative to `assets/`. Must stay inside it, on the page's own address, and end in `.webp`, `.png`, `.jpg`, `.mesh.json` or `.glb`. Anything else is not fetched |
| `bytes`, `sha256` | Size and SHA-256 (lower-case hex) of the file. Where the browser offers the means (any HTTPS site, and a page on the visitor's own machine) each file is tested; one that differs is left out |
| `textures.<id>.kind` | `pbr`: three maps cut into `tiles`. `atlas`: one RGBA picture of foliage cards. `sky`: one panorama |
| `textures.sky_coast_ibl.encoding` | Must be `"srgb"`. With anything else (folders of R025 and earlier) the sky is not fetched and the game draws its own |
| `textures.sky_*.projection` | Optional. `"equirectangular"`, or since R008.6a `"full-sphere equirectangular"`; both mean the whole sphere, as described below. Anything else: that set of pictures is not used, and its places keep the game's own materials |
| `maps.albedo` | sRGB colour, no alpha |
| `maps.normal` | Tangent-space normal, red = +u, green = +v with v upward in the picture (the first row is the top), blue = out of the surface; value = n / 2 + 0.5 |
| `maps.orm` | Red: ambient occlusion (1 = open). Green: roughness. Blue: metal (1 = metal) |
| `tiles[].rect` | `[x, y, width, height]` in pixels, y downward. Each tile repeats seamlessly by itself and becomes one layer in the game. `metres`: the size the tile was painted for |
| `models.<id>.retired` | Optional, the version since which the game draws this itself. Such a pack is not fetched; its file stays for older versions of the page. In R008.2a: `guard` and `officer` |
| `models.<id>.use` | `viewmodel` (weapons and hands in the player's view and in the armoury), `figure` (people, with bones), `static` (pieces of the first mission in world coordinates), `dyn` (its moving pieces), `plant` (trees and bushes drawn many times), `emplace` (the forts' MG42 and mortar with its bomb; drawn with the game's own metal and paint on every map) |

The game knows these names and uses nothing else: sets `cliff_basalt` (one tile), `fortress_ashlar` (`ashlar_wall`, `concrete_wall`, `ashlar_paving`, `concrete_slab`), `coastal_ground` (`turf`, `earth`, `shingle`, `tidal_rock`),
`gun_walnut` (`plain`, `checkered`; two tiles of 1024 by 512), `gun_steel` (`parkerized`, `blued`; the same), `foliage_atlas`, `sky_coast_ibl`; packs `kar98k`, `ppk`, `m249`, `rpg7`, `m82a1`, `deagle`, `m134`, `mp5sd`, `ak47`, `svd`, `mg42`, `mortar81`, `hands`, `guard`, `officer`,
`coast_props`, `coast_bunker`, `coast_bastion`, `coast_radar`, `coast_foliage`. A file that is missing, broken or refused leaves the built-in material or shape in place; the rest is still used.
The weapon in the hands is fetched first, then the others of the loadout, then the rest. The world sets need all three of `cliff_basalt`, `fortress_ashlar` and `coastal_ground`; the weapon models need both gun sets.

**The sky panorama (new form in R008.3a).** The whole sphere, 2048 x 1024, longitude across and latitude down. For a direction d of length 1: u = fract(atan2(d.z, d.x) / 2 pi), v = 0.5 - asin(d.y) / pi, with v = 0 (straight up) in the first row and the horizon at v = 0.5. The lower half shows the sea and serves reflections.
The first and the last column are the same longitude, so the game reads column 0.5 + 2047 u of 2048. Colours are ordinary sRGB; radiance = `gain` x the linear value, with `gain` 1.12. The game takes the value from its own source, the manifest states it for other readers.
Of the pictures only this one is read as sRGB by the graphics card (`SRGB8_ALPHA8`). The sun's disc is not painted; the game adds it at (-0.93, 0.335, 0.36). Up to R008.2a the picture held the upper half only, as sqrt(radiance / 4); that form is refused.

**A sky for one map (R009.0a).** `textures["sky_" + <map>]`, for example `sky_tide`; the practice range is `sky_practice`, and takes `sky_coast` when that is missing. Same panorama as above, for one map only. It goes before the panorama of the map's set and works without a set.

| Field | Meaning |
| --- | --- |
| `kind`, `width`, `height` | `"sky"`, 2048, 1024. Smaller pictures twice as wide as high, with sides that are powers of two, are read too |
| `path`, `format` | A file under `assets/` that ends in `.webp` or `.png`; `format`, if given, says the same |
| `projection`, `encoding`, `colorspace` | Optional. `"equirectangular"` or `"full-sphere equirectangular"`; `"srgb"`; `"srgb"` |
| `gain` | Optional, 0.05 to 4: how strong the picture shines. Left out: the strength the game has for that map's set, which on night maps is 0.21 to 0.32 |
| `bytes`, `sha256` | As everywhere |

The picture is used as it is, not turned: its sun or moon has to stand where the map has it. The last column repeats the first. An entry with a wrong field is passed over. A file that fails is asked for once more at the next visit and then no more; until then, and after that, the sky of the set is shown, or else the game's own. On another map, at Low and at another quality the picture leaves the graphics card before anything else comes.

**Ten materials for people, weapons and things (R009.0a).** `textures.<name>` with `"kind": "pbr"` and the names `char_garrison`, `char_infected`, `char_armor`, `gun_parkerized`, `gun_polymer`, `prop_sandbag`, `prop_olive_steel`, `prop_bunker_int`, `prop_brick_wet`, `prop_debris`. What wears which is in `README.md`.

| Field | Meaning |
| --- | --- |
| `width`, `height` | The same number, a power of two up to 2048. All three pictures have this size |
| `maps.albedo`, `maps.normal`, `maps.orm` | As for the other sets, `.webp` or `.png`. The whole picture is one tile that repeats; `tiles` is ignored |

An entry that makes no sense, or a file that is missing or damaged, leaves out that one material; the others go on. Colours are taken relative to the picture's own mean, so a material brings pattern and relief and not a new brightness. Only what the map, its people and the weapons can show is fetched, after everything else and only while somebody plays or stands in the armoury. All of them lie in one texture array and appear together once the last one is in.

**What the page says about it.** The function `hdReport()` inside the page's script, for tests: `skyKey` (the sky now used, or `procedural`), `mapSky` (`key`, `status`, `handles`, `made`, `freed`, `requests`, `bytes`), and `extPbr` (`live`, `handles`, `made`, `freed`, `fallback`, `status`, `slots`, `W`, `bytes`, `requests`). `made` less `freed` is always `handles`.

**What the page says about gunplay (R009.1a).** The function `fxReport()` inside the page's script, for tests, returns plain numbers and changes nothing:

| Field | What it is |
| --- | --- |
| `shells.live`, `shells.air` | Spent cases there are now, and how many of them have not come to rest |
| `shells.cap`, `shells.made` | The most there can be at once (22, all made when the page starts and used again), and how many were thrown since |
| `bursts.active` | Strikes whose sparks, dust or drops are still to be seen, of the last 32 |
| `bursts.made` | Strikes counted since the page was loaded, by what was hit: `steel`, `armor`, `stone`, `concrete`, `wood`, `snow`, `water`, `earth`, `soft`, and `confirm` for a kill by a hit to the head |
| `extras.live`, `extras.cap`, `extras.refused` | Pieces of the added effects now alive, the most there can be at this quality (Low 0, Medium 128, High 384), and how many found no room |
| `heat` | How hot the barrel is, 0 for cold |
| `lens` | The kick of the telescope: sideways, up, and the width of its shadow |

None of these numbers is read by the rules of the game, and none is saved.

**What Medium and Low do.** Medium asks the browser for every tile at half size. Low fetches the manifest and nothing else.

## Paths that carry their digest: `h/<sha256>/<file>` (R008.7a)

Optional, in both manifests. Every older path works as before, and the files of this version keep theirs.

    "albedo": { "path": "h/<sha256>/snow_fortress_albedo.webp", "format": "webp", "bytes": 2217206, "sha256": "<the same sha256>" }

| Rule | |
| --- | --- |
| Where the file lies | `assets/h/<sha256>/<file>`, or `audio-pack/h/<sha256>/<file>`. Same site only |
| `<sha256>` | The SHA-256 of the file: 64 digits, `0` to `9` and `a` to `f`, small letters |
| `<file>` | One plain name with its ending. No further folder, no `..`, no `%`, no question mark |
| What is checked | That the path is written in just this way, the length where one is given, and that the bytes received have the digest in the path. A file that fails is not used, and the game's own material, shape or sound stays |

The gain: such a file can never change under its name, so browsers may keep it for a year without asking (`_headers`, see `README.md`). A changed file gets a new path, and only the manifest is asked for again.

## Hero models: `.glb` (manifest 1.2, several to a map since 1.3)

An entry under `models` with `"format": "glb 2.0"` names a binary glTF 2.0 file that takes the place of one shape of the game. No such file comes with this version.

    "hero_dish": { "format": "glb 2.0", "path": "models/hero_dish.glb", "use": "dyn", "map": "coast", "slot": "dish",
                   "transform": [[0, 0, 0], 0, 1], "bytes": 123456, "sha256": "..." }

| Field | Meaning |
| --- | --- |
| `use`, `slot` | `static`: a piece of masonry of the first mission, one of `crates drums sandbags bunker parapet`. `dyn`: a piece that is moved or drawn by itself, one of `mastLow mastUp coupler gen breaker dishBase dish pole skiff gull wing gong frame mine nade h_leaf h_barr`, or the name of one of the map's own such pieces. `figure`: a kind of guard, one of `sentry officer tech crew civ`. `decor`, new in 1.3: something added to the picture that takes no piece's place: on `hold` `roofGun`, `roofHulk` or `roofBrute`; since R008.9a also `snowTower` on `snow`, `damGate` on `dam`, `fogCrane` on `fog` and `railLoco` on `rail` |
| `map` | The one map it is for, by its short name (`coast`, `fog`, `hold` ...). `static` works on `coast` only, `decor` on `hold`, `snow`, `dam`, `fog` and `rail`, each with its own slots |
| `transform` | `[[x, y, z], turn, scale]`: metres, radians about the upward axis, one factor above 0. For `static` the place on the map, for `dyn` on top of the piece's own movement, for `figure` within the resting pose, for `decor` the place on the map |
| `bytes`, `sha256` | Needed here. Where the browser cannot work out a digest, no hero is used |
| `retired` | Optional; such an entry is passed over |
| `shadow` | Optional since R009.0a, `true` or `false`. `false`: the model throws no shadow, near or far. It is still lit and still stands in the shadow of others. Left out: `true` |
| `maxDist` | Optional since R009.0a, metres, 0 to 10,000. Farther than this from the eye the model is not drawn. 0 or left out: no limit |
| | An entry in which one of these two has another type or lies outside its range is passed over by itself |

**The file.** One node, one mesh, one group of triangles; metres, +y up, -z forward, counter-clockwise seen from outside. The node carries no move, turn or size of its own.

| Part | Allowed |
| --- | --- |
| File | At most 8,388,608 bytes; one JSON and one binary chunk; no address in it, neither outside nor `data:` |
| `POSITION` | Three floats; 3 to 65,536 corners |
| `NORMAL` | Three floats, optional. Left out, they are worked out from the faces, larger faces counting for more |
| `TEXCOORD_0` | Two floats; needed with a picture |
| `_GB_BONE` | For `figure` only, and needed there: one unsigned byte for each corner, the number of its bone in the game's skeleton (0 to 23; 0 to 14 are those of `.mesh.json`) |
| Indices | 16 or 32 bit, at most 180,000 |
| Material | Opaque, one-sided. Used: `baseColorFactor`, `roughnessFactor`, and `baseColorTexture` as PNG or WebP (`EXT_texture_webp`) inside the file, at most 2048 x 2048 |
| Not allowed | Skins, animations, morph targets, sparse or normalized numbers, any other required extension (Draco, meshopt, quantization, KTX2), numbers that are not finite |

Heroes are fetched after everything else, one at a time, only for the map now shown, on Medium and High. The file must lie directly in `assets/models/`, with only letters, digits, `_` and `-` in its name. It is checked to the last number before anything is given to the graphics card; one that fails is left out, and the game's own shape stays. All heroes of a map share 48 MiB of graphics memory. Since R008.9a they stay on it through a pause: going on fetches nothing. They leave it with the map, on the map page and in the menus, at Low and at any change of quality; when play goes on after that they are fetched again, as a rule out of the browser's own store.

### Several heroes: `schema_version` 1.3 (R008.8a)

Each placement is an entry of its own under a name of its own. Older manifests (1.0, 1.1 and 1.2) mean what they meant; `decor` is read from 1.3 on.

    "hold_howitzer": { "format": "glb 2.0", "path": "models/hold_howitzer.glb", "use": "decor", "map": "hold", "slot": "roofGun",
                       "transform": [[0, 22.06, 46], 0, 1], "bytes": 2345678, "sha256": "..." },
    "coast_trawler": { "format": "glb 2.0", "path": "models/coast_trawler.glb", "use": "dyn", "map": "coast", "slot": "skiff",
                       "transform": [[0, 0, 0], 0, 1], "bytes": 3456789, "sha256": "..." }

| Rule | |
| --- | --- |
| All eight fields | `format`, `path`, `bytes`, `sha256`, `map`, `use`, `slot`, `transform`. In a list of 1.3 `path` is `models/<name>.glb` and nothing else, not a path under `h/`, and the digest is in small letters. An entry with a wrong one is passed over by itself; the others go on |
| Two entries for the same `map`, `use` and `slot` | The first good one is used |
| `retired: true` | Passed over before anything is asked of the server |
| `decor` on `hold` | At most the three slots, one draw each in every pass. The roof lies at y = 22.06, about x -11 to 11 and z 43.5 to 56.5; the round tower stands about (0, 52), the howitzers at (7, 50) and (-7, 50), two machine guns at (9.2, 44.4) and (-9.2, 44.4). The place is not checked: an entry decides it alone. Nothing there is solid: rounds and attackers go through it |
| `decor` on `snow`, `dam`, `fog`, `rail` (R008.9a) | One slot each; the table below gives a place that was found free. A name on another map than its own is passed over |
| Shadows of `decor` | Near you as sharp as any other. The shadow in the distance is left out while the model is more than 65 m from the eye, and comes back when you come nearer |
| `dyn` `skiff` on `coast` | The boat at the jetty. It rocks as the game's own does; where you leave from stays where it was |
| `dyn` `dish` on `coast` | The dish of the radar, turning as before |
| `figure` `officer` on `coast` | The officer. Every corner needs its bone; without them the game's own officer stays |
| The practice ground | It is built on the first mission; there the `coast` entries of a list of 1.3 are passed over |
| A file that is missing, damaged, too large or not the one promised | Asked for once, then left out for as long as this manifest is in use. A line that breaks off or a busy server is not held against it: it is asked for again the next time play goes on or the map is entered. The other placements load as if nothing had happened |

### Out of sight, without a shadow, or only near by (R009.0a)

A model that lies wholly outside the picture is not drawn. The test uses a ball round the model, a little larger than it is, so nothing is missing at the edge. In the shadow near you a model is left out only when neither it nor its shadow can fall into the picture: one behind you may still throw its shadow in front of you. The shadow of the whole map is drawn seldom and kept while you turn, so there only `shadow` and distance count.

With `maxDist`, `static`, `dyn` and `figure` have the game's own shape back beyond that distance; `decor` is simply gone. The distance runs from the eye to the middle of the model. Coming nearer again, the model is back 3 m inside it (a tenth of `maxDist`, if that is less), so that it does not flicker at the line.

`hdReport().hero` also gives, for the last whole picture: `drawn` and `culled` (models on the graphics card that were drawn and that were not), `far` (how many of those because of `maxDist`), `shadow` (`drawn`, `culled`, `off`, in the shadow near you) and `wide` (in that of the whole map).

Only the look changes. What is solid, what can be hit and what can be used stay those of the game.

| Map | `slot` | Suggested `transform` | Room there, metres | Where |
| --- | --- | --- | --- | --- |
| `snow` | `snowTower` | `[[-4.6, 7, 67], -0.1, 1]` | foot 4 x 4, 12 high | On the west side of the road, over the way the crawlers come up from the south |
| `dam` | `damGate` | `[[5.5, 18, -35], 0, 1]` | foot 7 wide, 1.4 deep, 7 high | At the foot of the wall between two of its ribs, next to the chute |
| `fog` | `fogCrane` | `[[34, 2.4, -37.6], 0, 1]` | foot 3.4 x 3.4, 14 high; above 6 m the jib may reach 10 m out over the basin | North quay, east of the pier |
| `rail` | `railLoco` | `[[-3.7, 20.21, 8], 1.5708, 1]` | 2.9 wide, 11 long, 4.6 high | The free end of the siding, wheels on the rails |

In these four suggestions the front of the model, or its jib, points along its own +z. A model made with the front towards -z needs half a turn more (3.1416 added to the second number). They are suggestions: `transform` alone decides, and nothing checks it.

## The `.mesh.json` format (`greybreak.mesh`, version 1.0)

One JSON object in plain ASCII. Lengths in metres, +x right, +y up, -z forward. Triangles are counter-clockwise seen from outside. A pack holds one or more parts; a part is one rigid piece, or one figure with bones.

    {
      "schema_version": "1.0", "format": "greybreak.mesh", "name": "kar98k", "use": "viewmodel",
      "units": "metres", "axes": "+x right, +y up, -z forward", "winding": "counter-clockwise faces out",
      "vertices": 11670, "triangles": 15722,
      "bbox": [[-0.03, -0.11, -0.70], [0.05, 0.10, 0.33]], "sphere": [0.014, -0.007, -0.185, 0.528],
      "materials": [
        { "name": "walnut_gun_walnut_plain", "engine": "WALNUT", "texture": "gun_walnut", "tile": "plain" },
        { "name": "steel", "engine": "STEEL" }
      ],
      "parts": [ {
        "name": "rifle", "vertices": 9500, "triangles": 12938, "bbox": [[...], [...]], "sphere": [x, y, z, r],
        "pos": { "bits": 16, "scale": [sx, sy, sz], "bias": [bx, by, bz], "data": [ ... ] },
        "nrm": { "bits": 8, "scale": 0.007874, "data": [ ... ] },
        "uv":  { "bits": 16, "scale": [su, sv], "bias": [bu, bv], "data": [ ... ] },
        "col": { "bits": 8, "palette": [ r, g, b, glow, ... ], "data": [ ... ] },
        "tan": { "bits": 8, "scale": 0.007874, "data": [ ... ] },
        "bone": { "data": [ ... ] }, "wgt": { "bits": 8, "data": [ ... ] },
        "idx": { "delta": 1, "data": [ ... ] },
        "submeshes": [ { "mat": 0, "first": 0, "count": 4131 } ]
      } ]
    }

| Field | Per vertex | Meaning |
| --- | --- | --- |
| `pos` | 3 whole numbers, 0 to 65535 | Position = number * `scale` + `bias`, axis by axis. Every part has its own grid, so small parts keep their precision |
| `nrm` | 3, -127 to 127 | Normal = number / 127 |
| `uv` | 2, 0 to 65535 | Texture coordinate = number * `scale` + `bias`. For a material with a `tile`: in tile units, u along the grain or the brushing |
| `col` | 1 (with `palette`) or 4 | Colour times two as bytes (255 = 2.0), then glow. With `palette`, `data` names one four-number entry of it for each vertex. For a material with a `tile` the colour is a tint of the tile |
| `tan` | 4, optional | Tangent (the way u runs) = first three / 127; the fourth is +1 or -1 for the side v runs to. All four 0 where the game's own material is used |
| `bone`, `wgt` | 2 and 1, optional | Two bones (0 to 14, the game's skeleton) and the share of the first out of 255 |
| `idx` | | Corner numbers, three to a triangle. With `"delta": 1` each number is added to the one before it. A plain list of numbers is accepted too |
| `submeshes` | | Runs of `idx` (`first`, `count`) that share one entry of `materials` |
| `materials[].engine` | | One of the game's materials: `STONE ROCK GRASS DIRT SAND CONC METAL WOOD TILE PLASTER CLOTH BARK WALNUT STEEL SHINGLE GLOVE KELP BRICK CORR PAINT` |
| `materials[].texture`, `tile` | | Optional: a tile of an outside set. Used for the weapons (`gun_walnut`, `gun_steel`) |
| `bbox`, `sphere` | | Smallest box, and a sphere round everything, for culling |
| `lod` | | 1 on the plainer form of a figure, used from afar |

Part names are the names the game knows its own shapes by, and a part replaces the shape of that name: `rifle lens bolt mag clip sling`, `pistol slide pmag`, `auto autoBolt autoMag autoLid autoBelt`, `tube rocket tubeLens`, `heavy heavyBolt heavyMag heavyBarrel`, `hpist hpistSlide hpistMag`, `rgun rgunB rgunMag`, `smg smgBolt smgMag`, `ar arBolt arMag`, `dmr dmrBolt dmrMag dmrLens`, `h_mgBase h_mgTop h_mgCover`, `h_moBase h_moTube h_moLegs h_moBomb h_moBox`, `handR handR0 handR1 handR2 handL handL0 handL1 handL2`,
`sentry sentry_lo`, `officer officer_lo`, `crates drums sandbags`, `bunker`, `parapet`, `mastLow mastUp guy dishBase dish`, `pineL pineS bush0 bush0S bush1 bush1S`.
A static piece that lies all over the map is cut by place into several parts, so that each keeps a fine grid: `crates`, `crates_1`, `crates_2` and so on. The game joins them by the name before the number.
A pack is used whole or not at all: any number out of range, a count that does not agree, an unknown material or a bone outside the skeleton rejects it, and the built-in shapes stay.

## `audio-pack/manifest.json` (sound packs)

Optional, beside the page, fetched only over HTTP. The full rules for files and the table of keys are in `README.md`, section "Sound packs". `preserve_dynamics` and `ir/` came with R008.0a, the real names of the weapons with R008.1a:

    {
      "schema_version": "1",
      "base_url": "files",
      "preserve_dynamics": false,
      "events": {
        "kar98k":    { "files": ["kar98k-1.m4a", "kar98k-2.m4a"], "preserve_dynamics": true },
        "mg42":      { "files": ["mg42-1.m4a", "mg42-2.m4a", "mg42-3.m4a"] },
        "mortar_incoming": { "files": ["whistle.m4a"], "gain_db": 2 },
        "ir/coast":  { "files": ["spaces/headland.m4a"] },
        "ir/bunker": { "files": ["spaces/concrete-room.m4a"], "gain_db": -3 }
      }
    }

| Field | Where | Meaning |
| --- | --- | --- |
| `preserve_dynamics` | top level | Optional `true` or `false`: the default for every event. Left out: `false`, and the pack is treated exactly as in R007.0c |
| `preserve_dynamics` | an event | Optional `true` or `false`: overrides the top level for this event. Steady sounds and echoes ignore it |
| `ir/<key>` | `events` | The echo of a place or of a kind of room, as a stereo impulse response: one `.m4a` or `.mp3`, at most 12 seconds |
| `gain_db` | an event | As before, -24 to 24. For an echo it is added after its energy has been matched to the built-in echo |

**The `ir/*` contract.** 28 keys are known: the 21 places outdoors (`ir/coast` `ir/fog` `ir/rail` `ir/tide` `ir/snow` `ir/storm` `ir/dam` `ir/kiln` `ir/reed` `ir/cable` `ir/hold` `ir/pit` `ir/frost` `ir/mere` `ir/slip`
`ir/mill` `ir/span` `ir/silo` `ir/tiers` `ir/palm` `ir/range`) and seven kinds of room (`ir/bunker` `ir/vault` `ir/brick` `ir/timber` `ir/hull` `ir/glass` `ir/room`). Any other `ir/` key does nothing.
The same path and origin rules hold as for every file of a pack (inside `audio-pack/`, same site, no `..`, only `.m4a` and `.mp3`).

- Two channels stay two channels. A file with one channel serves both ears.
- The file is used from its first sample to its last: no high-pass at 24 Hz, no trimming, no loop join, no fade, and it is not read for "a room in it" (so it never lowers the echo of other sounds).
- Its energy (both channels) is scaled to that of the built-in echo it replaces, then `gain_db` is added, then the whole is turned down if any sample would stand higher than the highest sample of the built-in echo times `gain_db`.
- It is installed as `ir/<key>` in the game's bank. If that echo is sounding when the file arrives, a second convolver is made beside the first, both cross over 90 ms at equal power, and the old one is removed.
- A missing, broken, silent or too long file leaves the built-in echo in place.

**The `preserve_dynamics` contract.** Without the flag a recording is matched to the built-in sound by its loudest tenth of a second and its peak is held at 0.60 of full scale, as in R007.0c.
With the flag, on a single sound: it is matched by the energy of the whole take, it keeps one gain for the whole file (so the height of its peaks over its body is the recording's own), and its peak may stand at 0.87, the peak of the
game's own loudest recordings. A file that would need more stays at 0.87. Only when `gain_db` asks for more than that ceiling allows is the excess taken off the peaks alone, by a limiter that looks 3 ms ahead, at most 6 dB,
worked out once when the file is fitted. The end of the game's chain still holds the mix under -1 dBTP; the measured figures are in `TEST-REPORT.md`.

When a game begins the pack is asked ahead of time (only for what it has) for `ir/<place>` and `ir/<its rooms>` together with the sounds that are needed at once.

**Real names before older ones.** For every sound in this table the game looks for the name on the left first, then for the older one; with neither it plays its own. A pack made for R008.0a or earlier works as it is. The full list of keys is in `README.md`.

| Name | Falls back to | Sound |
| --- | --- | --- |
| `kar98k` `ppk_sup` `m249` `m82a1` `deagle` | `rifle` `pistol` `auto` `heavy` `hpistol` | One shot |
| `m134` `mp5sd` `ak47` `svd` | `rgun` `smg` `ar` `dmr` | One shot |
| `rpg7_launch` | `launch` | The rocket leaves the tube |
| `rpg7_burn` | `burn` | Its motor, a steady sound that follows the rocket; its pitch follows the speed |
| `rpg7_blast` | `blast` | The rocket's burst (grenades and mines keep `blast/nade`, `blast/mine`) |
| `mg42` | `mg` | One round; they are fired 0.050 s apart, so keep the front short |
| `mortar_fire` | `howitzer` | Tube |
| `mortar_incoming` | `incoming` | The last 1.6 seconds of the fall; its pitch follows the bomb |
| `mortar_hit` | `shellhit` | Burst on the ground |

**Speed and pitch.** The motor and the falling bomb are played faster while they come nearer and slower while they go away: 340 / (340 + speed away from the listener), softened and kept within limits so that it stays subtle, and moved smoothly.
A recording for either should be made at rest, without a pitch change of its own.

**Attackers in a pack (R008.2a).** New optional events: `zdown/runner`, `zdown/skitter`, `zdown/hulk`, `zdown/hurler`, `zbreath`, `zrage`, `zlunge`, `zhurt`. The exact list, with distances, pauses and what is played without them, is in `README.md`, section "New in R008.2a: more of the attackers".
They are registered while the game is still in its menu, play from the moment a defence begins, and fall back one by one. `schema_version` stays `"1"`; a pack for R008.1a needs no change.

**Cinema sounds in a pack (R008.6a).** Sixteen more optional events: `fx/bullet_whiz`, `fx/casing_stone`, `fx/casing_wood`, `fx/casing_metal`, `fx/casing_snow`, `fx/killcam_in`, `fx/killcam_hit`, `fx/killcam_out`, `fx/scope_breath_in`, `fx/scope_breath_out`, `fx/lowhp_heart`, `fx/tinnitus`, `mus/victory`, `mus/defeat`, `mus/wave_clear`, `mus/boss_hulk`. When each is heard, and what is played without it, is in `README.md`. `schema_version` stays as it is, and older packs need no change.

**Biome music and signals in a pack (R008.7a).** Sixteen more optional events: `mus/snow_stealth`, `mus/snow_combat`, `mus/dam_stealth`, `mus/dam_combat`, `mus/harbour_stealth`, `mus/harbour_combat`, `mus/railyard_stealth`, `mus/railyard_combat`, `mus/title_alt`, `mus/armoury_alt`, `ui/obj_found`, `ui/obj_complete`, `ui/checkpoint`, `fx/binoc_zoom`, `fx/ammo_resupply`, `fx/mine_arm`. Which maps each piece of music belongs to, when each signal is heard, and what is played without it, is in `README.md`. `schema_version` stays as it is, and older packs need no change.

**Hands, places and attackers in a pack (R008.8a).** Twenty-four more optional events: `fx/reload_kar98k`, `fx/reload_m82a1`, `fx/reload_m249`, `fx/reload_rpg7`, `fx/reload_svd`, `fx/reload_ak47`, `fx/reload_mp5`, `fx/reload_deagle`; `fx/fuel_barrel_blast`, `fx/tower_collapse`, `fx/radar_short_crash`, `fx/masonry_crumble`, `fx/barbed_wire_rattle`, `fx/bunker_door`, `fx/coastal_foghorn`, `fx/boat_oar_splash`; `fx/hulk_ground_slam`, `fx/brute_charge`, `fx/runner_sprint`, `fx/hurler_lob`, `fx/garrison_alert_horn`; `amb/briefing_loop`, `mus/credits_finale`, `fx/victory_flare`. When each is heard, how loud, and what is played without it, is in `README.md`. `schema_version` of the pack stays as it is, and older packs need no change.

**Hits, kit, airs and the words after a game in a pack (R008.9a).** Twenty-three more optional events: `fx/imp_steel`, `fx/imp_concrete`, `fx/imp_wood`, `fx/imp_snow`, `fx/imp_water`, `fx/imp_armor`, `fx/imp_glass`; `fx/gear_crouch`, `fx/gear_sling`, `fx/gear_turret`, `fx/gear_safety`, `fx/gear_bipod`, `fx/gear_pin`, `fx/gear_medkit`, `fx/gear_lantern`; `amb/bunker_int`, `amb/snow_gust`, `amb/harbour_pier`, `amb/railyard_wind`; `ui/medal_award`, `ui/rank_promote`, `fx/hulk_defeat`, `fx/radio_clear`. When each is heard, how loud, and what is played without it, is in `README.md`. `schema_version` of the pack stays as it is, and older packs need no change.

**The listening page.** Served over HTTP(S), `audio-audition.html` asks for `audio-pack/manifest.json` beside it as soon as it opens and shows what it read: the number of events, the number of `ir/` echoes, and whether dynamics are kept.
The folder button still works and takes the place of what was found. Opened from disk it asks for nothing and says how to serve the folder.

# The file of saves (R008.7a)

This does not go through the service either. **Saves > Export saves** writes it on the player's own machine, **Import from a file** reads it back. Nothing is uploaded.

    { "format": "greybreak", "schema": 1,
      "slots": [ { "mode": "...", "kind": "...", "at": 1790000000000, "s": { } } ] }

| Field | Rule |
| --- | --- |
| `format`, `schema` | Exactly `"greybreak"` and `1` |
| `slots` | At most one entry for each pair of `mode` and `kind` that the game itself knows, and at least one. Each holds the four fields shown and no other |
| `mode`, `kind` | The place or mission, and which of its saves it is |
| `at` | When it was saved, in milliseconds since 1970, UTC. The same number as in the save itself |
| `s` | The save, version 6 |

The file holds no play statistics, no consent, no browser ID and no key settings. It is JSON of at most 16 MiB, nested at most 32 deep, with no name twice in one object. A file with an unknown field, a number that is not finite, a list or nesting beyond its limits, an unknown timer, a pair given twice, or `__proto__`, `constructor` or `prototype` as a name is refused. What is taken is built anew from the fields the game knows; nothing in the file is ever run, and no save is opened by itself.
