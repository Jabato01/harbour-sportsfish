.pragma library

/*
 * Competition catalog.
 *
 *  fd   : football-data.org competition code (free personal token: complete
 *         results and standings of the big leagues).
 *  af   : API-Football league id(s). Several ids = groups of one competition.
 *         Free plan: daily results (no standings of the current season).
 *         Paid plan: everything.
 *  tsdb : TheSportsDB league id (public key, no registration; limited).
 *  tsdbSearch : resolve the TheSportsDB league at runtime by country + name.
 *
 * League ids verified against the live APIs on 2026-12-13.
 */

var GROUPS = {
    es:   qsTr("España"),
    eu:   qsTr("Ligas europeas"),
    uefa: qsTr("Competiciones UEFA")
}

function groups(pattern, ids) {
    return ids.map(function (id, i) { return { id: id, name: pattern.arg(i + 1) } })
}

var LIST = [
    // --- España ---
    { key: "laliga",      group: "es", name: "LaLiga EA Sports",      country: qsTr("España"),
      fd: "PD", af: [{ id: 140, name: "" }], tsdb: "4335" },
    { key: "hypermotion", group: "es", name: "LaLiga Hypermotion",    country: qsTr("España"),
      af: [{ id: 141, name: "" }], tsdb: "4400" },
    { key: "rfef1",       group: "es", name: "Primera Federación",    country: qsTr("España"),
      af: groups(qsTr("Grupo %1"), [435, 436]) },
    { key: "rfef2",       group: "es", name: "Segunda Federación",    country: qsTr("España"),
      af: groups(qsTr("Grupo %1"), [875, 876, 877, 878, 879]) },

    // --- Primeras divisiones europeas ---
    { key: "premier",     group: "eu", name: "Premier League",        country: qsTr("Inglaterra"),
      fd: "PL", af: [{ id: 39, name: "" }], tsdb: "4328" },
    { key: "bundesliga",  group: "eu", name: "Bundesliga",            country: qsTr("Alemania"),
      fd: "BL1", af: [{ id: 78, name: "" }], tsdb: "4331" },
    { key: "seriea",      group: "eu", name: "Serie A",               country: qsTr("Italia"),
      fd: "SA", af: [{ id: 135, name: "" }], tsdb: "4332" },
    { key: "ligue1",      group: "eu", name: "Ligue 1",               country: qsTr("Francia"),
      fd: "FL1", af: [{ id: 61, name: "" }], tsdb: "4334" },
    { key: "eredivisie",  group: "eu", name: "Eredivisie",            country: qsTr("Países Bajos"),
      fd: "DED", af: [{ id: 88, name: "" }], tsdb: "4337" },
    { key: "primeira",    group: "eu", name: "Liga Portugal",         country: qsTr("Portugal"),
      fd: "PPL", af: [{ id: 94, name: "" }], tsdb: "4344" },
    { key: "belgium",     group: "eu", name: "Pro League",            country: qsTr("Bélgica"),
      af: [{ id: 144, name: "" }],
      tsdbSearch: { c: "Belgium", match: ["pro league", "first division a"] } },
    { key: "scotland",    group: "eu", name: "Scottish Premiership",  country: qsTr("Escocia"),
      af: [{ id: 179, name: "" }], tsdbSearch: { c: "Scotland", match: ["premiership"] } },
    { key: "turkey",      group: "eu", name: "Süper Lig",             country: qsTr("Turquía"),
      af: [{ id: 203, name: "" }], tsdbSearch: { c: "Turkey", match: ["super lig", "süper lig"] } },
    { key: "greece",      group: "eu", name: "Super League",          country: qsTr("Grecia"),
      af: [{ id: 197, name: "" }], tsdbSearch: { c: "Greece", match: ["super league"] } },
    { key: "austria",     group: "eu", name: "Bundesliga",            country: qsTr("Austria"),
      af: [{ id: 218, name: "" }], tsdbSearch: { c: qsTr("Austria"), match: ["bundesliga"] } },
    { key: "switzerland", group: "eu", name: "Super League",          country: qsTr("Suiza"),
      af: [{ id: 207, name: "" }], tsdbSearch: { c: "Switzerland", match: ["super league"] } },
    { key: "denmark",     group: "eu", name: "Superliga",             country: qsTr("Dinamarca"),
      af: [{ id: 119, name: "" }], tsdbSearch: { c: "Denmark", match: ["superliga"] } },

    // --- UEFA ---
    { key: "ucl",         group: "uefa", name: "UEFA Champions League", country: qsTr("Europa"),
      fd: "CL", af: [{ id: 2, name: "" }], tsdb: "4480" },
    { key: "uel",         group: "uefa", name: "UEFA Europa League",    country: qsTr("Europa"),
      af: [{ id: 3, name: "" }], tsdb: "4481" }
]

function byKey(key) {
    for (var i = 0; i < LIST.length; i++)
        if (LIST[i].key === key)
            return LIST[i]
    return null
}

function groupName(group) {
    return GROUPS[group] || group
}
