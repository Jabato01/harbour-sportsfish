import QtQuick 2.0
import Sailfish.Silica 1.0
import "../components"
import "../js/api.js" as Api
import "../js/storage.js" as Storage

Page {
    id: page
    allowedOrientations: Orientation.All

    property var comp
    property string mode: Api.defaultMode(comp)     // "table" | "matches"
    property bool loading: false
    property string error: ""
    property var source: null
    property bool favorite: Storage.isFavorite("competition", comp.key)

    function statusText(m) {
        if (m.status === "live") return qsTr("En juego")
        if (m.status === "postponed") return qsTr("Aplazado")
        if (m.status === "finished") return qsTr("Final")
        if (Api.isResultPending(m)) return qsTr("Resultado pendiente")
        return Qt.formatTime(new Date(m.date), "HH:mm")
    }

    function load() {
        loading = true
        error = ""
        source = null
        rows.clear()
        var requested = mode
        if (mode === "table") {
            Api.standings(comp, function (err, groups, src) {
                if (requested !== page.mode) return
                loading = false
                if (err) { error = err; return }
                source = src
                groups.forEach(function (g) {
                    g.rows.forEach(function (r) {
                        rows.append({ kind: "table", grp: g.name, position: r.position || 0,
                                      teamName: r.team.name, crest: r.team.crest,
                                      played: r.played === null ? "" : String(r.played),
                                      gd: r.gd === null ? "" : (r.gd > 0 ? "+" : "") + r.gd,
                                      points: r.points === null ? "" : String(r.points),
                                      teamJson: JSON.stringify(r.team),
                                      homeName: "", awayName: "", homeCrest: "", awayCrest: "",
                                      score: "", info: "", homeJson: "", awayJson: "" })
                    })
                })
            })
        } else {
            Api.matches(comp, function (err, list, src, more) {
                if (requested !== page.mode) return
                loading = !!more
                if (err) { error = err; return }
                source = src
                // Partial results arrive progressively: rebuild the list each time.
                rows.clear()
                list.forEach(function (m) {
                    var d = new Date(m.date)
                    var played = m.status === "finished" || m.status === "live"
                    rows.append({ kind: "match", grp: d.toLocaleDateString(Qt.locale(AppLanguage.locale), "dddd d MMMM"),
                                  position: 0, teamName: "", crest: "", played: "", gd: "", points: "",
                                  teamJson: "",
                                  homeName: m.home.name, awayName: m.away.name,
                                  homeCrest: m.home.crest, awayCrest: m.away.crest,
                                  score: played && m.homeScore !== null ? m.homeScore + " - " + m.awayScore : "–",
                                  info: page.statusText(m) + (m.status === "live" && m.elapsed ? " " + m.elapsed + "'" : "")
                                        + (m.round ? " · " + m.round : ""),
                                  homeJson: JSON.stringify(m.home), awayJson: JSON.stringify(m.away) })
                })
            })
        }
    }

    Component.onCompleted: load()

    ListModel { id: rows }

    SilicaListView {
        id: view
        anchors.fill: parent
        model: rows

        PullDownMenu {
            busy: page.loading
            MenuItem {
                text: page.favorite ? qsTr("Quitar de favoritos") : qsTr("Añadir a favoritos")
                onClicked: page.favorite = Storage.toggleFavorite("competition", comp.key, comp.name, comp)
            }
            MenuItem {
                text: page.mode === "table" ? qsTr("Ver partidos") : qsTr("Ver clasificación")
                onClicked: { page.mode = page.mode === "table" ? "matches" : "table"; page.load() }
            }
            MenuItem {
                text: qsTr("Actualizar")
                onClicked: page.load()
            }
        }

        header: Column {
            width: view.width
            PageHeader {
                title: comp.name
                description: page.mode === "table" ? qsTr("Clasificación") : qsTr("Partidos · últimos y próximos días")
            }
            Item {
                visible: page.mode === "table" && rows.count > 0
                width: parent.width
                height: visible ? Theme.itemSizeExtraSmall / 1.5 : 0
                Row {
                    anchors.right: parent.right
                    anchors.rightMargin: Theme.horizontalPageMargin
                    Repeater {
                        model: [qsTr("PJ"), qsTr("DG"), qsTr("Pts")]
                        Label {
                            width: Theme.itemSizeExtraSmall * 0.8
                            horizontalAlignment: Text.AlignRight
                            text: modelData
                            font.pixelSize: Theme.fontSizeExtraSmall
                            color: Theme.secondaryHighlightColor
                        }
                    }
                }
            }
        }

        section.property: "grp"
        section.delegate: SectionHeader { text: section; visible: text !== "" }

        delegate: ListItem {
            id: item
            contentHeight: model.kind === "match" ? Theme.itemSizeMedium : Theme.itemSizeSmall

            // --- standings row ---
            Row {
                visible: model.kind === "table"
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                height: parent.height
                spacing: Theme.paddingSmall

                Label {
                    width: Theme.itemSizeExtraSmall * 0.6
                    anchors.verticalCenter: parent.verticalCenter
                    horizontalAlignment: Text.AlignRight
                    text: model.position
                    color: Theme.secondaryColor
                }
                Crest {
                    anchors.verticalCenter: parent.verticalCenter
                    url: model.crest
                }
                Label {
                    width: parent.width - 3.8 * Theme.itemSizeExtraSmall - 3 * parent.spacing
                    anchors.verticalCenter: parent.verticalCenter
                    text: model.teamName
                    truncationMode: TruncationMode.Fade
                    color: item.highlighted ? Theme.highlightColor : Theme.primaryColor
                }
                Label {
                    width: Theme.itemSizeExtraSmall * 0.8
                    anchors.verticalCenter: parent.verticalCenter
                    horizontalAlignment: Text.AlignRight
                    text: model.played
                }
                Label {
                    width: Theme.itemSizeExtraSmall * 0.8
                    anchors.verticalCenter: parent.verticalCenter
                    horizontalAlignment: Text.AlignRight
                    text: model.gd
                }
                Label {
                    width: Theme.itemSizeExtraSmall * 0.8
                    anchors.verticalCenter: parent.verticalCenter
                    horizontalAlignment: Text.AlignRight
                    text: model.points
                    font.bold: true
                }
            }

            // --- match row ---
            Column {
                visible: model.kind === "match"
                x: Theme.horizontalPageMargin
                width: parent.width - 2 * x
                anchors.verticalCenter: parent.verticalCenter

                Row {
                    width: parent.width
                    spacing: Theme.paddingSmall
                    Label {
                        width: (parent.width - scoreLabel.width - 2 * crestA.width - 4 * parent.spacing) / 2
                        horizontalAlignment: Text.AlignRight
                        text: model.homeName
                        truncationMode: TruncationMode.Fade
                    }
                    Crest { id: crestA; url: model.homeCrest }
                    Label {
                        id: scoreLabel
                        width: Theme.itemSizeSmall * 1.2
                        horizontalAlignment: Text.AlignHCenter
                        text: model.score
                        font.bold: true
                        color: Theme.highlightColor
                    }
                    Crest { url: model.awayCrest }
                    Label {
                        width: (parent.width - scoreLabel.width - 2 * crestA.width - 4 * parent.spacing) / 2
                        text: model.awayName
                        truncationMode: TruncationMode.Fade
                    }
                }
                Label {
                    width: parent.width
                    horizontalAlignment: Text.AlignHCenter
                    text: model.info
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                }
            }

            menu: model.kind === "match" ? matchMenu : null
            onClicked: {
                if (model.kind === "table")
                    pageStack.push(Qt.resolvedUrl("TeamPage.qml"), { teamRef: JSON.parse(model.teamJson) })
                else
                    openMenu()
            }

            Component {
                id: matchMenu
                ContextMenu {
                    MenuItem {
                        text: model.homeName
                        onClicked: pageStack.push(Qt.resolvedUrl("TeamPage.qml"), { teamRef: JSON.parse(model.homeJson) })
                    }
                    MenuItem {
                        text: model.awayName
                        onClicked: pageStack.push(Qt.resolvedUrl("TeamPage.qml"), { teamRef: JSON.parse(model.awayJson) })
                    }
                }
            }
        }

        footer: SourceLabel { source: page.source }

        ViewPlaceholder {
            enabled: !page.loading && rows.count === 0
            text: page.error ? qsTr("No se pudieron cargar los datos") : qsTr("Sin datos")
            hintText: page.error
        }

        VerticalScrollDecorator { }
    }

    BusyIndicator {
        anchors.centerIn: parent
        size: BusyIndicatorSize.Large
        running: page.loading && rows.count === 0
    }
}
