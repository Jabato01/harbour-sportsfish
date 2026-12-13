# Data sources

**English** · [Español](FUENTES.md)

Verified on 2026-12-13 with real requests.

Neither LaLiga nor the RFEF publishes an open API:

- LaLiga's website uses an internal API (`apim.laliga.com`) that is undocumented and protected by a key.
- The RFEF website blocks automated access.

So the app relies on third-party services. Each user registers with them and pastes their own key
in the first-run assistant. The app has no accounts.

| Source | What it provides | Access | Terms |
|---|---|---|---|
| **football-data.org** (v4) | Full standings and matches for LaLiga, Premier, Bundesliga, Serie A, Ligue 1, Eredivisie, Liga Portugal and Champions League; squad, coach, stadium | Free personal key; 10 requests/min | Personal, non-commercial use |
| **API-Football** (v3, api-sports.io) | Matches of every competition (Hypermotion, 1st/2nd/3rd RFEF, Europa League…), full squads and coaches; standings only with a paid plan | Free personal key; 100 requests/day | See their terms of use |
| **TheSportsDB** (v1, public key `123`) | Fallback when the user has no keys | No registration; Cloudflare blocks bursts | Community database |
| **Wikidata** | Stadium, board, economic figures with their year, members | Open, no key; needs a generic User-Agent | CC0 |

## Provider priority (`qml/js/api.js`)

- **Standings:** football-data.org, then API-Football (paid plan only), then TheSportsDB.
- **Matches:** football-data.org, then API-Football (any plan), then TheSportsDB.
- **Squad and coach:** from the team's own provider. If that is incomplete, API-Football fills it in
  (the team is matched by name).
- **Competitions without standings** (for example the RFEF on a free plan) open directly on
  "Partidos".

## API-Football free plan (tested)

- 100 requests/day. `/status` does not count towards that quota. The app spaces requests 6.5 s apart.
- **No current season when filtering by league or season** (`standings`, `fixtures?league=`). The
  API answers "Free plans do not have access to this season, try from 2022 to 2024".
- `fixtures?date=YYYY-MM-DD` **works, but only for yesterday, today and tomorrow**. One request
  returns every match in the world that day (~800 KB, ~850 matches), so it is shared between
  competitions and cached.
- `teams`, `players/squads` and `coachs` work. Real Betis returns 34 players and its coach.
- The `last` parameter is not allowed.
- Errors come with HTTP 200 and a non-empty `errors` member. `NetClient` detects them and never
  caches them.

League ids: LaLiga 140, Hypermotion 141, 1st RFEF 435/436, 2nd RFEF 875–879, 3rd RFEF 439–456,
Premier 39, Bundesliga 78, Serie A 135, Ligue 1 61, Eredivisie 88, Liga Portugal 94, Belgium 144,
Scotland 179, Turkey 203, Greece 197, Austria 218, Switzerland 207, Denmark 119, UCL 2, UEL 3.

## TheSportsDB free key limits

- Standings are limited to 5 teams.
- Squads are limited to 10 players.
- `eventspast/nextleague` return a single match, so the app uses `eventsround` instead.
- The RFEF leagues there (4673/4750) stopped at season 2020-21.

## Open issues

- **RFEF, Hypermotion and Europa League standings:** there is no free source without a paid plan.
- **Official economic data:** Wikidata has little. Possible sources are LaLiga's squad cost limits
  and the clubs' annual accounts and reports, which are mostly PDFs.
