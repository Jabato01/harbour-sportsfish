.pragma library
.import "../safe.js" as Safe

/*
 * Wikidata  -  https://www.wikidata.org  (CC0)
 * Used for stadium, board and economic data of clubs. Economic figures carry
 * their "point in time" qualifier (P585) so the user can see which year they
 * refer to. Every value links back to the Wikidata item, which lists the
 * original references (usually the club's annual accounts).
 */

var API = "https://www.wikidata.org/w/api.php"
var SPARQL = "https://query.wikidata.org/sparql"
var net = null

// Language of the labels (stadium, city, chair, units): the app's, then Spanish and English.
var labelLangs = "es,en"
function init(n, lang) { net = n; if (lang === "en") labelLangs = "en,es" }

function source(meta, qid) {
    return {
        name: "Wikidata",
        url: qid ? "https://www.wikidata.org/wiki/" + qid : "https://www.wikidata.org",
        license: qsTr("Datos abiertos CC0 · referencias originales en la ficha de Wikidata"),
        fetchedAt: meta.fetchedAt,
        cached: meta.fromCache,
        stale: meta.stale
    }
}

function sparql(query, ttl, cb) {
    var url = SPARQL + "?format=json&query=" + encodeURIComponent(query)
    net.getJson(url, { "Accept": "application/sparql-results+json" }, ttl, function (res) {
        if (!res.data) return cb(res.error || qsTr("Sin datos"))
        cb(null, (res.data.results && res.data.results.bindings) || [], res.meta)
    })
}

function val(b, k) { return b[k] ? b[k].value : "" }
function qidOf(uri) { return uri ? uri.replace("http://www.wikidata.org/entity/", "") : "" }

// Strip generic prefixes so "Real Betis Balompié" / "Real Betis" both match.
function searchTerm(name) {
    return (name || "").replace(/\b(FC|CF|SAD|S\.A\.D\.|CD|UD|SD|RC|RCD|AFC|SC|AC|SS|SSC)\b\.?/g, " ")
                       .replace(/\s+/g, " ").trim() || name
}

/* Find the Wikidata item of a football club by name. */
function findClub(name, cb) {
    var url = API + "?action=wbsearchentities&format=json&language=es&uselang=es&type=item&limit=10&search="
              + encodeURIComponent(searchTerm(name))
    net.getJson(url, {}, 30 * 24 * 3600, function (res) {
        if (!res.data) return cb(res.error || qsTr("Sin datos"))
        var ids = (res.data.search || []).map(function (s) { return Safe.qid(s.id) })
                                         .filter(function (s) { return !!s })
        if (!ids.length) return cb(qsTr("Club no encontrado en Wikidata"))
        var q = "SELECT ?club WHERE { VALUES ?club { " + ids.map(function (i) { return "wd:" + i }).join(" ")
                + " } ?club wdt:P31/wdt:P279* wd:Q476028 . }"
        sparql(q, 30 * 24 * 3600, function (err, rows) {
            if (err) return cb(err)
            var clubs = rows.map(function (r) { return qidOf(val(r, "club")) })
            // Keep the search ranking order.
            for (var i = 0; i < ids.length; i++)
                if (clubs.indexOf(ids[i]) >= 0) return cb(null, ids[i])
            cb(qsTr("Club no encontrado en Wikidata"))
        })
    })
}

var ECONOMIC_PROPS = {
    P2139: qsTr("Ingresos"),
    P3362: qsTr("Resultado operativo"),
    P2295: qsTr("Beneficio neto"),
    P2403: qsTr("Activo total"),
    P2137: qsTr("Patrimonio neto"),
    P1128: qsTr("Empleados"),
    P2124: qsTr("Socios"),
    P6697: qsTr("Puesto en la Football Money League (Deloitte)")
}

