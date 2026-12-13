.pragma library

/*
 * Validation of anything that comes from the data providers before it is
 * used as a link, an image or part of a request.
 */

// Hosts that serve crests and photos.
var IMAGE_HOSTS = ["crests.football-data.org", "media.api-sports.io",
                   "r2.thesportsdb.com", "www.thesportsdb.com"]

function parse(url) {
    var m = /^(https?):\/\/([^\/?#@:\s]+)(:\d+)?([\/?#][^\s]*)?$/i.exec(String(url || ""))
    return m ? { scheme: m[1].toLowerCase(), host: m[2].toLowerCase() } : null
}

/* An image URL is used only if it is https and from a known host. */
function image(url) {
    var u = parse(url)
    return u && u.scheme === "https" && IMAGE_HOSTS.indexOf(u.host) >= 0 ? String(url) : ""
}

/* A link opened in the browser must be plain http(s), without credentials. */
function link(url) {
    return parse(url) ? String(url) : ""
}

/* Numeric ids (football-data.org, API-Football, TheSportsDB). */
function id(v) {
    var s = String(v === undefined || v === null ? "" : v)
    return /^\d{1,12}$/.test(s) ? s : ""
}

/* Wikidata item id. */
function qid(v) {
    var s = String(v || "")
    return /^Q\d{1,12}$/.test(s) ? s : ""
}

/* Coordinates for OpenStreetMap links. */
function coord(v) {
    var n = Number(v)
    return v !== "" && isFinite(n) && Math.abs(n) <= 180 ? String(n) : ""
}
