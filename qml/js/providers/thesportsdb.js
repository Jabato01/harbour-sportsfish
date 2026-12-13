.pragma library
.import "../safe.js" as Safe

/*
 * TheSportsDB v1  -  https://www.thesportsdb.com
 * Community-maintained open database. Free public key "123" (no account).
 * The free key has reduced limits (some endpoints return partial lists);
 * see docs/FUENTES.md.
 */

var BASE = "https://www.thesportsdb.com/api/v1/json/123/"
var net = null
var leagueCache = {}   // comp.key -> [{ id, name }] (runtime cache)

// Limits observed with the free key (December 2026).
var FREE_TABLE_LIMIT = 5
var FREE_PLAYERS_LIMIT = 10

function init(n) { net = n }

function source(meta, page) {
    return {
        name: "TheSportsDB",
        url: page || "https://www.thesportsdb.com",
        license: qsTr("Base de datos colaborativa TheSportsDB (clave pública gratuita)"),
        fetchedAt: meta.fetchedAt,
        cached: meta.fromCache,
        stale: meta.stale
    }
}

function get(path, ttl, cb) {
    net.getJson(BASE + path, {}, ttl, function (res) {
        if (!res.data)
            return cb(res.error || qsTr("Sin datos"))
        cb(null, res.data, res.meta)
    })
}

function currentSeason() {
    var d = new Date()
    var y = d.getFullYear()
    return d.getMonth() >= 6 ? y + "-" + (y + 1) : (y - 1) + "-" + y
}

function resolveLeagues(comp, cb) {
    if (comp.tsdbLeagues) return cb(null, comp.tsdbLeagues)
    if (comp.tsdb) return cb(null, [{ id: comp.tsdb, name: "" }])
    if (leagueCache[comp.key]) return cb(null, leagueCache[comp.key])
    if (!comp.tsdbSearch) return cb(qsTr("Competición no disponible en TheSportsDB"))

    var s = comp.tsdbSearch
    get("search_all_leagues.php?c=" + encodeURIComponent(s.c) + "&s=Soccer", 7 * 24 * 3600,
        function (err, d) {
            if (err) return cb(err)
            var found = []
            ;(d.countries || d.leagues || []).forEach(function (l) {
                var name = ((l.strLeague || "") + " " + (l.strLeagueAlternate || "")).toLowerCase()
                if (/women|femen|youth|cup|copa/.test(name)) return
                if (!Safe.id(l.idLeague)) return
                for (var j = 0; j < s.match.length; j++) {
                    if (name.indexOf(s.match[j]) >= 0) {
                        found.push({ id: l.idLeague, name: l.strLeague })
                        return
                    }
                }
            })
            if (!found.length) return cb(qsTr("No se encontró la competición en TheSportsDB"))
            found.sort(function (x, y) { return x.name < y.name ? -1 : 1 })
            if (found.length === 1) found[0].name = ""
            leagueCache[comp.key] = found
            cb(null, found)
        })
}

function num(v) { return v === null || v === undefined || v === "" ? null : Number(v) }

function badge(url) {
    if (!Safe.image(url)) return ""
    return /\/(tiny|small|medium|preview)$/.test(url) ? url : url + "/tiny"
}

function teamRef(id, name, url) {
    return { provider: "tsdb", id: Safe.id(id), name: name || "", fullName: name || "",
             crest: badge(url) }
}

function leaguePage(leagues) {
    if (!Safe.id(leagues[0].id)) return "https://www.thesportsdb.com"
    return "https://www.thesportsdb.com/league/" + leagues[0].id
}

/* Run fn(league, done) for every league in sequence and gather results. */
function eachLeague(leagues, fn, cb) {
    var results = [], i = 0, lastMeta = null, firstErr = null
    function next() {
        if (i >= leagues.length) return cb(firstErr, results, lastMeta)
        var league = leagues[i++]
        fn(league, function (err, value, meta) {
            if (err) firstErr = firstErr || err
            else { results.push({ league: league, value: value }); lastMeta = meta }
            next()
        })
    }
    next()
}

