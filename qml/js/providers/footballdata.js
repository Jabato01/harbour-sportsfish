.pragma library
.import "../safe.js" as Safe

/*
 * football-data.org v4  -  https://www.football-data.org
 * Free tier: requires a personal API token (free registration with the data
 * provider; the app itself has no account). 10 requests/minute.
 * The token is attached by NetClient (C++); it never passes through here.
 * Covers LaLiga, Premier, Bundesliga, Serie A, Ligue 1, Eredivisie,
 * Liga Portugal and Champions League, with squads, coaches and venues.
 */

var BASE = "https://api.football-data.org/v4/"
var net = null

function init(n) { net = n }

function source(meta) {
    return {
        name: "football-data.org",
        url: "https://www.football-data.org",
        license: qsTr("Datos de football-data.org, uso personal no comercial"),
        fetchedAt: meta.fetchedAt,
        cached: meta.fromCache,
        stale: meta.stale
    }
}

function get(path, ttl, cb) {
    net.getJson(BASE + path, {}, ttl, function (res) {
        if (!res.data)
            return cb(res.error || qsTr("Sin datos"))
        cb(null, res.data, source(res.meta))
    })
}

/* Validate a token the user has just typed (sent only to football-data.org, never cached). */
function check(token, cb) {
    if (!token) return cb(qsTr("Falta el token"))
    net.getJson(BASE + "competitions/PD", { "X-Auth-Token": token }, 0, function (res) {
        if (res.error || !res.data) return cb(res.error || qsTr("Sin respuesta"))
        cb(null, { name: res.data.name || "" })
    })
}

function team(t) {
    return { provider: "fd", id: Safe.id(t.id), name: t.shortName || t.name,
             fullName: t.name, crest: Safe.image(t.crest) }
}

function isoDay(d) {
    function p(n) { return n < 10 ? "0" + n : "" + n }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate())
}

function standings(code, cb) {
    get("competitions/" + code + "/standings", 600, function (err, d, src) {
        if (err) return cb(err)
        var groups = []
        ;(d.standings || []).forEach(function (st) {
            if (st.type !== "TOTAL") return
            groups.push({
                name: st.group ? String(st.group).replace("GROUP_", qsTr("Grupo") + " ") : "",
                rows: (st.table || []).map(function (r) {
                    return { position: r.position, team: team(r.team), played: r.playedGames,
                             won: r.won, draw: r.draw, lost: r.lost, gf: r.goalsFor,
                             ga: r.goalsAgainst, gd: r.goalDifference, points: r.points,
                             form: r.form || "" }
                })
            })
        })
        cb(null, groups, src)
    })
}

function normStatus(s) {
    switch (s) {
    case "FINISHED": case "AWARDED": return "finished"
    case "IN_PLAY": case "PAUSED": case "LIVE": return "live"
    case "POSTPONED": case "SUSPENDED": case "CANCELLED": return "postponed"
    default: return "scheduled"
    }
}

function matches(code, cb) {
    // Free tier limits date ranges to 10 days.
    var from = new Date(); from.setDate(from.getDate() - 4)
    var to = new Date(); to.setDate(to.getDate() + 6)
    var path = "competitions/" + code + "/matches?dateFrom=" + isoDay(from) + "&dateTo=" + isoDay(to)
    get(path, 120, function (err, d, src) {
        if (err) return cb(err)
        var list = (d.matches || []).map(function (m) {
            var ft = (m.score && m.score.fullTime) || {}
            return { id: String(m.id), date: m.utcDate, status: normStatus(m.status),
                     round: m.matchday ? qsTr("Jornada %1").arg(m.matchday) : (m.stage || ""),
                     home: team(m.homeTeam), away: team(m.awayTeam),
                     homeScore: ft.home, awayScore: ft.away }
        })
        cb(null, list, src)
    })
}

function positionGroup(p) {
    p = (p || "").toLowerCase()
    if (p.indexOf("goal") >= 0) return 0
    if (p.indexOf("back") >= 0 || p.indexOf("defen") >= 0) return 1
    if (p.indexOf("midfield") >= 0) return 2
    if (p.indexOf("forward") >= 0 || p.indexOf("offen") >= 0 || p.indexOf("wing") >= 0
            || p.indexOf("striker") >= 0) return 3
    return 4
}

function teamDetail(id, cb) {
    if (!Safe.id(id)) return cb(qsTr("Identificador no válido"))
    get("teams/" + id, 6 * 3600, function (err, d, src) {
        if (err) return cb(err)
        var staff = []
        if (d.coach && d.coach.name)
            staff.push({ name: d.coach.name, role: qsTr("Entrenador"), nationality: d.coach.nationality || "",
                         until: d.coach.contract ? d.coach.contract.until : "" })
        ;(d.staff || []).forEach(function (s) {
            staff.push({ name: s.name, role: s.role || "Staff", nationality: s.nationality || "" })
        })
        cb(null, {
            id: Safe.id(d.id), provider: "fd", name: d.name, shortName: d.shortName || d.name,
            crest: Safe.image(d.crest), founded: d.founded || "", colors: d.clubColors || "",
            venue: d.venue || "", address: d.address || "", website: Safe.link(d.website),
            staff: staff,
            squad: (d.squad || []).map(function (p) {
                return { name: p.name, position: p.position || "", group: positionGroup(p.position),
                         dateOfBirth: p.dateOfBirth || "", nationality: p.nationality || "",
                         number: p.shirtNumber || "" }
            })
        }, src)
    })
}
