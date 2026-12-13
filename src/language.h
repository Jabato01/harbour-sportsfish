#ifndef LANGUAGE_H
#define LANGUAGE_H

#include <QObject>
#include <QString>

/*
 * Interface language. The source texts are Spanish; English comes from
 * translations/sportsfish-en.qm. "auto" picks Spanish when the phone is in
 * Spanish, Catalan, Galician or Basque, and English otherwise. The choice is
 * stored in the app's own config folder and applies on the next start.
 */
class Language : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString preference READ preference NOTIFY preferenceChanged)
    Q_PROPERTY(QString active READ active CONSTANT)
    Q_PROPERTY(QString locale READ locale CONSTANT)

public:
    explicit Language(QObject *parent = nullptr);

    QString preference() const { return m_preference; }   // auto | es | en
    QString active() const { return m_active; }           // es | en
    QString locale() const;                                // es_ES | en_GB, for dates

    Q_INVOKABLE void setPreference(const QString &value);

    /* Installs the translator for the active language. Call before loading QML. */
    void install();

signals:
    void preferenceChanged();

private:
    static QString settingsFile();
    QString m_preference;
    QString m_active;
};

#endif
