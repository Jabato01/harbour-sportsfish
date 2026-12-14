#include "netclient.h"
#include "keystore.h"

#include <QCryptographicHash>
#include <QDebug>
#include <QDir>
#include <QDirIterator>
#include <QFile>
#include <QFileInfo>
#include <QJSEngine>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QNetworkReply>
#include <QNetworkRequest>
#include <QStandardPaths>
#include <QStringList>
#include <QTimer>

static const int kTimeoutMs = 20000;
static const qint64 kMaxResponseBytes = 16 * 1024 * 1024;

// The only hosts the app talks to.
static const char *const kAllowedHosts[] = {
    "api.football-data.org",
    "v3.football.api-sports.io",
    "www.thesportsdb.com",
    "www.wikidata.org",
    "query.wikidata.org",
};

struct KeyBinding { const char *host; const char *header; const char *keyName; };
// Each key is bound to exactly one host and header.
static const KeyBinding kKeyBindings[] = {
    { "api.football-data.org",     "X-Auth-Token",    "fdToken" },
    { "v3.football.api-sports.io", "x-apisports-key", "afKey" },
};

static bool hostAllowed(const QString &host)
{
    for (const char *h : kAllowedHosts)
        if (host == QLatin1String(h))
            return true;
    return false;
}

static bool isKeyHeader(const QString &name)
{
    for (const KeyBinding &b : kKeyBindings)
        if (name.compare(QLatin1String(b.header), Qt::CaseInsensitive) == 0)
            return true;
    return false;
}

static const KeyBinding *bindingForHost(const QString &host)
{
    for (const KeyBinding &b : kKeyBindings)
        if (host == QLatin1String(b.host))
            return &b;
    return nullptr;
}

// Replace '<' and '>' in every string so nothing can be rendered as rich text.
static QJsonValue neutralise(const QJsonValue &v)
{
    switch (v.type()) {
    case QJsonValue::String: {
        QString s = v.toString();
        if (s.contains(QLatin1Char('<')) || s.contains(QLatin1Char('>'))) {
            s.replace(QLatin1Char('<'), QChar(0x2039));
            s.replace(QLatin1Char('>'), QChar(0x203A));
        }
        return s;
    }
    case QJsonValue::Array: {
        QJsonArray out;
        for (const QJsonValue &item : v.toArray())
            out.append(neutralise(item));
        return out;
    }
    case QJsonValue::Object: {
        QJsonObject in = v.toObject(), out;
        for (auto it = in.constBegin(); it != in.constEnd(); ++it)
            out.insert(it.key(), neutralise(it.value()));
        return out;
    }
    default:
        return v;
    }
}

NetClient::NetClient(QJSEngine *engine, KeyStore *keys, QObject *parent)
    : QObject(parent), m_engine(engine), m_keys(keys)
{
    m_cacheDir = QStandardPaths::writableLocation(QStandardPaths::CacheLocation)
                 + QStringLiteral("/http");
    QDir().mkpath(m_cacheDir);
    QFile::setPermissions(m_cacheDir, QFileDevice::ReadOwner | QFileDevice::WriteOwner
                                      | QFileDevice::ExeOwner);

    // football-data.org free tier: 10 requests per minute.
    m_minIntervalMs.insert(QStringLiteral("api.football-data.org"), 6500);
    // API-Football free plan: 10 requests/minute, 100/day.
    m_minIntervalMs.insert(QStringLiteral("v3.football.api-sports.io"), 6500);
    // TheSportsDB free key is rate limited by Cloudflare (error 1015).
    m_minIntervalMs.insert(QStringLiteral("www.thesportsdb.com"), 2500);
    // Be gentle with Wikidata Query Service.
    m_minIntervalMs.insert(QStringLiteral("query.wikidata.org"), 1000);
}

QString NetClient::cachePath(const QUrl &url) const
{
    const QByteArray hash = QCryptographicHash::hash(url.toEncoded(), QCryptographicHash::Sha1).toHex();
    return m_cacheDir + QLatin1Char('/') + QString::fromLatin1(hash) + QStringLiteral(".json");
}

void NetClient::fail(const Job &job, const QString &error)
{
    QTimer::singleShot(0, this, [this, job, error]() {
        deliver(job, error, QByteArray(), QDateTime(), false, false, 0);
    });
}

