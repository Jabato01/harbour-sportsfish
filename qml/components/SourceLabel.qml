import QtQuick 2.0
import Sailfish.Silica 1.0
import "../js/safe.js" as Safe

/* Shows where a block of data comes from. Tap opens the source page. */
BackgroundItem {
    id: root
    property var source: null

    width: parent ? parent.width : 0
    height: source ? label.height + 2 * Theme.paddingMedium : 0
    visible: !!source
    enabled: !!(source && Safe.link(source.url))
    onClicked: Qt.openUrlExternally(Safe.link(source.url))

    function when(iso) {
        if (!iso) return ""
        return new Date(iso).toLocaleString(Qt.locale(AppLanguage.locale), "d MMM, HH:mm")
    }

    Label {
        id: label
        x: Theme.horizontalPageMargin
        width: parent.width - 2 * x
        anchors.verticalCenter: parent.verticalCenter
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: root.highlighted ? Theme.highlightColor : Theme.secondaryColor
        text: {
            if (!root.source) return ""
            var s = qsTr("Fuente: %1").arg(root.source.name)
            var t = root.when(root.source.fetchedAt)
            if (t) s += " · " + t
            if (root.source.stale) s += " · " + qsTr("sin conexión, datos guardados")
            else if (root.source.cached) s += " · " + qsTr("caché")
            if (root.source.note) s += "\n⚠ " + root.source.note
            if (root.source.license) s += "\n" + root.source.license
            return s
        }
    }
}
