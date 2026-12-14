.pragma library
.import "storage.js" as Storage
.import "providers/footballdata.js" as FD
.import "providers/apifootball.js" as AF
.import "providers/thesportsdb.js" as TSDB
.import "providers/wikidata.js" as WD

/*
 * Single entry point for the UI. Every callback is (error, data, source)
 * where `source` = { name, url, license, note, fetchedAt, cached, stale } so
 * the UI can always show where the data comes from.
 *
 * Provider choice, per competition:
 *   standings : football-data.org (token) > API-Football (paid plan) > TheSportsDB
 *   matches   : football-data.org (token) > API-Football (any plan) > TheSportsDB
 *   squads    : the team's provider; API-Football fills in when it is better.
 */

var _ready = false
var keys = null   // KeyStore (C++): can tell whether a key exists, never returns it

function init(net, keyStore, lang) {
    if (_ready) return true
    keys = keyStore
    FD.init(net); AF.init(net); TSDB.init(net); WD.init(net, lang)
    migrateKeys()
    _ready = true
    return true
}

/* Versions up to 0.1.0 kept the keys in the plain settings database. */
function migrateKeys() {
    ;["fdToken", "afKey"].forEach(function (name) {
        try {
            var old = Storage.getSetting(name, "")
            // Only delete the plain copy once the key store has accepted it.
            if (old && !keys.set(name, old)) return
            Storage.removeSetting(name)
        } catch (e) {
            console.warn("Key migration failed: " + e)
        }
    })
}

/* ---------- keys and setup ---------- */

function hasFd() { return keys.has("fdToken") }
function hasAf() { return keys.has("afKey") }
function keysPersistent() { return keys.persistent }
function afPlan() { return Storage.getSetting("afPlan", "") }
function afFree() { return AF.isFreePlan(afPlan()) }

function setupDone() { return Storage.getSetting("setupDone", "") === "1" }
function setSetupDone(done) { Storage.setSetting("setupDone", done ? "1" : "") }

/* Remove every key and show the first-run assistant again. */
function forgetKeys() {
    keys.clearAll()
    Storage.removeSetting("afPlan")
    setSetupDone(false)
}

function validKeyText(key) {
    return /^[\x21-\x7e]{8,256}$/.test(key)
}

function checkFdKey(key, cb) {
    key = String(key || "").trim()
    if (!validKeyText(key)) return cb(qsTr("Formato de clave no válido"))
    FD.check(key, function (err) {
        if (err) return cb(err)
        if (!keys.set("fdToken", key)) return cb(qsTr("No se pudo guardar la clave"))
        cb(null, keys.persistent ? qsTr("Clave válida y guardada cifrada")
                                 : qsTr("Clave válida (solo para esta sesión: el almacén cifrado no está disponible)"))
    })
}

function checkAfKey(key, cb) {
    key = String(key || "").trim()
    if (!validKeyText(key)) return cb(qsTr("Formato de clave no válido"))
    AF.status(key, function (err, st) {
        if (err) return cb(err)
        if (!keys.set("afKey", key)) return cb(qsTr("No se pudo guardar la clave"))
        Storage.setSetting("afPlan", st.plan)
        cb(null, qsTr("Plan %1 · %2/%3 consultas hoy").arg(st.plan).arg(st.used).arg(st.limit)
                 + (AF.isFreePlan(st.plan) ? " · " + qsTr("sin clasificaciones de la temporada en curso") : "")
                 + (keys.persistent ? "" : " · " + qsTr("solo para esta sesión")), st)
    })
}

/* ---------- provider selection ---------- */

function standingsProvider(comp) {
    if (comp.fd && hasFd()) return "fd"
    if (comp.af && hasAf() && !afFree()) return "af"
    if (comp.tsdb || comp.tsdbSearch) return "tsdb"
    return ""
}

function matchesProvider(comp) {
    if (comp.fd && hasFd()) return "fd"
    if (comp.af && hasAf()) return "af"
    if (comp.tsdb || comp.tsdbSearch) return "tsdb"
    return ""
}

var NAMES = { fd: "football-data.org", af: "API-Football", tsdb: "TheSportsDB" }

