import QtQuick 2.0
import Sailfish.Silica 1.0
import "../js/safe.js" as Safe

/*
 * One data provider in the setup assistant / settings: what it gives, a link
 * to register, a field for the user's own key and a button to check it.
 * `checkFunction(key, cb)` validates the key and stores it; cb(err, message).
 * A stored key is never shown again: the app cannot read it back.
 */
Column {
    id: root
    width: parent ? parent.width : 0
    spacing: Theme.paddingMedium

    property string title
    property string description
    property string warning
    property string registerUrl
    property bool hasKey: false
    property var checkFunction

    property bool checking: false
    property string result: ""
    property bool ok: false

    signal keyAccepted()

    SectionHeader { text: root.title }

    Label {
        x: Theme.horizontalPageMargin
        width: parent.width - 2 * x
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeSmall
        color: Theme.highlightColor
        text: root.description
    }

    Label {
        visible: root.warning !== ""
        x: Theme.horizontalPageMargin
        width: parent.width - 2 * x
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeExtraSmall
        color: Theme.secondaryHighlightColor
        text: "⚠ " + root.warning
    }

    Button {
        anchors.horizontalCenter: parent.horizontalCenter
        text: qsTr("1. Registrarse gratis en la web")
        onClicked: { var u = Safe.link(root.registerUrl); if (u) Qt.openUrlExternally(u) }
    }

    TextField {
        id: field
        width: parent.width
        label: root.hasKey ? qsTr("Hay una clave guardada; escribe otra para cambiarla")
                           : qsTr("2. Pega aquí tu clave")
        placeholderText: root.hasKey ? qsTr("Clave guardada (cifrada)") : qsTr("Clave de %1").arg(root.title)
        inputMethodHints: Qt.ImhNoPredictiveText | Qt.ImhNoAutoUppercase | Qt.ImhSensitiveData
        echoMode: TextInput.PasswordEchoOnEdit
        onTextChanged: { root.result = ""; root.ok = false }
        EnterKey.iconSource: "image://theme/icon-m-enter-accept"
        EnterKey.onClicked: { focus = false; checkButton.clicked(null) }
    }

    Button {
        id: checkButton
        anchors.horizontalCenter: parent.horizontalCenter
        text: root.checking ? qsTr("Comprobando…") : qsTr("3. Comprobar y guardar")
        enabled: !root.checking && field.text.trim() !== ""
        onClicked: {
            root.checking = true
            root.result = ""
            root.checkFunction(field.text.trim(), function (err, message) {
                root.checking = false
                if (!err) { field.text = ""; root.hasKey = true }   // clears result via onTextChanged
                root.ok = !err
                root.result = err ? qsTr("No válida: %1").arg(err) : "✓ " + message
                if (!err) root.keyAccepted()
            })
        }
    }

    Label {
        visible: root.result !== ""
        x: Theme.horizontalPageMargin
        width: parent.width - 2 * x
        wrapMode: Text.Wrap
        font.pixelSize: Theme.fontSizeSmall
        color: root.ok ? Theme.highlightColor : Theme.errorColor
        text: root.result
    }
}