function clubInfo(name, cb) {
    findClub(name, function (err, qid) {
        if (err) return cb(err)
        if (!Safe.qid(qid)) return cb(qsTr("Identificador no válido"))
        var q = [
            "SELECT ?inception ?venue ?venueLabel ?capacity ?opened ?coord ?cityLabel ?chairLabel ?ownerLabel ?article WHERE {",
            "  BIND(wd:" + qid + " AS ?club)",
            "  OPTIONAL { ?club wdt:P571 ?inception }",
            "  OPTIONAL { ?club wdt:P115 ?venue .",
            "    OPTIONAL { ?venue wdt:P1083 ?capacity } OPTIONAL { ?venue wdt:P1619 ?opened }",
            "    OPTIONAL { ?venue wdt:P625 ?coord } OPTIONAL { ?venue wdt:P131 ?city } }",
            "  OPTIONAL { ?club wdt:P488 ?chair }",
            "  OPTIONAL { ?club wdt:P127 ?owner }",
            "  OPTIONAL { ?article schema:about ?club ; schema:isPartOf <https://es.wikipedia.org/> }",
            "  SERVICE wikibase:label { bd:serviceParam wikibase:language \"" + labelLangs + "\". }",
            "}"
        ].join("\n")
        sparql(q, 7 * 24 * 3600, function (err2, rows, meta) {
            if (err2) return cb(err2)
            var info = { qid: qid, inception: "", venues: [], chairs: [], owners: [], article: "", economics: [] }
            var seenVenue = {}
            rows.forEach(function (r) {
                if (!info.inception && val(r, "inception")) info.inception = val(r, "inception").substr(0, 4)
                if (!info.article) info.article = Safe.link(val(r, "article"))
                var v = Safe.qid(qidOf(val(r, "venue")))
                if (v && !seenVenue[v]) {
                    seenVenue[v] = true
                    var coord = (val(r, "coord").match(/Point\(([-\d.]+) ([-\d.]+)\)/) || [])
                    info.venues.push({ qid: v, name: val(r, "venueLabel"), capacity: val(r, "capacity"),
                                       opened: val(r, "opened").substr(0, 10), city: val(r, "cityLabel"),
                                       lon: Safe.coord(coord[1] || ""), lat: Safe.coord(coord[2] || "") })
                }
                var c = val(r, "chairLabel"); if (c && info.chairs.indexOf(c) < 0) info.chairs.push(c)
                var o = val(r, "ownerLabel"); if (o && info.owners.indexOf(o) < 0) info.owners.push(o)
            })
            var src = source(meta, qid)
            economics(qid, function (err3, eco) {
                info.economics = eco || []
                cb(null, info, src)
            })
        })
    })
}

function economics(qid, cb) {
    var props = Object.keys(ECONOMIC_PROPS).map(function (p) { return "wd:" + p }).join(" ")
    var q = [
        "SELECT ?prop ?amount ?unit ?unitLabel ?date WHERE {",
        "  VALUES ?prop { " + props + " }",
        "  ?prop wikibase:claim ?claim ; wikibase:statementValue ?psv .",
        "  wd:" + qid + " ?claim ?st . ?st ?psv ?node .",
        "  ?node wikibase:quantityAmount ?amount .",
        "  OPTIONAL { ?node wikibase:quantityUnit ?unit }",
        "  OPTIONAL { ?st pq:P585 ?date }",
        "  SERVICE wikibase:label { bd:serviceParam wikibase:language \"" + labelLangs + "\". }",
        "} ORDER BY ?prop DESC(?date)"
    ].join("\n")
    sparql(q, 7 * 24 * 3600, function (err, rows) {
        if (err) return cb(err)
        // Keep the most recent value of each property, in ECONOMIC_PROPS order.
        var byProp = {}
        rows.forEach(function (r) {
            var p = qidOf(val(r, "prop"))
            if (byProp[p]) return
            var dimensionless = qidOf(val(r, "unit")) === "Q199"   // Q199 = the number 1
            byProp[p] = { label: ECONOMIC_PROPS[p] || p, amount: Number(val(r, "amount")),
                          unit: dimensionless ? "" : val(r, "unitLabel"), year: val(r, "date").substr(0, 4) }
        })
        cb(null, Object.keys(ECONOMIC_PROPS).filter(function (p) { return byProp[p] })
                       .map(function (p) { return byProp[p] }))
    })
}
