.pragma library
.import "../safe.js" as Safe

/*
 * API-Football v3  -  https://www.api-football.com
 * Each user registers with the provider and enters their own key; the app
 * has no account. The stored key is attached by NetClient (C++) and never
 * passes through here; only a key just typed by the user is (for checking). Behaviour of the FREE plan (verified 2026-12-13):
 *   - 100 requests/day, ~10/minute.
 *   - No access to the current season when filtering by league/season
 *     (standings, fixtures?league=...): "try from 2022 to 2024".
 *   - fixtures?date=YYYY-MM-DD (all leagues of a day, ~800 KB) DOES work,
 *     but only for yesterday, today and tomorrow ("try from ... to ...").
 *     That gives current results for every competition, RFEF included.
 *   - teams, players/squads and coachs work (not season-bound).
 * With a paid plan the league/season endpoints are used directly.
 */

var BASE = "https://v3.football.api-sports.io/"
var net = null

function init(n) { net = n }

function source(meta, note) {
    return {
        name: "API-Football",
        url: "https://www.api-football.com",
        license: qsTr("Datos de API-SPORTS consultados con la clave personal del usuario"),
        note: note || "",
        fetchedAt: meta.fetchedAt,
        cached: meta.fromCache,
        stale: meta.stale
    }
}

function get(path, ttl, cb) {
    net.getJson(BASE + path, {}, ttl, function (res) {
        // Offline: the last cached copy is fine (flagged as stale in the source).
        if (!res.data || (res.error && !res.meta.stale))
            return cb(res.error || qsTr("Sin datos"))
        cb(null, res.data, res.meta)
    })
}

/* ---------- plan ---------- */

/* `key`: a key the user has just typed, or "" for the stored one. */
function status(key, cb) {
    // /status does not count towards the daily quota. Never accept a cached copy.
    net.getJson(BASE + "status", key ? { "x-apisports-key": key } : {}, 0, function (res) {
        if (res.error || !res.data) return cb(res.error || qsTr("Sin respuesta"))
        var r = res.data.response || {}
        if (!r.subscription) return cb(qsTr("Clave no válida"))
        cb(null, { plan: r.subscription.plan || "", active: !!r.subscription.active,
                   used: r.requests ? r.requests.current : 0,
                   limit: r.requests ? r.requests.limit_day : 0 })
    })
}

function isFreePlan(plan) {
    return !plan || String(plan).toLowerCase() === "free"
}

/* ---------- helpers ---------- */

function season() {
    var d = new Date()
    return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1
}

function isoDay(d) {
    function p(n) { return n < 10 ? "0" + n : "" + n }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate())
}

function teamRef(t) {
    return { provider: "af", id: Safe.id(t.id), name: t.name, fullName: t.name, crest: Safe.image(t.logo) }
}

function normStatus(s) {
    switch (s) {
    case "FT": case "AET": case "PEN": case "AWD": case "WO": return "finished"
    case "1H": case "HT": case "2H": case "ET": case "BT": case "P": case "LIVE": case "INT": return "live"
    case "PST": case "CANC": case "ABD": case "SUSP": return "postponed"
    default: return "scheduled"
    }
}

function roundLabel(round) {
    var m = /(\d+)\s*$/.exec(round || "")
    return m ? qsTr("Jornada %1").arg(m[1]) : (round || "")
}

function match(x, groupName) {
    var round = roundLabel(x.league.round)
    if (groupName) round = groupName + (round ? " · " + round : "")
    return { id: String(x.fixture.id), date: x.fixture.date, status: normStatus(x.fixture.status.short),
             round: round, home: teamRef(x.teams.home), away: teamRef(x.teams.away),
             homeScore: x.goals.home, awayScore: x.goals.away,
             elapsed: x.fixture.status.elapsed }
}

function leagueIndex(leagues) {
    var idx = {}
    leagues.forEach(function (l) { idx[l.id] = l })
    return idx
}

/* ---------- matches ---------- */

/*
 * Free plan: one request per day (shared by every competition, cached).
 * Days are fetched today first, then outwards, and `cb` is called after each
 * day with everything collected so far: cb(err, list, source, more).
 */
