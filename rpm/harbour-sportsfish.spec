Name:       harbour-sportsfish
Summary:    Football results without tracking (unofficial)
Version:    0.4.0
Release:    1
License:    MIT
URL:        https://github.com/Jabato01/harbour-sportsfish
Source0:    %{name}-%{version}.tar.bz2

Requires:   sailfishsilica-qt5 >= 0.10.9
Requires:   qt5-qtsvg-plugin-imageformat-svg
Requires:   sailfishsecretsdaemon
Requires:   sailfishsecretsdaemon-secretsplugins-default
BuildRequires:  pkgconfig(sailfishapp) >= 1.0.2
BuildRequires:  pkgconfig(Qt5Core)
BuildRequires:  pkgconfig(Qt5Qml)
BuildRequires:  pkgconfig(Qt5Quick)
BuildRequires:  pkgconfig(Qt5Network)
BuildRequires:  pkgconfig(sailfishsecrets)
BuildRequires:  desktop-file-utils
BuildRequires:  qt5-qttools-linguist

%description
Unofficial football results for Sailfish OS: Spanish leagues (LaLiga,
Hypermotion, Primera and Segunda Federacion), European top divisions,
Champions League and Europa League. Squads, staff, stadium and club data.
No telemetry, no accounts, always showing where the data comes from.
Not affiliated with or licensed by any league, federation, club or data
provider. Non-profit. Made with Claude Code.

%prep
%autosetup -n %{name}-%{version}

%build
%qmake5 VERSION=%{version}
%make_build

%install
%qmake5_install

desktop-file-install --delete-original \
  --dir %{buildroot}%{_datadir}/applications \
   %{buildroot}%{_datadir}/applications/*.desktop

%files
%defattr(-,root,root,-)
%{_bindir}/%{name}
%{_datadir}/%{name}
%{_datadir}/applications/%{name}.desktop
%{_datadir}/icons/hicolor/*/apps/%{name}.png
%license LICENSE