function tableFor(id, cb) {
    get("lookuptable.php?l=" + id + "&s=" + currentSeason(), 600, function (err, d, meta) {
        if (err) return cb(err)
        if (d.table && d.table.length) return cb(null, d.table, meta)
        // Season not started yet or named differently: ask for the default season.
        get("lookuptable.php?l=" + id, 600, function (err2, d2, meta2) {
            if (err2) return cb(err2)
            cb(null, d2.table || [], meta2)
        })
    })
}

function standings(comp, cb) {
    resolveLeagues(comp, function (err, leagues) {
        if (err) return cb(err)
        eachLeague(leagues, function (league, done) { tableFor(league.id, done) },
                   function (err2, results, meta) {
            if (!results.length) return cb(err2 || qsTr("Sin clasificación"))
            var groups = []
            results.forEach(function (res) {
                var rows = res.value.map(function (r) {
                    return { position: num(r.intRank),
                             team: teamRef(r.idTeam, r.strTeam, r.strBadge || r.strTeamBadge),
                             played: num(r.intPlayed), won: num(r.intWin), draw: num(r.intDraw),
                             lost: num(r.intLoss), gf: num(r.intGoalsFor), ga: num(r.intGoalsAgainst),
                             gd: num(r.intGoalDifference), points: num(r.intPoints), form: r.strForm || "",
                             group: r.strGroup || "" }
                })
                // Within one league, split only when it really has several groups.
                var byGroup = {}, order = []
                rows.forEach(function (r) {
                    if (!byGroup[r.group]) { byGroup[r.group] = []; order.push(r.group) }
                    byGroup[r.group].push(r)
                })
                order.forEach(function (g) {
                    var name = order.length > 1 ? g : res.league.name
                    groups.push({ name: name, rows: byGroup[g] })
                })
            })
            var src = source(meta || {}, leaguePage(leagues))
            var seasons = []
            results.forEach(function (r) {
                if (r.value.length && r.value[0].strSeason && seasons.indexOf(r.value[0].strSeason) < 0)
                    seasons.push(r.value[0].strSeason)
            })
            if (seasons.length && seasons.indexOf(currentSeason()) < 0)
                src.note = qsTr("Atención: datos de la temporada %1; la fuente no tiene la temporada actual.")
                           .arg(seasons.join(", "))
            else if (results.some(function (r) { return r.value.length === FREE_TABLE_LIMIT }))
                src.note = qsTr("La clave gratuita de TheSportsDB solo devuelve los %1 primeros de la clasificación.")
                           .arg(FREE_TABLE_LIMIT)
            cb(null, groups, src)
        })
    })
}

function normStatus(e) {
    var s = (e.strStatus || "").toLowerCase()
    if (s === "match finished" || s === "ft" || s === "aet" || s === "pen") return "finished"
    if (s === "postponed" || s === "cancelled" || s === "abandoned") return "postponed"
    if (s && s !== "not started" && s !== "ns" && s !== "tbd") return "live"
    if (e.intHomeScore !== null && e.intHomeScore !== undefined && e.intHomeScore !== "") return "finished"
    return "scheduled"
}

function eventDate(e) {
    if (e.strTimestamp) return e.strTimestamp.indexOf("Z") > 0 || e.strTimestamp.indexOf("+") > 0
                               ? e.strTimestamp : e.strTimestamp + "Z"
    return (e.dateEvent || "") + "T" + (e.strTime || "00:00:00") + "Z"
}

