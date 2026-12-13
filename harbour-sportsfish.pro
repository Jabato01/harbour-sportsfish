TARGET = harbour-sportsfish

CONFIG += sailfishapp link_pkgconfig
PKGCONFIG += sailfishapp sailfishsecrets
QT += network

isEmpty(VERSION): VERSION = 0.3.0
DEFINES += APP_VERSION=\\\"$$VERSION\\\"

SOURCES += \
    src/main.cpp \
    src/keystore.cpp \
    src/language.cpp \
    src/netclient.cpp

HEADERS += \
    src/keystore.h \
    src/language.h \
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
    LICENSE \
    translations/*.ts

# Source texts are Spanish; sportsfish-en.ts holds the English interface.
# The file name does not start with the app name on purpose: libsailfishapp
# would otherwise load it by itself and ignore the language chosen in Settings.
CONFIG += sailfishapp_i18n
TRANSLATIONS += translations/sportsfish-en.ts

SAILFISHAPP_ICONS = 86x86 108x108 128x128 172x172
