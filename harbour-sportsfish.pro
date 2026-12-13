TARGET = harbour-sportsfish

CONFIG += sailfishapp link_pkgconfig
PKGCONFIG += sailfishapp sailfishsecrets
QT += network

isEmpty(VERSION): VERSION = 0.2.0
DEFINES += APP_VERSION=\\\"$$VERSION\\\"

SOURCES += \
    src/main.cpp \
    src/keystore.cpp \
    src/netclient.cpp

HEADERS += \
    src/keystore.h \
    src/netclient.h

DISTFILES += \
    qml/harbour-sportsfish.qml \
    qml/cover/*.qml \
    qml/pages/*.qml \
    qml/components/*.qml \
    qml/js/*.js \
    qml/js/providers/*.js \
    rpm/harbour-sportsfish.spec \
    harbour-sportsfish.desktop \
    LICENSE

SAILFISHAPP_ICONS = 86x86 108x108 128x128 172x172