function providerName(comp) {
    var p = matchesProvider(comp)
    if (!p) return qsTr("Necesita clave de API-Football")
    var s = standingsProvider(comp)
    return s && s !== p ? NAMES[p] + " + " + NAMES[s] : NAMES[p] + (s ? "" : " · " + qsTr("solo partidos"))
}

function defaultMode(comp) {
    return standingsProvider(comp) ? "table" : "matches"
}

/* ---------- data ---------- */

function standings(comp, cb) {
    switch (standingsProvider(comp)) {
    case "fd": return FD.standings(comp.fd, cb)
    case "af": return AF.standings(comp.af, afPlan(), cb)
    case "tsdb": return TSDB.standings(comp, cb)
    }
    if (comp.af && hasAf())
        return AF.standings(comp.af, afPlan(), cb)   // explains the free-plan limit
    cb(qsTr("Para esta competición hace falta una clave de API-Football (Ajustes)."))
}

/* cb(err, list, source, more): `more` = partial result, another call follows. */
function matches(comp, cb) {
    switch (matchesProvider(comp)) {
    case "fd": return FD.matches(comp.fd, cb)
    case "af": return AF.matches(comp.af, afPlan(), cb)
    case "tsdb": return TSDB.matches(comp, cb)
    }
    cb(qsTr("Para esta competición hace falta una clave de API-Football (Ajustes)."))
}

function team(ref, cb) {
    function done(err, t, src) {
        if (err) return cb(err)
        t.squadSource = src
        t.staffSource = src
        // TheSportsDB (free) truncates squads; API-Football fills them in.
        var weak = t.provider === "tsdb" || !t.squad.length || !t.staff.length
        if (t.provider === "af" || !weak || !hasAf())
            return cb(null, t, src)
        AF.findTeam(t.name, function (e1, afId) {
            if (e1) return cb(null, t, src)
            t.afId = afId
            AF.squad(afId, function (e2, players, s2) {
                if (!e2 && players.length > t.squad.length) { t.squad = players; t.squadSource = s2 }
                if (t.staff.length) return cb(null, t, src)
                AF.coach(afId, function (e3, staff, s3) {
                    if (!e3 && staff.length) { t.staff = staff; t.staffSource = s3 }
                    cb(null, t, src)
                })
            })
        })
    }
    if (ref.provider === "fd") FD.teamDetail(ref.id, done)
    else if (ref.provider === "af") AF.teamDetail(ref.id, done)
    else TSDB.teamDetail(ref.id, done)
}

function clubInfo(name, cb) {
    WD.clubInfo(name, cb)
}

/* ---------- formatting helpers shared by pages ---------- */

function formatAmount(amount, unit) {
    var n = Number(amount)
    if (isNaN(n)) return ""
    var lu = (unit || "").toLowerCase()
    var u = lu === "euro" ? "€" : lu === "pound sterling" || lu === "libra esterlina" ? "£"
          : lu === "us dollar" || lu === "dólar estadounidense" ? "$" : (unit || "")
    var abs = Math.abs(n)
    var s = abs >= 1e9 ? (n / 1e9).toFixed(2) + " " + qsTr("mil M", "thousand million = billion")
          : abs >= 1e6 ? (n / 1e6).toFixed(1) + " " + qsTr("M", "million")
          : String(Math.round(n))
    return u ? s + " " + u : s
}

/*
 * A match still "scheduled" well after kick-off: the provider has not sent the
 * result yet (seen with API-Football's free plan). Three hours leave room for
 * extra time, penalties and a late start before calling it pending.
 */
var RESULT_PENDING_AFTER_MS = 3 * 3600 * 1000

function isResultPending(m, now) {
    if (!m || m.status !== "scheduled" || !m.date) return false
    var kickoff = new Date(m.date).getTime()
    return !isNaN(kickoff) && (now || Date.now()) - kickoff > RESULT_PENDING_AFTER_MS
}

function age(dateOfBirth) {
    if (!dateOfBirth) return ""
    var b = new Date(dateOfBirth), now = new Date()
    var a = now.getFullYear() - b.getFullYear()
    if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--
    return isNaN(a) ? "" : a
}

var POSITION_GROUPS = [qsTr("Porteros"), qsTr("Defensas"), qsTr("Centrocampistas"),
                       qsTr("Delanteros"), qsTr("Otros")]
