import QtQuick 2.0
import Sailfish.Silica 1.0
import "../components"
import "../js/api.js" as Api

Page {
    id: page
    allowedOrientations: Orientation.All

    property string teamName
    property var players: []
    property var source: null

    ListModel { id: squad }

    Component.onCompleted: {
        var sorted = players.slice().sort(function (a, b) {
            if (a.group !== b.group) return a.group - b.group
            return (Number(a.number) || 999) - (Number(b.number) || 999)
        })
        sorted.forEach(function (p) {
            squad.append({ grp: Api.POSITION_GROUPS[p.group], name: p.name, number: String(p.number || ""),
                           position: p.position, nationality: p.nationality,
                           age: String(p.age || Api.age(p.dateOfBirth)) })
        })
    }

    SilicaListView {
        id: view
        anchors.fill: parent
        model: squad

        header: PageHeader { title: qsTr("Plantilla"); description: page.teamName }
        section.property: "grp"
        section.delegate: SectionHeader { text: section }

        delegate: ListItem {
            contentHeight: Theme.itemSizeSmall
            Label {
                id: num
                x: Theme.horizontalPageMargin
                width: Theme.itemSizeExtraSmall * 0.8
                anchors.verticalCenter: parent.verticalCenter
                horizontalAlignment: Text.AlignRight
                text: model.number
                color: Theme.highlightColor
            }
            Column {
                anchors {
                    left: num.right; leftMargin: Theme.paddingLarge
                    right: parent.right; rightMargin: Theme.horizontalPageMargin
                    verticalCenter: parent.verticalCenter
                }
                Label { width: parent.width; text: model.name; truncationMode: TruncationMode.Fade }
                Label {
                    width: parent.width
                    truncationMode: TruncationMode.Fade
                    font.pixelSize: Theme.fontSizeExtraSmall
                    color: Theme.secondaryColor
                    text: [model.position, model.nationality,
                           model.age !== "" ? qsTr("%1 años").arg(model.age) : ""]
                          .filter(function (s) { return !!s }).join(" · ")
                }
            }
        }

        footer: SourceLabel { source: page.source }
        VerticalScrollDecorator { }
    }
}
