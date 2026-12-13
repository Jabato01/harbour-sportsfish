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

    if (m_preference != QLatin1String("auto")) {
        m_active = m_preference;
    } else {
        switch (QLocale::system().language()) {
        case QLocale::Spanish: case QLocale::Catalan: case QLocale::Galician: case QLocale::Basque:
            m_active = QStringLiteral("es");
            break;
        default:
            m_active = QStringLiteral("en");
        }
    }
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
    if (m_active == QLatin1String("es"))
        return;   // source texts are Spanish
    QTranslator *t = new QTranslator(QCoreApplication::instance());
    if (t->load(QStringLiteral("sportsfish-") + m_active,
                SailfishApp::pathTo(QStringLiteral("translations")).toLocalFile()))
        QCoreApplication::installTranslator(t);
    else
        delete t;
}
