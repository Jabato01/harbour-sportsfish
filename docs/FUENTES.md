# Fuentes de datos

[English](SOURCES.md) · **Español**

Estado verificado el 13-12-2026 con peticiones reales.

Ni LaLiga ni la RFEF publican una API abierta:
- La web de LaLiga usa una API interna (`apim.laliga.com`), sin documentar y protegida con clave.
- La web de la RFEF bloquea el acceso automatizado.

Por eso la app usa servicios de terceros. Cada usuario se registra en ellos y pega su propia clave en el asistente inicial. La app no tiene cuentas.

| Fuente | Qué aporta | Acceso | Condiciones |
|---|---|---|---|
| **football-data.org** (v4) | Clasificación y partidos completos de LaLiga, Premier, Bundesliga, Serie A, Ligue 1, Eredivisie, Liga Portugal y Champions. También plantilla, entrenador y estadio | Clave personal gratuita. 10 peticiones/min | Uso personal no comercial |
| **API-Football** (v3, api-sports.io) | Partidos del día de todas las competiciones (Hypermotion, 1ª/2ª/3ª RFEF, Europa League…), plantillas completas y entrenadores. Con plan de pago, también clasificaciones | Clave personal gratuita. 100 peticiones/día | Ver sus términos de uso |
| **TheSportsDB** (v1, clave pública `123`) | Alternativa si el usuario no tiene claves | Sin registro. Cloudflare bloquea las ráfagas | Base colaborativa |
| **Wikidata** | Estadio, directiva, cifras económicas con su año, socios | Libre. Hay que enviar un User-Agent genérico | CC0 |

## Prioridad de proveedores (`qml/js/api.js`)

- **Clasificación:** football-data.org, después API-Football (solo con plan de pago) y por último TheSportsDB.
- **Partidos:** football-data.org, después API-Football (cualquier plan) y por último TheSportsDB.
- **Plantilla y entrenador:** los del proveedor del equipo. Si son escasos, se completan con API-Football, buscando el equipo por nombre.
- **Competiciones sin clasificación disponible** (por ejemplo, la RFEF con plan gratuito): la página se abre directamente en "Partidos".

## Plan gratuito de API-Football (comprobado)

- 100 peticiones/día. Las consultas a `/status` no gastan cupo. La app espacia las peticiones 6,5 s.
- **No hay acceso a la temporada actual** al filtrar por liga o temporada (`standings`, `fixtures?league=`). La API responde: "Free plans do not have access to this season, try from 2022 to 2024".
- `fixtures?date=YYYY-MM-DD` **sí funciona, pero solo para ayer, hoy y mañana**. Una petición trae todos los partidos del mundo de ese día (~800 KB, 850 partidos), así que se comparte entre competiciones y se guarda en caché.
- `teams`, `players/squads` y `coachs` funcionan. El Betis devuelve 34 jugadores y su entrenador.
- El parámetro `last` no está permitido.
- Los errores llegan con HTTP 200 y un campo `errors` relleno. `NetClient` los detecta y no los guarda en caché.

Identificadores de liga en API-Football:

| Competición | Id |
|---|---|
| LaLiga | 140 |
| Hypermotion | 141 |
| 1ª RFEF | 435, 436 |
| 2ª RFEF | 875–879 |
| 3ª RFEF | 439–456 |
| Premier League | 39 |
| Bundesliga | 78 |
| Serie A | 135 |
| Ligue 1 | 61 |
| Eredivisie | 88 |
| Liga Portugal | 94 |
| Bélgica | 144 |
| Escocia | 179 |
| Turquía | 203 |
| Grecia | 197 |
| Austria | 218 |
| Suiza | 207 |
| Dinamarca | 119 |
| Champions League | 2 |
| Europa League | 3 |

## Límites de la clave gratuita de TheSportsDB

- Clasificaciones de solo 5 equipos.
- Plantillas de solo 10 jugadores.
- `eventspast/nextleague` devuelven 1 partido. Se usa `eventsround` en su lugar.
- Las ligas RFEF 4673/4750 se quedaron en la temporada 2020-21.

## Pendiente

- Clasificaciones de la RFEF, Hypermotion y Europa League sin plan de pago: no hay fuente gratuita.
- Datos económicos oficiales: Wikidata tiene pocos. Fuentes candidatas: límites de coste de plantilla de LaLiga, cuentas anuales e informes de los clubes (casi todo en PDF).