function matches(comp, cb) {
    resolveLeagues(comp, function (err, leagues) {
        if (err) return cb(err)
        // The free key returns only 1 event from eventspast/nextleague, but full
        // rounds from eventsround: use the last played round and the next one.
        eachLeague(leagues, function (league, done) {
            get("eventspastleague.php?id=" + league.id, 300, function (e1, past, m1) {
                var last = ((past && past.events) || [])[0]
                var round = last && last.intRound ? Number(last.intRound) : 0
                if (!round) {
                    return get("eventsnextleague.php?id=" + league.id, 300, function (e2, next, m2) {
                        if (e1 && e2) return done(e1)
                        done(null, (last ? [last] : []).concat((next && next.events) || []), m2 || m1)
                    })
                }
                var season = last.strSeason || currentSeason()
                var base = "eventsround.php?id=" + league.id + "&s=" + encodeURIComponent(season) + "&r="
                get(base + round, 300, function (e3, cur, m3) {
                    get(base + (round + 1), 900, function (e4, nxt, m4) {
                        var events = ((cur && cur.events) || []).concat((nxt && nxt.events) || [])
                        if (!events.length) events = [last]
                        done(null, events, m4 || m3 || m1)
                    })
                })
            })
        }, function (err2, results, meta) {
            if (!results.length) return cb(err2 || qsTr("Sin partidos"))
            var out = []
            results.forEach(function (res) {
                res.value.forEach(function (e) {
                    var round = e.intRound ? qsTr("Jornada %1").arg(e.intRound) : ""
                    if (res.league.name) round = res.league.name + (round ? " · " + round : "")
                    out.push({ id: String(e.idEvent), date: eventDate(e), status: normStatus(e), round: round,
                               home: teamRef(e.idHomeTeam, e.strHomeTeam, e.strHomeTeamBadge),
                               away: teamRef(e.idAwayTeam, e.strAwayTeam, e.strAwayTeamBadge),
                               homeScore: num(e.intHomeScore), awayScore: num(e.intAwayScore) })
                })
            })
            out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0 })
            cb(null, out, source(meta || {}, leaguePage(leagues)))
        })
    })
}

function positionGroup(p) {
    p = (p || "").toLowerCase()
    if (p.indexOf("goal") >= 0) return 0
    if (p.indexOf("back") >= 0 || p.indexOf("defen") >= 0) return 1
    if (p.indexOf("midfield") >= 0) return 2
    if (p.indexOf("forward") >= 0 || p.indexOf("wing") >= 0 || p.indexOf("striker") >= 0) return 3
    return 4
}

function isStaff(p) {
    p = (p || "").toLowerCase()
    return p.indexOf("manager") >= 0 || p.indexOf("coach") >= 0 || p.indexOf("assistant") >= 0
           || p.indexOf("director") >= 0 || p.indexOf("physio") >= 0
}

function teamDetail(id, cb) {
    if (!Safe.id(id)) return cb(qsTr("Identificador no válido"))
    var page = "https://www.thesportsdb.com/team/" + id
    get("lookupteam.php?id=" + id, 6 * 3600, function (err, d, meta) {
        if (err) return cb(err)
        var t = (d.teams || [])[0]
        if (!t) return cb(qsTr("Equipo no encontrado"))
        var team = {
            id: String(t.idTeam), provider: "tsdb", name: t.strTeam, shortName: t.strTeamShort || t.strTeam,
            crest: Safe.image(t.strBadge || t.strTeamBadge), founded: t.intFormedYear || "",
            colors: [t.strColour1, t.strColour2].filter(function (c) { return !!c }).join(" / "),
            venue: t.strStadium || "", venueCapacity: t.intStadiumCapacity || "",
            address: t.strLocation || "",
            website: t.strWebsite ? Safe.link("https://" + t.strWebsite.replace(/^https?:\/\//, "")) : "",
            description: t.strDescriptionES || t.strDescriptionEN || "",
            staff: [], squad: []
        }
        get("lookup_all_players.php?id=" + id, 6 * 3600, function (err2, pd) {
            ;((pd && pd.player) || []).forEach(function (p) {
                if (isStaff(p.strPosition))
                    team.staff.push({ name: p.strPlayer, role: p.strPosition, nationality: p.strNationality || "" })
                else
                    team.squad.push({ name: p.strPlayer, position: p.strPosition || "",
                                      group: positionGroup(p.strPosition), dateOfBirth: p.dateBorn || "",
                                      nationality: p.strNationality || "", number: p.strNumber || "" })
            })
            var src = source(meta, page)
            if (team.squad.length + team.staff.length === FREE_PLAYERS_LIMIT)
                src.note = qsTr("La clave gratuita de TheSportsDB solo devuelve %1 miembros de la plantilla.")
                           .arg(FREE_PLAYERS_LIMIT)
            cb(null, team, src)
        })
    })
}
