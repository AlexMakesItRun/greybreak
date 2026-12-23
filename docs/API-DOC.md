# Greybreak R006.0 API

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
| `version` | Such as `R006.0` | All |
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

The service has known 21 map codes since R006.0a and is unchanged. With R006.0 all 21 are in the game and none is reserved any more. `telemetry.maps` always lists all 21, with zero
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
    { "schema": 1, "receipt": "<32 random hex digits>", "version": "R006.0", "lang": "en",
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
