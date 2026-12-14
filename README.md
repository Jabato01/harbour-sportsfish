# SportsFish

**English** · [Español](README.es.md)

Unofficial football results app for [Sailfish OS](https://sailfishos.org): Spanish football (LaLiga,
LaLiga Hypermotion, Primera and Segunda Federación), the top divisions of European leagues,
the UEFA Champions League and the UEFA Europa League. **No telemetry, no metrics, no accounts**,
and it always shows where every piece of data comes from.

> [!IMPORTANT]
> **Personal, unofficial and non-profit project.**
> SportsFish has **no official licence or authorisation from any company or organisation**, and no
> link with any of them. That includes LaLiga, the Real Federación Española de Fútbol (RFEF), UEFA,
> any club, and the data providers it connects to (football-data.org, API-SPORTS / API-Football,
> TheSportsDB, Wikimedia / Wikidata). None of them made, reviewed or endorsed this app.
>
> - **Non-profit:** free, no ads, no purchases, no data collection of any kind.
> - **No telemetry and no metrics.** There are no accounts either: each user registers with the
>   data providers and enters their own free keys.
> - League, competition and club names and crests belong to their owners. They are shown only to
>   identify the data.
> - The repository and the app **may be withdrawn at any time**, in particular upon any claim by a
>   rights holder.
>
> The app was *vibecoded*: written with [Claude Code](https://claude.com/claude-code), Anthropic's
> AI coding assistant, from the author's instructions and tests on a real phone.
>
> It is provided **without warranty of any kind**. Please read the [legal notice](LEGAL.md).

## Features

- **Competitions:**
  - Spain: LaLiga, LaLiga Hypermotion, Primera Federación (2 groups) and Segunda Federación (5 groups).
  - European top divisions: Premier League, Bundesliga, Serie A, Ligue 1, Eredivisie, Liga Portugal,
    Belgium, Scotland, Turkey, Greece, Austria, Switzerland and Denmark.
  - UEFA Champions League and UEFA Europa League.
- **Standings and matches**, with live status where the provider has it.
- **Team page:**
  - Club details, coaching staff and full squad by position.
  - Stadium (capacity, opening date, OpenStreetMap link).
  - Board and economic figures (revenue, profit, assets, members…), each with the year it refers to.
- **Favourite** competitions and teams, stored only on the phone.
- **Offline:** the last data stays available, marked as not up to date.
- **Source on every block of data:** provider, time of the query, licence or terms, and a link to
  the origin.
- **First-run assistant** explaining how to get the free keys and what each free plan gives.
- **English and Spanish interface:** Spanish when the phone is in Spanish, Catalan, Galician or
  Basque, English otherwise. You can also choose it in *Settings → Language* and apply it without
  restarting the app.

What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## Installation

1. From [Releases](https://github.com/Jabato01/harbour-sportsfish/releases), download the `.rpm`
   for your phone:

   | Architecture | Phones (examples) |
   |---|---|
   | `aarch64` | Xperia 10 II / III / IV / V and other 64-bit Sailfish OS devices |
   | `armv7hl` | Xperia X, XA2, Xperia 10 (1st gen.), Jolla C and other 32-bit devices |
   | `i486` | Emulator and x86 tablets |

   If you don't know yours, run `uname -m` in a terminal on the phone.
2. Install it:
   - **On the phone:** enable *Settings → Untrusted software*, then open the `.rpm` from
     *Transfers* or a file manager.
   - **From a terminal** (developer mode): `devel-su pkcon install-local harbour-sportsfish-*.rpm`
3. On the first launch, Sailfish OS asks for permission to use the **Internet** and the
   **encrypted key store** (Secrets).

## Data keys (free plans)

Leagues and federations don't publish open APIs, so the app uses third-party services. Each user
registers with them and pastes their own key in the first-run assistant. You can change the keys
in *Settings*, or wipe them all and run the assistant again.

| Service | Free plan gives | Free plan limits |
|---|---|---|
| [football-data.org](https://www.football-data.org/client/register) (recommended) | Complete standings and matches for LaLiga, Premier, Bundesliga, Serie A, Ligue 1, Eredivisie, Liga Portugal and Champions League | 10 requests/minute |
| [API-Football](https://dashboard.api-football.com/register) | Matches of every competition (Hypermotion, Federación, Europa League…), full squads and coaches | 100 requests/day; **matches only for yesterday, today and tomorrow; no current-season standings** |
| TheSportsDB (no registration) | Fallback when there are no keys | Standings limited to 5 teams, squads to 10 players |
| Wikidata (no registration) | Stadium, board and economic data | Data is community-maintained and often incomplete |

> [!NOTE]
> These are **free tiers**: the app shows only what each free plan allows. If you get a paid
> API-Football plan, the app detects it and also shows its standings. You accept each provider's
> terms yourself, as the holder of the key.

The details, including tested limits and league ids, are in [docs/SOURCES.md](docs/SOURCES.md).

## Security and privacy

- **No telemetry, no analytics, no accounts, no advertising identifiers.** Favourites and settings
  stay on the phone.
- **Keys are encrypted in Sailfish Secrets** (Sailjail permission `Secrets`), in a collection only
  this app can open, unlocked with the device lock. The app cannot show a stored key back. If the
  encrypted store is unavailable, keys are kept in memory for the session only, never in a plain
  file.
- **Each key travels only to its own service.** Keys never pass through the QML/JavaScript layer:
  the C++ network layer attaches each one only to its provider's host and header.
- **Only https, and only these hosts:** `api.football-data.org`, `v3.football.api-sports.io`,
  `www.thesportsdb.com`, `www.wikidata.org` and `query.wikidata.org`. Redirects are not followed, so
  a key can never be forwarded to another host.
- **Provider data is treated as untrusted:**
  - `<` and `>` are neutralised, so nothing is rendered as rich text.
  - Ids are validated before they go into a request.
  - Crests load only over https from the providers' image hosts.
  - Links open in the browser only if they are plain `http(s)`.
- Responses are size-capped and cached in the app's private folder with owner-only permissions.
- Sailjail permissions: `Internet` and `Secrets` only.

Each service receives only what it needs to answer: the competition, team or date being viewed,
plus the user's key for that service. The only extra header is a generic `User-Agent`, which
Wikidata requires.

## Building

You need the [Sailfish SDK](https://docs.sailfishos.org/Tools/Sailfish_SDK/).

```bash
sfdk config target=SailfishOS-5.1.0.11-aarch64
sfdk build
```

Build each architecture in its own copy of the source tree; reusing one tree for several targets
can mix binaries.

```
src/                    C++: startup, KeyStore (Sailfish Secrets), NetClient (https, allowed hosts, cache, rate limits)
qml/js/api.js           entry point for the UI: chooses the provider, returns (error, data, source)
qml/js/providers/       football-data.org, API-Football, TheSportsDB, Wikidata → one data model
qml/js/safe.js          validation of links, images and ids coming from the providers
qml/js/competitions.js  competition catalogue and provider ids
qml/pages/              Silica UI
translations/           English interface (source texts are Spanish); lupdate refreshes it on every build
tools/                  developer script to check what an API-Football key gives
```

## Licence

[MIT](LICENSE). You may use, copy, modify and redistribute SportsFish, including in modified form,
**as long as you keep the copyright notice and mention its origin** (this repository). The data
shown in the app belongs to its providers and is subject to their own terms.

## Contact

Use the [issues](https://github.com/Jabato01/harbour-sportsfish/issues) for problems, suggestions or
any claim.