function matchesByDate(leagues, cb) {
    var idx = leagueIndex(leagues)
    var offsets = [0, -1, 1]   // the free plan only allows yesterday..tomorrow
    var out = [], i = 0, lastMeta = null, firstErr = null
    var note = qsTr("Plan gratuito de API-Football: solo partidos de ayer, hoy y mañana.")

    function next() {
        if (i >= offsets.length) {
            if (!out.length && firstErr) return cb(firstErr)
            return cb(null, sorted(), source(lastMeta || {}, note), false)
        }
        var off = offsets[i++]
        var day = new Date(); day.setDate(day.getDate() + off)
        // Past days rarely change; today changes constantly.
        var ttl = off < 0 ? 6 * 3600 : off === 0 ? 90 : 3600
        get("fixtures?date=" + isoDay(day), ttl, function (err, d, meta) {
            if (err) {
                firstErr = firstErr || err
            } else {
                lastMeta = meta
                ;(d.response || []).forEach(function (x) {
                    var l = idx[x.league.id]
                    if (l) out.push(match(x, l.name))
                })
                cb(null, sorted(), source(meta, note), i < offsets.length)
            }
            next()
        })
    }
    function sorted() {
        return out.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
    }
    next()
}

/* Paid plan: per league, last 4 days and next 6 days. */
function matchesByLeague(leagues, cb) {
    var from = new Date(); from.setDate(from.getDate() - 4)
    var to = new Date(); to.setDate(to.getDate() + 6)
    var out = [], i = 0, lastMeta = null, firstErr = null
    function next() {
        if (i >= leagues.length) {
            if (!out.length && firstErr) return cb(firstErr)
            out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
            return cb(null, out, source(lastMeta || {}), false)
        }
        var l = leagues[i++]
        get("fixtures?league=" + l.id + "&season=" + season() + "&from=" + isoDay(from) + "&to=" + isoDay(to),
            120, function (err, d, meta) {
                if (err) firstErr = firstErr || err
                else {
                    lastMeta = meta
                    ;(d.response || []).forEach(function (x) { out.push(match(x, l.name)) })
                }
                next()
            })
    }
    next()
}

function matches(leagues, plan, cb) {
    if (isFreePlan(plan)) matchesByDate(leagues, cb)
    else matchesByLeague(leagues, cb)
}

/* ---------- standings (paid plan) ---------- */

function standings(leagues, plan, cb) {
    if (isFreePlan(plan))
        return cb(qsTr("La clasificación de la temporada en curso no está incluida en el plan gratuito "
                       + "de API-Football. Consulta los partidos en «Ver partidos»."))
    var groups = [], i = 0, lastMeta = null, firstErr = null
    function next() {
        if (i >= leagues.length) {
            if (!groups.length) return cb(firstErr || qsTr("Sin clasificación"))
            return cb(null, groups, source(lastMeta || {}))
        }
        var l = leagues[i++]
        get("standings?league=" + l.id + "&season=" + season(), 600, function (err, d, meta) {
            if (err) { firstErr = firstErr || err; return next() }
            lastMeta = meta
            var tables = ((d.response || [])[0] || { league: { standings: [] } }).league.standings || []
            tables.forEach(function (table) {
                groups.push({
                    name: l.name || (tables.length > 1 && table[0] ? table[0].group : ""),
                    rows: table.map(function (r) {
                        return { position: r.rank, team: teamRef(r.team), played: r.all.played,
                                 won: r.all.win, draw: r.all.draw, lost: r.all.lose,
                                 gf: r.all.goals["for"], ga: r.all.goals.against, gd: r.goalsDiff,
                                 points: r.points, form: r.form || "" }
                    })
                })
            })
            next()
        })
    }
    next()
}

/* ---------- teams ---------- */

function positionGroup(p) {
    switch (p) {
    case "Goalkeeper": return 0
    case "Defender": return 1
    case "Midfielder": return 2
    case "Attacker": return 3
    default: return 4
    }
}

var POSITION_ES = { Goalkeeper: qsTr("Portero"), Defender: qsTr("Defensa"),
                    Midfielder: qsTr("Centrocampista"), Attacker: qsTr("Delantero") }

function squad(teamId, cb) {
    if (!Safe.id(teamId)) return cb(qsTr("Identificador no válido"))
    get("players/squads?team=" + teamId, 24 * 3600, function (err, d, meta) {
        if (err) return cb(err)
        var players = (((d.response || [])[0] || {}).players || []).map(function (p) {
            return { name: p.name, position: POSITION_ES[p.position] || p.position || "",
                     group: positionGroup(p.position), dateOfBirth: "", age: p.age || "",
                     nationality: "", number: p.number || "", photo: Safe.image(p.photo) }
        })
        cb(null, players, source(meta))
    })
}