void NetClient::getJson(const QString &url, const QVariantMap &headers,
                        int ttlSeconds, const QJSValue &callback)
{
    Job job;
    job.url = QUrl(url, QUrl::StrictMode);
    job.ttl = ttlSeconds;
    job.callback = callback;
    job.candidateKey = false;
    job.generation = m_generation;

    if (!job.url.isValid() || job.url.scheme() != QLatin1String("https")
            || !hostAllowed(job.url.host()) || !job.url.userInfo().isEmpty()
            || (job.url.port() != -1 && job.url.port() != 443)) {
        qWarning("NetClient: blocked request to a non-allowed URL");
        fail(job, tr("Dirección no permitida"));
        return;
    }

    const KeyBinding *binding = bindingForHost(job.url.host());
    for (auto it = headers.constBegin(); it != headers.constEnd(); ++it) {
        const QString name = it.key();
        const QString value = it.value().toString();
        if (name.compare(QLatin1String("Accept"), Qt::CaseInsensitive) == 0) {
            job.headers.append(qMakePair(QByteArray("Accept"), value.toLatin1()));
        } else if (isKeyHeader(name)) {
            // A key typed by the user, only towards the host it belongs to.
            if (binding && name.compare(QLatin1String(binding->header), Qt::CaseInsensitive) == 0
                    && !value.isEmpty()) {
                job.headers.append(qMakePair(QByteArray(binding->header), value.toLatin1()));
                job.candidateKey = true;
            }
        }
        // Any other header is ignored.
    }

    const QString path = cachePath(job.url);
    QFileInfo fi(path);
    if (!job.candidateKey && ttlSeconds > 0 && fi.exists()
            && fi.lastModified().secsTo(QDateTime::currentDateTime()) < ttlSeconds) {
        QFile f(path);
        if (f.open(QIODevice::ReadOnly)) {
            const QByteArray body = f.readAll();
            const QDateTime fetched = fi.lastModified();
            QTimer::singleShot(0, this, [this, job, body, fetched]() {
                deliver(job, QString(), body, fetched, true, false, 200);
            });
            return;
        }
    }

    const QString host = job.url.host();
    if (m_minIntervalMs.contains(host)) {
        m_queues[host].enqueue(job);
        pump(host);
    } else {
        start(job);
    }
}

void NetClient::pump(const QString &host)
{
    QQueue<Job> &queue = m_queues[host];
    if (queue.isEmpty() || m_timerPending.contains(host))
        return;

    const qint64 now = QDateTime::currentMSecsSinceEpoch();
    const qint64 wait = m_lastStart.value(host, 0) + m_minIntervalMs.value(host) - now;
    if (wait > 0) {
        m_timerPending.insert(host);
        QTimer::singleShot(int(wait), this, [this, host]() {
            m_timerPending.remove(host);
            pump(host);
        });
        return;
    }

    m_lastStart.insert(host, now);
    start(queue.dequeue());
    if (!queue.isEmpty())
        pump(host);
}

void NetClient::start(const Job &job)
{
    QNetworkRequest req(job.url);
    req.setRawHeader("User-Agent", "harbour-sportsfish/" APP_VERSION " (Sailfish OS; no tracking)");
    req.setRawHeader("Accept", "application/json");
    // Redirects are deliberately NOT followed (no FollowRedirectsAttribute).
    for (const auto &h : job.headers)
        req.setRawHeader(h.first, h.second);

    if (!job.candidateKey) {
        if (const KeyBinding *b = bindingForHost(job.url.host())) {
            const QString key = m_keys->value(QLatin1String(b->keyName));
            if (!key.isEmpty())
                req.setRawHeader(b->header, key.toLatin1());
        }
    }

    QNetworkReply *reply = m_nam.get(req);

    QTimer *timeout = new QTimer(reply);
    timeout->setSingleShot(true);
    connect(timeout, &QTimer::timeout, reply, &QNetworkReply::abort);
    timeout->start(kTimeoutMs);

    connect(reply, &QNetworkReply::downloadProgress, reply, [reply](qint64 received, qint64) {
        if (received > kMaxResponseBytes)
            reply->abort();
    });

    connect(reply, &QNetworkReply::finished, this, [this, reply, job]() {
        reply->deleteLater();
        const int status = reply->attribute(QNetworkRequest::HttpStatusCodeAttribute).toInt();
        const QByteArray body = reply->bytesAvailable() <= kMaxResponseBytes
                                ? reply->readAll() : QByteArray();
        const QString path = cachePath(job.url);

        QString error;
        if (reply->error() != QNetworkReply::NoError || status >= 300 || body.isEmpty()) {
            error = reply->error() != QNetworkReply::NoError ? reply->errorString()
                                                             : tr("Respuesta inesperada");
            // Many APIs return {"message": "..."} on errors.
            const QJsonDocument doc = QJsonDocument::fromJson(body);
            if (doc.isObject() && doc.object().value(QStringLiteral("message")).isString())
                error = doc.object().value(QStringLiteral("message")).toString().left(200);
            if (status > 0)
                error = QStringLiteral("HTTP %1: %2").arg(status).arg(error);
        } else {
            QJsonParseError perr;
            const QJsonDocument doc = QJsonDocument::fromJson(body, &perr);
            if (perr.error != QJsonParseError::NoError) {
                error = tr("Respuesta no válida (%1)").arg(perr.errorString());
            } else {
                // API-Football reports errors with HTTP 200 and a non-empty
                // "errors" member. Deliver them, but never cache them.
                const QString apiError = embeddedErrors(doc);
                if (!apiError.isEmpty()) {
                    deliver(job, apiError, body, QDateTime::currentDateTime(), false, false, status);
                    return;
                }
            }
        }

        if (error.isEmpty()) {
            if (!job.candidateKey) {
                QFile f(path);
                if (f.open(QIODevice::WriteOnly | QIODevice::Truncate)) {
                    f.setPermissions(QFileDevice::ReadOwner | QFileDevice::WriteOwner);
                    f.write(body);
                }
            }
            deliver(job, QString(), body, QDateTime::currentDateTime(), false, false, status);
            return;
        }

        // Network or server failure: fall back to the last cached copy.
        QFile f(path);
        if (!job.candidateKey && f.open(QIODevice::ReadOnly)) {
            const QByteArray cached = f.readAll();
            deliver(job, error, cached, QFileInfo(path).lastModified(), true, true, status);
        } else {
            deliver(job, error, QByteArray(), QDateTime(), false, false, status);
        }
    });
}

