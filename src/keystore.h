#ifndef KEYSTORE_H
#define KEYSTORE_H

#include <QHash>
#include <QObject>
#include <QString>

namespace Sailfish { namespace Secrets { class SecretManager; } }

/*
 * The user's API keys live in Sailfish Secrets: an encrypted collection that
 * only this app can open (OwnerOnlyMode), unlocked by the device lock.
 *
 * QML can only ask whether a key exists, set it or remove it; it can never
 * read a stored key back. NetClient reads keys here and attaches each one
 * only to the host it belongs to.
 *
 * If the secrets service is unavailable, keys are kept in memory only for
 * the current session (`persistent` is false) — never in a plain file.
 */
class KeyStore : public QObject
{
    Q_OBJECT
    Q_PROPERTY(bool persistent READ persistent CONSTANT)
public:
    explicit KeyStore(QObject *parent = nullptr);

    bool persistent() const { return m_available; }

    Q_INVOKABLE bool has(const QString &name);
    Q_INVOKABLE bool set(const QString &name, const QString &value);   // empty value removes
    Q_INVOKABLE void clearAll();

    // C++ only.
    QString value(const QString &name);

signals:
    void changed(const QString &name);

private:
    static bool validName(const QString &name);
    bool ensureCollection();
    QByteArray read(const QString &name);
    bool store(const QString &name, const QByteArray &data);
    void remove(const QString &name);

    Sailfish::Secrets::SecretManager *m_manager;
    bool m_available;
    QHash<QString, QString> m_cache;   // loaded values ("" = known absent)
};

#endif // KEYSTORE_H
