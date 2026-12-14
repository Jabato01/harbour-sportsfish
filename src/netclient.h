#ifndef NETCLIENT_H
#define NETCLIENT_H

#include <QObject>
#include <QHash>
#include <QSet>
#include <QQueue>
#include <QUrl>
#include <QVariantMap>
#include <QDateTime>
#include <QJSValue>
#include <QNetworkAccessManager>

class QJSEngine;
class QJsonDocument;
class KeyStore;

/*
 * Minimal HTTP/JSON client for QML.
 *
 * Privacy and security:
 *  - No analytics, no identifiers: the only header added is a generic
 *    User-Agent (required by Wikidata's policy).
 *  - Only https and only the data providers' hosts (kAllowedHosts).
 *  - Redirects are not followed, so a key header can never travel to
 *    another host.
 *  - API keys come from KeyStore and are attached only to their own host;
 *    QML never sees a stored key.
 *  - '<' and '>' in every string of a response are neutralised so no
 *    provider data can be rendered as rich text (remote images, spoofing).
 *  - Responses are capped in size and cached with owner-only permissions.
 *    If the network fails, the last cached copy is returned flagged "stale".
 *  - Per-host rate limiting (free tiers).
 *
 * QML usage:
 *   Net.getJson(url, {"Accept": "..."}, ttlSeconds, function (res) {
 *       // res.error (string|null), res.data (object|null),
 *       // res.meta { url, fetchedAt, fromCache, stale, status }
 *   })
 * To validate a key the user has just typed, pass it in the provider's own
 * key header; such responses are never cached.
 */
class NetClient : public QObject
{
    Q_OBJECT
public:
    NetClient(QJSEngine *engine, KeyStore *keys, QObject *parent = nullptr);

    Q_INVOKABLE void getJson(const QString &url, const QVariantMap &headers,
                             int ttlSeconds, const QJSValue &callback);
    Q_INVOKABLE void clearCache();
    Q_INVOKABLE double cacheSizeBytes() const;

    /* Drops queued requests and ignores the answers of those in flight:
       used before the interface is reloaded, when their callbacks are gone. */
    void cancelAll();

private:
    struct Job {
        QUrl url;
        QList<QPair<QByteArray, QByteArray>> headers;
        bool candidateKey;   // carries a key typed by the user: never cache
        int ttl;
        QJSValue callback;
        int generation;
    };

    QString cachePath(const QUrl &url) const;
    static QString embeddedErrors(const QJsonDocument &doc);
    void fail(const Job &job, const QString &error);
    void pump(const QString &host);
    void start(const Job &job);
    void deliver(Job job, const QString &error, const QByteArray &body,
                 const QDateTime &fetchedAt, bool fromCache, bool stale, int status);

    QJSEngine *m_engine;
    KeyStore *m_keys;
    QNetworkAccessManager m_nam;
    QString m_cacheDir;
    QHash<QString, int> m_minIntervalMs;
    QHash<QString, QQueue<Job>> m_queues;
    QHash<QString, qint64> m_lastStart;
    QSet<QString> m_timerPending;
    int m_generation = 0;
};

#endif // NETCLIENT_H
