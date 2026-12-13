import QtQuick 2.0
import Sailfish.Silica 1.0
import "../js/safe.js" as Safe

Page {
    id: page
    allowedOrientations: Orientation.All

    property var sources: [
        { name: "football-data.org", url: "https://www.football-data.org",
          text: qsTr("Resultados, clasificaciones, plantillas, cuerpo técnico y estadio de las "
                   + "principales ligas y la Champions. Requiere clave personal gratuita (opcional).") },
        { name: "API-Football (API-SPORTS)", url: "https://www.api-football.com",
          text: qsTr("Resultados diarios de Hypermotion, Primera y Segunda Federación, Europa League "
                   + "y otras ligas; plantillas y entrenadores. Requiere clave personal (opcional). "
                   + "Con el plan gratuito no hay clasificaciones de la temporada en curso.") },
        { name: "TheSportsDB", url: "https://www.thesportsdb.com",
          text: qsTr("Base de datos colaborativa, sin registro. Alternativa cuando no hay claves; "
                   + "su versión gratuita limita las clasificaciones a 5 equipos.") },
        { name: "Wikidata", url: "https://www.wikidata.org",
          text: qsTr("Datos abiertos (CC0) de estadios, directiva y cifras económicas, con el año al "
                   + "que corresponden. Cada ficha enlaza a las referencias originales, normalmente "
                   + "las cuentas anuales del club.") },
        { name: "OpenStreetMap", url: "https://www.openstreetmap.org",
          text: qsTr("Solo se abre en el navegador si pulsas «Ver en OpenStreetMap».") }
    ]

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        Column {
            id: column
            width: parent.width
            spacing: Theme.paddingSmall

            PageHeader { title: qsTr("Fuentes y privacidad") }

            SectionHeader { text: qsTr("Aviso") }
            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                text: qsTr("App no oficial, personal y sin ánimo de lucro. No tiene ninguna licencia ni "
                         + "vinculación con LaLiga, la RFEF, la UEFA, ningún club ni los proveedores de "
                         + "datos. Los nombres y escudos pertenecen a sus titulares. Se ofrece sin "
                         + "garantía. Hecha con Claude Code. Licencia MIT: puedes redistribuirla y "
                         + "modificarla citando su origen.")
            }
            BackgroundItem {
                width: parent.width
                onClicked: Qt.openUrlExternally("https://github.com/Jabato01/harbour-sportsfish")
                Label {
                    anchors.centerIn: parent
                    text: qsTr("Código, aviso legal e incidencias en GitHub")
                    color: parent.highlighted ? Theme.highlightColor : Theme.primaryColor
                }
            }

            SectionHeader { text: qsTr("Privacidad") }
            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                text: qsTr("SportsFish no tiene telemetría, métricas, anuncios ni cuentas. Los favoritos "
                         + "y ajustes se guardan solo en este dispositivo y las claves, cifradas. La app "
                         + "únicamente se conecta por https a las fuentes de datos listadas abajo, sin "
                         + "enviar identificadores.")
            }

            SectionHeader { text: qsTr("Origen de los datos") }
            Repeater {
                model: page.sources
                BackgroundItem {
                    width: column.width
                    height: col.height + 2 * Theme.paddingMedium
                    onClicked: Qt.openUrlExternally(Safe.link(modelData.url))
                    Column {
                        id: col
                        x: Theme.horizontalPageMargin
                        width: parent.width - 2 * x
                        anchors.verticalCenter: parent.verticalCenter
                        Label {
                            text: modelData.name
                            color: Theme.highlightColor
                        }
                        Label {
                            width: parent.width
                            wrapMode: Text.Wrap
                            font.pixelSize: Theme.fontSizeExtraSmall
                            color: Theme.secondaryColor
                            text: modelData.text
                        }
                    }
                }
            }

            Label {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeExtraSmall
                color: Theme.secondaryColor
                text: qsTr("Versión %1").arg(APP_VERSION)
            }
        }
        VerticalScrollDecorator { }
    }
}
