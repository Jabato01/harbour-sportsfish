import QtQuick 2.0
import Sailfish.Silica 1.0
import "../components"
import "../js/api.js" as Api
import "../js/storage.js" as Storage
import "../js/safe.js" as Safe

Page {
    id: page
    allowedOrientations: Orientation.All

    property var teamRef            // { provider, id, name, fullName, crest }
    property var team: null
    property var teamSource: null
    property var club: null         // Wikidata info
    property var clubSource: null
    property bool loading: false
    property bool clubLoading: false
    property string error: ""
    property string clubError: ""
    readonly property string favKey: teamRef.provider + ":" + teamRef.id
    property bool favorite: Storage.isFavorite("team", favKey)

    function load() {
        loading = true
        error = ""
        Api.team(teamRef, function (err, t, src) {
            loading = false
            if (err) { error = err; return }
            team = t
            teamSource = src
            loadClub(t.name)
        })
    }

    function loadClub(name) {
        clubLoading = true
        clubError = ""
        Api.clubInfo(name, function (err, info, src) {
            clubLoading = false
            if (err) { clubError = err; return }
            club = info
            clubSource = src
        })
    }

    Component.onCompleted: load()

    SilicaFlickable {
        anchors.fill: parent
        contentHeight: column.height + Theme.paddingLarge

        PullDownMenu {
            busy: page.loading || page.clubLoading
            MenuItem {
                text: page.favorite ? qsTr("Quitar de favoritos") : qsTr("Añadir a favoritos")
                onClicked: page.favorite = Storage.toggleFavorite("team", page.favKey,
                                                                  page.team ? page.team.name : teamRef.name, teamRef)
            }
            MenuItem {
                text: qsTr("Actualizar")
                onClicked: page.load()
            }
        }

        Column {
            id: column
            width: parent.width

            PageHeader {
                title: page.team ? page.team.name : teamRef.name
                description: page.favorite ? qsTr("★ Favorito") : ""
            }

            Crest {
                anchors.horizontalCenter: parent.horizontalCenter
                width: Theme.itemSizeHuge
                url: page.team ? page.team.crest : (teamRef.crest || "")
            }

            Label {
                visible: page.error !== ""
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                color: Theme.errorColor
                text: page.error
            }

            // ---------- Club ----------
            SectionHeader { text: qsTr("Club"); visible: !!page.team }
            DetailItem { label: qsTr("Nombre"); value: page.team ? page.team.name : ""; visible: value !== "" }
            DetailItem { label: qsTr("Fundación"); value: page.team ? String(page.team.founded || "") : ""; visible: value !== "" }
            DetailItem { label: qsTr("Colores"); value: page.team ? page.team.colors : ""; visible: value !== "" }
            DetailItem { label: qsTr("Dirección"); value: page.team ? page.team.address : ""; visible: value !== "" }
            BackgroundItem {
                visible: !!(page.team && Safe.link(page.team.website))
                onClicked: Qt.openUrlExternally(Safe.link(page.team.website))
                Label {
                    anchors.centerIn: parent
                    text: qsTr("Web oficial del club")
                    color: parent.highlighted ? Theme.highlightColor : Theme.primaryColor
                }
            }
            SourceLabel { source: page.teamSource }

            // ---------- Cuerpo técnico ----------
            SectionHeader { text: qsTr("Cuerpo técnico"); visible: !!(page.team && page.team.staff.length) }
            Repeater {
                model: page.team ? page.team.staff : []
                DetailItem {
                    label: modelData.role
                    value: modelData.name + (modelData.nationality ? " (" + modelData.nationality + ")" : "")
                           + (modelData.until ? "\n" + qsTr("Contrato hasta %1").arg(modelData.until) : "")
                }
            }

            SourceLabel {
                source: page.team && page.team.staffSource !== page.teamSource ? page.team.staffSource : null
            }

            // ---------- Plantilla ----------
            SectionHeader { text: qsTr("Plantilla"); visible: !!page.team }
            BackgroundItem {
                visible: !!page.team
                enabled: !!(page.team && page.team.squad.length)
                onClicked: pageStack.push(Qt.resolvedUrl("SquadPage.qml"),
                                          { teamName: page.team.name, players: page.team.squad, source: page.team.squadSource })
                Label {
                    x: Theme.horizontalPageMargin
                    anchors.verticalCenter: parent.verticalCenter
                    text: page.team && page.team.squad.length
                          ? qsTr("Ver %n jugadores", "", page.team.squad.length)
                          : qsTr("Plantilla no disponible en esta fuente")
                    color: parent.highlighted ? Theme.highlightColor
                                              : parent.enabled ? Theme.primaryColor : Theme.secondaryColor
                }
            }

            // ---------- Estadio ----------
            SectionHeader { text: qsTr("Estadio") }
            DetailItem {
                label: qsTr("Estadio (%1)").arg(page.teamSource ? page.teamSource.name : "")
                value: page.team ? page.team.venue : ""
                visible: value !== ""
            }
            DetailItem {
                label: qsTr("Aforo (%1)").arg(page.teamSource ? page.teamSource.name : "")
                value: page.team && page.team.venueCapacity ? String(page.team.venueCapacity) : ""
                visible: value !== ""
            }
            Repeater {
                model: page.club ? page.club.venues : []
                Column {
                    width: column.width
                    DetailItem { label: qsTr("Estadio"); value: modelData.name }
                    DetailItem { label: qsTr("Aforo"); value: modelData.capacity; visible: value !== "" }
                    DetailItem { label: qsTr("Inauguración"); value: modelData.opened; visible: value !== "" }
                    DetailItem { label: qsTr("Ubicación"); value: modelData.city; visible: value !== "" }
                    BackgroundItem {
                        visible: Safe.coord(modelData.lat) !== "" && Safe.coord(modelData.lon) !== ""
                        onClicked: {
                            var lat = Safe.coord(modelData.lat), lon = Safe.coord(modelData.lon)
                            Qt.openUrlExternally("https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lon
                                                 + "#map=17/" + lat + "/" + lon)
                        }
                        Label {
                            anchors.centerIn: parent
                            text: qsTr("Ver en OpenStreetMap")
                            color: parent.highlighted ? Theme.highlightColor : Theme.primaryColor
                        }
                    }
                }
            }

            // ---------- Directiva y economía ----------
            SectionHeader { text: qsTr("Directiva y datos económicos") }
            DetailItem { label: qsTr("Presidencia"); value: page.club ? page.club.chairs.join(", ") : ""; visible: value !== "" }
            DetailItem { label: qsTr("Propiedad"); value: page.club ? page.club.owners.join(", ") : ""; visible: value !== "" }
            Repeater {
                model: page.club ? page.club.economics : []
                DetailItem {
                    label: modelData.label + (modelData.year ? " (" + modelData.year + ")" : "")
                    value: Api.formatAmount(modelData.amount, modelData.unit)
                }
            }
            Label {
                visible: !page.clubLoading && (page.clubError !== "" || (page.club && !page.club.economics.length))
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                wrapMode: Text.Wrap
                font.pixelSize: Theme.fontSizeSmall
                color: Theme.secondaryColor
                text: page.clubError !== "" ? page.clubError
                                            : qsTr("No hay datos económicos abiertos publicados para este club.")
            }
            BusyIndicator {
                anchors.horizontalCenter: parent.horizontalCenter
                running: page.clubLoading
                visible: running
                size: BusyIndicatorSize.Medium
            }
            BackgroundItem {
                visible: !!(page.club && Safe.link(page.club.article))
                onClicked: Qt.openUrlExternally(Safe.link(page.club.article))
                Label {
                    anchors.centerIn: parent
                    text: qsTr("Artículo en Wikipedia")
                    color: parent.highlighted ? Theme.highlightColor : Theme.primaryColor
                }
            }
            SourceLabel { source: page.clubSource }
        }

        VerticalScrollDecorator { }
    }

    BusyIndicator {
        anchors.centerIn: parent
        size: BusyIndicatorSize.Large
        running: page.loading
    }
}
