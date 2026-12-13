import QtQuick 2.0
import Sailfish.Silica 1.0
import "../components"
import "../js/api.js" as Api

/*
 * First-run assistant. Shown on first start and after "Borrar claves" in
 * Settings. The app has no accounts: each user registers with the data
 * providers and pastes their own free keys here.
 */
Page {
    id: page
    allowedOrientations: Orientation.All
    backNavigation: false

    property bool hasFd: Api.hasFd()
    property bool hasAf: Api.hasAf()

    signal finished()

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge * 2

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: qsTr("Bienvenido a SportsFish") }

            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                text: qsTr("SportsFish no tiene cuentas, anuncios ni telemetría. Los resultados vienen "
                         + "de servicios de datos externos que piden a cada persona una clave personal "
                         + "gratuita. Regístrate en ellos, copia tu clave y pégala aquí.")
            }
            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: (Api.keysPersistent()
                       ? qsTr("Las claves se guardan cifradas solo en este teléfono y solo se envían al "
                            + "servicio al que pertenecen.")
                       : qsTr("El almacén cifrado de Sailfish no está disponible: las claves solo se "
                            + "recordarán hasta que cierres la app."))
                      + " " + qsTr("Ambas son opcionales y puedes cambiarlas en Ajustes.")
            }

            KeySetup {
                title: "football-data.org"
                description: qsTr("Recomendada. Gratis: resultados y clasificaciones completas de LaLiga, "
                                 + "Premier League, Bundesliga, Serie A, Ligue 1, Eredivisie, Liga Portugal "
                                 + "y Champions League.")
                warning: qsTr("Plan gratuito: máximo 10 consultas por minuto. La clave llega por correo "
                            + "tras registrarte.")
                registerUrl: "https://www.football-data.org/client/register"
                hasKey: Api.hasFd()
                checkFunction: Api.checkFdKey
                onKeyAccepted: page.hasFd = true
            }

            KeySetup {
                title: "API-Football"
                description: qsTr("Gratis: resultados del día de LaLiga Hypermotion, Primera y Segunda "
                                 + "Federación, Europa League y el resto de ligas europeas, además de "
                                 + "plantillas completas y entrenadores.")
                warning: qsTr("Es un plan gratuito (free tier) y la app mostrará únicamente lo que ese "
                            + "plan permite: 100 consultas al día, partidos solo de ayer, hoy y mañana, "
                            + "y SIN clasificaciones de la temporada en curso para las "
                            + "competiciones que solo cubre este servicio. Si en el futuro tienes un "
                            + "plan de pago, la app lo detecta y muestra también las clasificaciones.")
                registerUrl: "https://dashboard.api-football.com/register"
                hasKey: Api.hasAf()
                checkFunction: Api.checkAfKey
                onKeyAccepted: page.hasAf = true
            }

            SectionHeader { text: qsTr("Listo") }
            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryHighlightColor
                text: page.hasFd && page.hasAf
                      ? qsTr("Con las dos claves tendrás la mejor cobertura gratuita.")
                      : page.hasFd || page.hasAf
                        ? qsTr("Puedes añadir la otra clave más tarde en Ajustes.")
                        : qsTr("Sin claves solo verás los datos limitados de TheSportsDB "
                             + "(clasificaciones de 5 equipos) y nada de Primera o Segunda Federación.")
            }
            Button {
                anchors.horizontalCenter: parent.horizontalCenter
                text: page.hasFd || page.hasAf ? qsTr("Empezar") : qsTr("Continuar sin claves")
                onClicked: {
                    Api.setSetupDone(true)
                    page.finished()
                    pageStack.pop()
                }
            }
        }
        VerticalScrollDecorator { }
    }
}
