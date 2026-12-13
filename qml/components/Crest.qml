import QtQuick 2.0
import Sailfish.Silica 1.0
import "../js/safe.js" as Safe

Image {
    property string url
    width: Theme.iconSizeSmall
    height: width
    sourceSize.width: width
    sourceSize.height: height
    fillMode: Image.PreserveAspectFit
    asynchronous: true
    cache: true
    smooth: true
    source: Safe.image(url)   // only https from known crest hosts
}
