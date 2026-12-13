import QtQuick 2.0
import Sailfish.Silica 1.0

CoverBackground {
    Column {
        anchors.centerIn: parent
        width: parent.width - 2 * Theme.paddingLarge
        spacing: Theme.paddingMedium

        Image {
            anchors.horizontalCenter: parent.horizontalCenter
            source: "/usr/share/icons/hicolor/128x128/apps/harbour-sportsfish.png"
            width: Theme.iconSizeLarge
            height: width
        }
        Label {
            anchors.horizontalCenter: parent.horizontalCenter
            text: "SportsFish"
            color: Theme.highlightColor
        }
    }
}
