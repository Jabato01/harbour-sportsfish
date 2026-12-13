.pragma library
.import QtQuick.LocalStorage 2.0 as LS

/*
 * On-device storage only (SQLite via LocalStorage). Nothing is synced anywhere.
 * Tables:
 *   settings(key, value)
 *   favorites(kind, key, name, data)   kind = "competition" | "team"
 */

var _db = null

function db() {
    if (_db)
        return _db
    _db = LS.LocalStorage.openDatabaseSync("sportsfish", "1.0", "SportsFish", 1000000)
    _db.transaction(function (tx) {
        tx.executeSql("CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT)")
        tx.executeSql("CREATE TABLE IF NOT EXISTS favorites(kind TEXT, key TEXT, name TEXT, data TEXT, "
                      + "added INTEGER, PRIMARY KEY(kind, key))")
    })
    return _db
}

function init() {
    db()
    return true
}

function getSetting(key, fallback) {
    var value = fallback
    db().readTransaction(function (tx) {
        var rs = tx.executeSql("SELECT value FROM settings WHERE key = ?", [key])
        if (rs.rows.length > 0)
            value = rs.rows.item(0).value
    })
    return value
}

function setSetting(key, value) {
    db().transaction(function (tx) {
        tx.executeSql("INSERT OR REPLACE INTO settings(key, value) VALUES(?, ?)", [key, String(value)])
    })
}

function removeSetting(key) {
    db().transaction(function (tx) {
        // Overwrite the deleted bytes instead of leaving them in free pages.
        tx.executeSql("PRAGMA secure_delete = ON")
        tx.executeSql("DELETE FROM settings WHERE key = ?", [key])
    })
}

function favorites() {
    var list = []
    db().readTransaction(function (tx) {
        var rs = tx.executeSql("SELECT kind, key, name, data FROM favorites ORDER BY kind, added")
        for (var i = 0; i < rs.rows.length; i++) {
            var r = rs.rows.item(i)
            var data = null
            try { data = JSON.parse(r.data) } catch (e) {}
            list.push({ kind: r.kind, key: r.key, name: r.name, data: data })
        }
    })
    return list
}

function isFavorite(kind, key) {
    var found = false
    db().readTransaction(function (tx) {
        var rs = tx.executeSql("SELECT 1 FROM favorites WHERE kind = ? AND key = ?", [kind, key])
        found = rs.rows.length > 0
    })
    return found
}

function setFavorite(kind, key, name, data, on) {
    db().transaction(function (tx) {
        if (on)
            tx.executeSql("INSERT OR REPLACE INTO favorites(kind, key, name, data, added) VALUES(?, ?, ?, ?, ?)",
                          [kind, key, name, JSON.stringify(data || null), Date.now()])
        else
            tx.executeSql("DELETE FROM favorites WHERE kind = ? AND key = ?", [kind, key])
    })
}

function toggleFavorite(kind, key, name, data) {
    var on = !isFavorite(kind, key)
    setFavorite(kind, key, name, data, on)
    return on
}
