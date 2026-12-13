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
    es:   "España",
    eu:   "Ligas europeas",
    uefa: "Competiciones UEFA"
}

function groups(prefix, ids) {
    return ids.map(function (id, i) { return { id: id, name: prefix + (i + 1) } })
}

var LIST = [
    // --- España ---
    { key: "laliga",      group: "es", name: "LaLiga EA Sports",      country: "España",
      fd: "PD", af: [{ id: 140, name: "" }], tsdb: "4335" },
    { key: "hypermotion", group: "es", name: "LaLiga Hypermotion",    country: "España",
      af: [{ id: 141, name: "" }], tsdb: "4400" },
    { key: "rfef1",       group: "es", name: "Primera Federación",    country: "España",
      af: groups("Grupo ", [435, 436]) },
    { key: "rfef2",       group: "es", name: "Segunda Federación",    country: "España",
      af: groups("Grupo ", [875, 876, 877, 878, 879]) },

    // --- Primeras divisiones europeas ---
    { key: "premier",     group: "eu", name: "Premier League",        country: "Inglaterra",
      fd: "PL", af: [{ id: 39, name: "" }], tsdb: "4328" },
    { key: "bundesliga",  group: "eu", name: "Bundesliga",            country: "Alemania",
      fd: "BL1", af: [{ id: 78, name: "" }], tsdb: "4331" },
    { key: "seriea",      group: "eu", name: "Serie A",               country: "Italia",
      fd: "SA", af: [{ id: 135, name: "" }], tsdb: "4332" },
    { key: "ligue1",      group: "eu", name: "Ligue 1",               country: "Francia",
      fd: "FL1", af: [{ id: 61, name: "" }], tsdb: "4334" },
    { key: "eredivisie",  group: "eu", name: "Eredivisie",            country: "Países Bajos",
      fd: "DED", af: [{ id: 88, name: "" }], tsdb: "4337" },
    { key: "primeira",    group: "eu", name: "Liga Portugal",         country: "Portugal",
      fd: "PPL", af: [{ id: 94, name: "" }], tsdb: "4344" },
    { key: "belgium",     group: "eu", name: "Pro League",            country: "Bélgica",
      af: [{ id: 144, name: "" }],
      tsdbSearch: { c: "Belgium", match: ["pro league", "first division a"] } },
    { key: "scotland",    group: "eu", name: "Scottish Premiership",  country: "Escocia",
      af: [{ id: 179, name: "" }], tsdbSearch: { c: "Scotland", match: ["premiership"] } },
    { key: "turkey",      group: "eu", name: "Süper Lig",             country: "Turquía",
      af: [{ id: 203, name: "" }], tsdbSearch: { c: "Turkey", match: ["super lig", "süper lig"] } },
    { key: "greece",      group: "eu", name: "Super League",          country: "Grecia",
      af: [{ id: 197, name: "" }], tsdbSearch: { c: "Greece", match: ["super league"] } },
    { key: "austria",     group: "eu", name: "Bundesliga",            country: "Austria",
      af: [{ id: 218, name: "" }], tsdbSearch: { c: "Austria", match: ["bundesliga"] } },
    { key: "switzerland", group: "eu", name: "Super League",          country: "Suiza",
      af: [{ id: 207, name: "" }], tsdbSearch: { c: "Switzerland", match: ["super league"] } },
    { key: "denmark",     group: "eu", name: "Superliga",             country: "Dinamarca",
      af: [{ id: 119, name: "" }], tsdbSearch: { c: "Denmark", match: ["superliga"] } },

    // --- UEFA ---
    { key: "ucl",         group: "uefa", name: "UEFA Champions League", country: "Europa",
      fd: "CL", af: [{ id: 2, name: "" }], tsdb: "4480" },
    { key: "uel",         group: "uefa", name: "UEFA Europa League",    country: "Europa",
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