function coach(teamId, cb) {
    if (!Safe.id(teamId)) return cb(qsTr("Identificador no válido"))
    get("coachs?team=" + teamId, 24 * 3600, function (err, d, meta) {
        if (err) return cb(err)
        var current = null
        ;(d.response || []).forEach(function (c) {
            ;(c.career || []).forEach(function (job) {
                if (job.team && String(job.team.id) === String(teamId) && !job.end)
                    current = c
            })
        })
        if (!current) return cb(null, [], source(meta))
        cb(null, [{ name: current.name, role: qsTr("Entrenador"), nationality: current.nationality || "" }], source(meta))
    })
}

function teamDetail(teamId, cb) {
    if (!Safe.id(teamId)) return cb(qsTr("Identificador no válido"))
    get("teams?id=" + teamId, 7 * 24 * 3600, function (err, d, meta) {
        if (err) return cb(err)
        var x = (d.response || [])[0]
        if (!x) return cb(qsTr("Equipo no encontrado"))
        var team = {
            id: Safe.id(x.team.id), provider: "af", name: x.team.name, shortName: x.team.name,
            crest: Safe.image(x.team.logo), founded: x.team.founded || "", colors: "",
            venue: x.venue && x.venue.name ? x.venue.name : "",
            venueCapacity: x.venue && x.venue.capacity ? x.venue.capacity : "",
            address: x.venue ? [x.venue.address, x.venue.city].filter(function (s) { return !!s }).join(", ") : "",
            website: "", staff: [], squad: []
        }
        var src = source(meta)
        coach(teamId, function (e1, staff, s1) {
            team.staff = staff || []
            squad(teamId, function (e2, players) {
                team.squad = players || []
                cb(null, team, src)
            })
        })
    })
}

/* Find the API-Football team that corresponds to a name from another source. */
function normalize(s) {
    return (s || "").toLowerCase()
        .replace(/[áàä]/g, "a").replace(/[éèë]/g, "e").replace(/[íìï]/g, "i")
        .replace(/[óòö]/g, "o").replace(/[úùü]/g, "u").replace(/ñ/g, "n").replace(/ç/g, "c")
        .replace(/\b(fc|cf|sad|cd|ud|sd|rc|rcd|afc|sc|ac|club|de|futbol|football|balompie)\b/g, " ")
        .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim()
}

// Words that do not identify a club on their own.
var GENERIC = ["real", "deportivo", "atletico", "athletic", "sporting", "racing", "union", "united",
               "city", "club", "town", "olympique", "sport", "sociedad"]

function findTeam(name, cb) {
    var wanted = normalize(name)
    var words = wanted.split(" ").filter(function (w) { return w.length >= 3 })
    // Search terms: distinctive words first (longest first), then generic ones.
    var terms = words.filter(function (w) { return GENERIC.indexOf(w) < 0 })
                     .sort(function (a, b) { return b.length - a.length })
                     .concat(words.filter(function (w) { return GENERIC.indexOf(w) >= 0 }))
                     .slice(0, 3)
    if (!terms.length) return cb(qsTr("Nombre de equipo demasiado corto"))

    function attempt(i) {
        if (i >= terms.length) return cb(qsTr("Equipo no encontrado en API-Football"))
        get("teams?search=" + encodeURIComponent(terms[i]), 30 * 24 * 3600, function (err, d) {
            if (err) return i === 0 ? cb(err) : attempt(i + 1)
            var best = null, bestScore = -1
            ;(d.response || []).forEach(function (x) {
                var n = x.team.name
                if (x.team.national || /( W| U\d\d| I{2,3}| [BC])$/.test(n)) return
                var nn = normalize(n), score = 0
                if (nn === wanted) score = 100
                else {
                    var tokens = nn.split(" ")
                    words.forEach(function (w) { if (tokens.indexOf(w) >= 0) score += 10 })
                    if (wanted.indexOf(nn) >= 0 || nn.indexOf(wanted) >= 0) score += 5
                }
                if (score > bestScore) { best = x.team; bestScore = score }
            })
            if (best && bestScore >= 10 && Safe.id(best.id)) return cb(null, Safe.id(best.id))
            attempt(i + 1)
        })
    }
    attempt(0)
}
