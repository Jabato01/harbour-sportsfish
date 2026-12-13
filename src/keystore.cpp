#include "keystore.h"

#include <QDebug>

#include <Secrets/createcollectionrequest.h>
#include <Secrets/deletesecretrequest.h>
#include <Secrets/result.h>
#include <Secrets/secret.h>
#include <Secrets/secretmanager.h>
#include <Secrets/storedsecretrequest.h>
#include <Secrets/storesecretrequest.h>

using namespace Sailfish::Secrets;

static const QString kCollection = QStringLiteral("harboursportsfish");

static Secret::Identifier identifierFor(const QString &name)
{
    return Secret::Identifier(name, kCollection, SecretManager::DefaultEncryptedStoragePluginName);
}

KeyStore::KeyStore(QObject *parent)
    : QObject(parent)
    , m_manager(new SecretManager(this))
    , m_available(false)
{
    m_available = ensureCollection();
}

bool KeyStore::validName(const QString &name)
{
    // Only the keys the app knows about.
    return name == QLatin1String("fdToken") || name == QLatin1String("afKey");
}

bool KeyStore::ensureCollection()
{
    CreateCollectionRequest req;
    req.setManager(m_manager);
    req.setCollectionName(kCollection);
    req.setCollectionLockType(CreateCollectionRequest::DeviceLock);
    req.setDeviceLockUnlockSemantic(SecretManager::DeviceLockKeepUnlocked);
    req.setAccessControlMode(SecretManager::OwnerOnlyMode);
    req.setUserInteractionMode(SecretManager::PreventInteraction);
    req.setStoragePluginName(SecretManager::DefaultEncryptedStoragePluginName);
    req.setEncryptionPluginName(SecretManager::DefaultEncryptedStoragePluginName);
    req.setAuthenticationPluginName(SecretManager::DefaultAuthenticationPluginName);
    req.startRequest();
    req.waitForFinished();
    const Result r = req.result();
    if (r.code() == Result::Succeeded || r.errorCode() == Result::CollectionAlreadyExistsError)
        return true;
    qWarning("Secrets unavailable (%d): %s", int(r.errorCode()), qPrintable(r.errorMessage()));
    return false;
}

QByteArray KeyStore::read(const QString &name)
{
    if (!m_available)
        return QByteArray();
    StoredSecretRequest req;
    req.setManager(m_manager);
    req.setIdentifier(identifierFor(name));
    req.setUserInteractionMode(SecretManager::PreventInteraction);
    req.startRequest();
    req.waitForFinished();
    if (req.result().code() != Result::Succeeded)
        return QByteArray();
    return req.secret().data();
}

void KeyStore::remove(const QString &name)
{
    if (!m_available)
        return;
    DeleteSecretRequest req;
    req.setManager(m_manager);
    req.setIdentifier(identifierFor(name));
    req.setUserInteractionMode(SecretManager::PreventInteraction);
    req.startRequest();
    req.waitForFinished();
}

bool KeyStore::store(const QString &name, const QByteArray &data)
{
    if (!m_available)
        return false;
    remove(name);   // a stored secret cannot be overwritten in place
    if (data.isEmpty())
        return true;
    Secret secret(identifierFor(name));
    secret.setType(Secret::TypeBlob);
    secret.setData(data);
    StoreSecretRequest req;
    req.setManager(m_manager);
    req.setSecretStorageType(StoreSecretRequest::CollectionSecret);
    req.setUserInteractionMode(SecretManager::PreventInteraction);
    req.setSecret(secret);
    req.startRequest();
    req.waitForFinished();
    if (req.result().code() != Result::Succeeded) {
        qWarning("Could not store secret %s: %s", qPrintable(name),
                 qPrintable(req.result().errorMessage()));
        return false;
    }
    return true;
}

QString KeyStore::value(const QString &name)
{
    if (!validName(name))
        return QString();
    if (!m_cache.contains(name))
        m_cache.insert(name, QString::fromUtf8(read(name)));
    return m_cache.value(name);
}

bool KeyStore::has(const QString &name)
{
    return !value(name).isEmpty();
}

bool KeyStore::set(const QString &name, const QString &value)
{
    if (!validName(name))
        return false;
    const QString v = value.trimmed();
    // Keys are short printable tokens; refuse anything else (e.g. header injection).
    for (const QChar c : v) {
        if (c.unicode() < 0x21 || c.unicode() > 0x7e)
            return false;
    }
    if (v.size() > 256)
        return false;
    m_cache.insert(name, v);
    const bool ok = store(name, v.toUtf8()) || !m_available;   // session-only when unavailable
    emit changed(name);
    return ok;
}

void KeyStore::clearAll()
{
    set(QStringLiteral("fdToken"), QString());
    set(QStringLiteral("afKey"), QString());
}