QString NetClient::embeddedErrors(const QJsonDocument &doc)
{
    if (!doc.isObject())
        return QString();
    const QJsonValue errors = doc.object().value(QStringLiteral("errors"));
    QStringList messages;
    if (errors.isObject()) {
        const QJsonObject obj = errors.toObject();
        for (auto it = obj.constBegin(); it != obj.constEnd(); ++it)
            messages << it.value().toString();
    } else if (errors.isArray()) {
        for (const QJsonValue &v : errors.toArray())
            messages << (v.isString() ? v.toString()
                                      : QString::fromUtf8(QJsonDocument(v.toObject()).toJson(QJsonDocument::Compact)));
    }
    return messages.join(QStringLiteral("; ")).left(300);
}

void NetClient::deliver(Job job, const QString &error, const QByteArray &body,
                        const QDateTime &fetchedAt, bool fromCache, bool stale, int status)
{
    if (!job.callback.isCallable() || job.generation != m_generation)
        return;

    QJSValue res = m_engine->newObject();
    res.setProperty(QStringLiteral("error"),
                    error.isEmpty() ? QJSValue(QJSValue::NullValue) : QJSValue(error));

    const QJsonDocument doc = QJsonDocument::fromJson(body);
    QJSValue data(QJSValue::NullValue);
    if (doc.isObject())
        data = m_engine->toScriptValue(neutralise(doc.object()).toObject().toVariantMap());
    else if (doc.isArray())
        data = m_engine->toScriptValue(neutralise(doc.array()).toArray().toVariantList());
    res.setProperty(QStringLiteral("data"), data);

    QJSValue meta = m_engine->newObject();
    meta.setProperty(QStringLiteral("url"), job.url.toString());
    meta.setProperty(QStringLiteral("fetchedAt"),
                     fetchedAt.isValid() ? fetchedAt.toString(Qt::ISODate) : QString());
    meta.setProperty(QStringLiteral("fromCache"), fromCache);
    meta.setProperty(QStringLiteral("stale"), stale);
    meta.setProperty(QStringLiteral("status"), status);
    res.setProperty(QStringLiteral("meta"), meta);

    const QJSValue result = job.callback.call(QJSValueList() << res);
    if (result.isError())
        qWarning() << "NetClient callback error:" << result.toString();
}

void NetClient::cancelAll()
{
    ++m_generation;
    m_queues.clear();
}

void NetClient::clearCache()
{
    QDir(m_cacheDir).removeRecursively();
    QDir().mkpath(m_cacheDir);
    QFile::setPermissions(m_cacheDir, QFileDevice::ReadOwner | QFileDevice::WriteOwner
                                      | QFileDevice::ExeOwner);
}

double NetClient::cacheSizeBytes() const
{
    double total = 0;
    QDirIterator it(m_cacheDir, QDir::Files);
    while (it.hasNext()) {
        it.next();
        total += it.fileInfo().size();
    }
    return total;
}
