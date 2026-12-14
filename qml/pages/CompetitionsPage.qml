import QtQuick 2.0
import Sailfish.Silica 1.0
import "../js/api.js" as Api
import "../js/storage.js" as Storage
import "../js/competitions.js" as Comps

Page {
    id: page
    allowedOrientations: Orientation.All

    // Lets other pages find the root page (see SettingsPage).
    readonly property bool isMainPage: true

    function reload() {
        listModel.clear()
        Storage.favorites().forEach(function (f) {
            var comp = f.kind === "competition" ? Comps.byKey(f.key) : null
            if (f.kind === "competition" && !comp) return
            listModel.append({
                grp: qsTr("Favoritos"), kind: f.kind, key: f.key, title: f.name,
                subtitle: f.kind === "team" ? qsTr("Equipo") : comp.country,
                payload: JSON.stringify(f.kind === "team" ? f.data : comp)
            })
        })
        Comps.LIST.forEach(function (c) {
            listModel.append({
                grp: Comps.groupName(c.group), kind: "competition", key: c.key, title: c.name,
                subtitle: c.country + " · " + Api.providerName(c), payload: JSON.stringify(c)
            })
        })
    }

    Component.onCompleted: {
        Storage.init()
        Api.init(Net, ApiKeys, AppLanguage.active)
        reload()
        if (!Api.setupDone())
            welcomeTimer.start()
        else if (AppLanguage.takeReturnToSettings())
            settingsTimer.start()   // the interface was rebuilt by "Aplicar idioma"
    }

    // Pushing during the initial page construction is not allowed: defer it.
    Timer {
        id: welcomeTimer
        interval: 0
        onTriggered: pageStack.push(Qt.resolvedUrl("WelcomePage.qml"), {}, PageStackAction.Immediate)
    }
    Timer {
        id: settingsTimer
        interval: 0
        onTriggered: pageStack.push(Qt.resolvedUrl("SettingsPage.qml"), {}, PageStackAction.Immediate)
    }
    onStatusChanged: if (status === PageStatus.Activating) reload()

    // Rebuild the list after a context menu has closed.
    Timer { id: reloadTimer; interval: 300; onTriggered: page.reload() }

    ListModel { id: listModel }

    SilicaListView {
        id: view
        anchors.fill: parent
        model: listModel

        header: PageHeader {
            title: "SportsFish"
            description: qsTr("Resultados sin rastreo")
        }

        PullDownMenu {
            MenuItem {
                text: qsTr("Fuentes y privacidad")
                onClicked: pageStack.push(Qt.resolvedUrl("SourcesPage.qml"))
            }
            MenuItem {
                text: qsTr("Ajustes")
                onClicked: pageStack.push(Qt.resolvedUrl("SettingsPage.qml"))
            }
        }

        section.property: "grp"
        section.delegate: SectionHeader { text: section }

        delegate: ListItem {
            id: item
            contentHeight: Theme.itemSizeMedium

            Column {
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                anchors.verticalCenter: parent.verticalCenter
                Label {
                    width: parent.width
                    text: model.title
                    truncationMode: TruncationMode.Fade
                    color: item.highlighted ? Theme.highlightColor : Theme.primaryColor
                }
                Label {
                    width: parent.width
                    text: model.subtitle
                    truncationMode: TruncationMode.Fade
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: item.highlighted ? Theme.secondaryHighlightColor : Theme.secondaryColor
                }
            }

            menu: ContextMenu {
                MenuItem {
                    text: Storage.isFavorite(model.kind, model.key)
                          ? qsTr("Quitar de favoritos") : qsTr("Añadir a favoritos")
                    onClicked: {
                        Storage.toggleFavorite(model.kind, model.key, model.title, JSON.parse(model.payload))
                        reloadTimer.restart()
                    }
                }
            }

            onClicked: {
                var d = JSON.parse(model.payload)
                if (model.kind === "team")
                    pageStack.push(Qt.resolvedUrl("TeamPage.qml"), { teamRef: d })
                else
                    pageStack.push(Qt.resolvedUrl("CompetitionPage.qml"), { comp: d })
            }
        }

        VerticalScrollDecorator { }
    }
}
