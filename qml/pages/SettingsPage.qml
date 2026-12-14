import QtQuick 2.0
import Sailfish.Silica 1.0
import "../components"
import "../js/api.js" as Api

Page {
    id: page
    allowedOrientations: Orientation.All

    property double cacheBytes: Net.cacheSizeBytes()

    function forgetAndRestart() {
        Api.forgetKeys()
        var main = pageStack.find(function (p) { return p.isMainPage === true })
        pageStack.replaceAbove(main, Qt.resolvedUrl("WelcomePage.qml"))
    }

    RemorsePopup { id: remorse }

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        PullDownMenu {
            MenuItem {
                text: qsTr("Borrar claves y repetir configuración")
                onClicked: remorse.execute(qsTr("Borrando claves"), page.forgetAndRestart)
            }
        }

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingMedium

            PageHeader { title: qsTr("Ajustes") }

            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: qsTr("Las claves son tuyas: se guardan cifradas solo en este teléfono, solo se "
                         + "envían al servicio al que pertenecen y ni la propia app puede mostrarlas. Para borrarlas todas y volver a ver las "
                         + "instrucciones iniciales, desliza hacia abajo.")
            }

            KeySetup {
                title: "football-data.org"
                description: qsTr("Resultados y clasificaciones completas de las grandes ligas y la Champions.")
                warning: qsTr("Plan gratuito: máximo 10 consultas por minuto.")
                registerUrl: "https://www.football-data.org/client/register"
                hasKey: Api.hasFd()
                checkFunction: Api.checkFdKey
            }

            KeySetup {
                title: "API-Football"
                description: qsTr("Resultados diarios de Hypermotion, Federación, Europa League y otras "
                                 + "ligas; plantillas completas y entrenadores.")
                warning: !Api.hasAf() || Api.afFree()
                         ? qsTr("Plan gratuito: 100 consultas al día, partidos solo de ayer, hoy y mañana, "
                              + "y sin clasificaciones de la temporada en curso.")
                         : qsTr("Plan detectado: %1. Se muestran también las clasificaciones.").arg(Api.afPlan())
                registerUrl: "https://dashboard.api-football.com/register"
                hasKey: Api.hasAf()
                checkFunction: Api.checkAfKey
            }

            SectionHeader { text: qsTr("Idioma") }
            ComboBox {
                id: languageBox
                width: parent.width
                label: qsTr("Idioma de la app")
                property var values: ["auto", "es", "en"]
                currentIndex: Math.max(0, values.indexOf(AppLanguage.preference))
                menu: ContextMenu {
                    MenuItem { text: qsTr("Automático (el del teléfono)") }
                    MenuItem { text: "Español" }
                    MenuItem { text: "English" }
                }
                onCurrentIndexChanged: AppLanguage.setPreference(values[currentIndex])
            }
            Button {
                id: applyLanguage
                anchors.horizontalCenter: parent.horizontalCenter
                // Only when the choice would change the language on screen.
                visible: AppLanguage.resolve(AppLanguage.preference) !== AppLanguage.active
                text: AppLanguage.resolve(AppLanguage.preference) === "en" ? "Apply language"
                                                                            : "Aplicar idioma"
                onClicked: AppLanguage.apply()
            }

            SectionHeader { text: qsTr("Datos guardados") }
            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryHighlightColor
                text: qsTr("Las respuestas se guardan en caché para ahorrar datos y consultas, y para "
                         + "poder consultarlas sin conexión. Tamaño actual: %1 MB")
                      .arg((page.cacheBytes / 1048576).toFixed(1))
            }
            Button {
                anchors.horizontalCenter: parent.horizontalCenter
                text: qsTr("Vaciar caché")
                onClicked: { Net.clearCache(); page.cacheBytes = Net.cacheSizeBytes() }
            }
        }
        VerticalScrollDecorator { }
    }
}
