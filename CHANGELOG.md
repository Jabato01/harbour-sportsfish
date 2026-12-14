# Changelog

**English** · [Español](CHANGELOG.es.md)

## 0.4.0

- **Apply the language without restarting.** When you choose a different language in
  *Settings → Language*, an "Apply language" button appears. It rebuilds the interface in the new
  language straight away and brings you back to Settings.
- **"Result pending".** A match that kicked off more than three hours ago and still has no result
  from the provider is shown as "Result pending" instead of with its kick-off time, as if it had
  not been played yet. This happens sometimes with the API-Football free plan.

## 0.3.0

- **English interface.** The app follows the phone's language: Spanish for Spanish, Catalan,
  Galician and Basque, English for everything else. You can also choose it in *Settings*.
- Dates, positions, countries, financial figures and Wikidata labels follow the chosen language.

## 0.2.0

First public release.

- Spanish football (LaLiga, Hypermotion, Primera and Segunda Federación), European top divisions,
  Champions League and Europa League.
- Standings, matches, squads, staff, stadium, board and financial data, always with their source.
- No telemetry, no accounts. A first-run assistant helps you get your own free keys.
- Security:
  - keys are encrypted in Sailfish Secrets and sent only to their own service;
  - https only, to a fixed list of hosts, with no redirects;
  - data from the providers is validated.
