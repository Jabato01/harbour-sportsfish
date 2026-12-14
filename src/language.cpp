#include "language.h"

#include <QCoreApplication>
#include <QDir>
#include <QLocale>
#include <QSettings>
#include <QStandardPaths>
#include <QTranslator>
#include <sailfishapp.h>

static const char kKey[] = "language";

Language::Language(QObject *parent) : QObject(parent)
{
    QSettings s(settingsFile(), QSettings::IniFormat);
    m_preference = s.value(QLatin1String(kKey), QStringLiteral("auto")).toString();
    if (m_preference != QLatin1String("es") && m_preference != QLatin1String("en"))
        m_preference = QStringLiteral("auto");

    m_active = resolve(m_preference);
}

QString Language::resolve(const QString &preference) const
{
    if (preference == QLatin1String("es") || preference == QLatin1String("en"))
        return preference;
    switch (QLocale::system().language()) {
    case QLocale::Spanish: case QLocale::Catalan: case QLocale::Galician: case QLocale::Basque:
        return QStringLiteral("es");
    default:
        return QStringLiteral("en");
    }
}

void Language::apply()
{
    const QString next = resolve(m_preference);
    if (next == m_active)
        return;
    m_active = next;
    m_returnToSettings = true;
    // Queued: the QML that called us is about to be destroyed.
    QMetaObject::invokeMethod(this, "reloadRequested", Qt::QueuedConnection);
}

bool Language::takeReturnToSettings()
{
    const bool r = m_returnToSettings;
    m_returnToSettings = false;
    return r;
}

QString Language::settingsFile()
{
    // ~/.config/harbour-sportsfish/harbour-sportsfish/ is the folder Sailjail allows.
    const QString dir = QStandardPaths::writableLocation(QStandardPaths::AppConfigLocation);
    QDir().mkpath(dir);
    return dir + QStringLiteral("/settings.ini");
}

QString Language::locale() const
{
    return m_active == QLatin1String("es") ? QStringLiteral("es_ES") : QStringLiteral("en_GB");
}

void Language::setPreference(const QString &value)
{
    const QString v = (value == QLatin1String("es") || value == QLatin1String("en")) ? value
                                                                                       : QStringLiteral("auto");
    if (v == m_preference)
        return;
    QSettings s(settingsFile(), QSettings::IniFormat);
    s.setValue(QLatin1String(kKey), v);
    m_preference = v;
    emit preferenceChanged();
}

void Language::install()
{
    QLocale::setDefault(QLocale(locale()));
    if (m_translator) {
        QCoreApplication::removeTranslator(m_translator);
        delete m_translator;
        m_translator = nullptr;
    }
    emit activeChanged();
    if (m_active == QLatin1String("es"))
        return;   // source texts are Spanish
    QTranslator *t = new QTranslator(this);
    if (t->load(QStringLiteral("sportsfish-") + m_active,
                SailfishApp::pathTo(QStringLiteral("translations")).toLocalFile())) {
        QCoreApplication::installTranslator(t);
        m_translator = t;
    } else {
        delete t;
    }
}
