#ifndef LANGUAGE_H
#define LANGUAGE_H

#include <QObject>
#include <QString>

class QTranslator;

/*
 * Interface language. The source texts are Spanish; English comes from
 * translations/sportsfish-en.qm. "auto" picks Spanish when the phone is in
 * Spanish, Catalan, Galician or Basque, and English otherwise. The choice is
 * stored in the app's own config folder. apply() switches the running app:
 * Qt 5.6 cannot retranslate live bindings, so main.cpp reloads the interface.
 */
class Language : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString preference READ preference NOTIFY preferenceChanged)
    Q_PROPERTY(QString active READ active NOTIFY activeChanged)
    Q_PROPERTY(QString locale READ locale NOTIFY activeChanged)

public:
    explicit Language(QObject *parent = nullptr);

    QString preference() const { return m_preference; }   // auto | es | en
    QString active() const { return m_active; }           // es | en
    QString locale() const;                                // es_ES | en_GB, for dates

    Q_INVOKABLE void setPreference(const QString &value);
    /* Language a preference would give on this phone: es | en. */
    Q_INVOKABLE QString resolve(const QString &preference) const;
    /* Switches to the stored preference now; the interface is rebuilt. */
    Q_INVOKABLE void apply();

    /* Installs the translator for the active language. Call before loading QML. */
    void install();

    /* Set by apply(); the main page reads it once to reopen Settings. */
    Q_INVOKABLE bool takeReturnToSettings();

signals:
    void preferenceChanged();
    void activeChanged();
    void reloadRequested();

private:
    static QString settingsFile();
    QString m_preference;
    QString m_active;
    QTranslator *m_translator = nullptr;
    bool m_returnToSettings = false;
};

#endif
