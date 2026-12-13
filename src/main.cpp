#include <QtQuick>
#include <sailfishapp.h>

#include "keystore.h"
#include "language.h"
#include "netclient.h"

int main(int argc, char *argv[])
{
    QScopedPointer<QGuiApplication> app(SailfishApp::application(argc, argv));
    // Must match the [X-Sailjail] section of the .desktop file.
    app->setOrganizationName(QStringLiteral("harbour-sportsfish"));
    app->setApplicationName(QStringLiteral("harbour-sportsfish"));
    app->setApplicationVersion(QStringLiteral(APP_VERSION));

    // Before any QML or JS module is loaded, so that every qsTr() is translated.
    Language language;
    language.install();

    QScopedPointer<QQuickView> view(SailfishApp::createView());

    KeyStore keys;
    NetClient net(view->engine(), &keys);
    view->rootContext()->setContextProperty(QStringLiteral("ApiKeys"), &keys);
    view->rootContext()->setContextProperty(QStringLiteral("Net"), &net);
    view->rootContext()->setContextProperty(QStringLiteral("APP_VERSION"), QStringLiteral(APP_VERSION));
    view->rootContext()->setContextProperty(QStringLiteral("AppLanguage"), &language);

    view->setSource(SailfishApp::pathToMainQml());
    view->show();

    return app->exec();
}
