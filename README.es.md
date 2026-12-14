# SportsFish

[English](README.md) · **Español**

App no oficial de resultados de fútbol para [Sailfish OS](https://sailfishos.org). Cubre:
- **Fútbol español:** LaLiga, LaLiga Hypermotion, Primera Federación y Segunda Federación.
- **Ligas europeas:** sus primeras divisiones.
- **Competiciones UEFA:** Champions League y Europa League.

**Sin telemetría, sin métricas y sin cuentas.** Siempre indica de dónde sale cada dato.

> [!IMPORTANT]
> **Proyecto personal, no oficial y sin ánimo de lucro.**
>
> SportsFish **no tiene ninguna licencia ni autorización oficial de ninguna empresa u organismo**,
> ni vinculación alguna con ellos. Ninguno ha hecho, revisado ni respaldado esta app. Esto incluye:
> - LaLiga, la Real Federación Española de Fútbol (RFEF), la UEFA y cualquier club.
> - Los proveedores de datos a los que se conecta: football-data.org, API-SPORTS / API-Football,
>   TheSportsDB y Wikimedia / Wikidata.
>
> - **Sin ánimo de lucro:** es gratuita, sin publicidad ni compras, y no recoge ningún dato.
> - **Sin telemetría ni métricas, y sin cuentas.** Cada usuario se registra en los proveedores de
>   datos y pone sus propias claves gratuitas.
> - **Marcas:** los nombres y escudos de ligas, competiciones y clubes pertenecen a sus titulares.
>   Solo se muestran para identificar los datos.
> - **Retirada:** el repositorio y la app **pueden retirarse en cualquier momento**, en particular
>   ante cualquier reclamación de un titular de derechos.
>
> La app ha sido *vibecodeada*: escrita con [Claude Code](https://claude.com/claude-code), el
> asistente de programación con IA de Anthropic, a partir de las indicaciones del autor y de sus
> pruebas en un teléfono real.
>
> Se ofrece **sin garantía de ningún tipo**. Lee el [aviso legal](AVISO-LEGAL.md).

## Funciones

- **Competiciones:**
  - España: LaLiga, LaLiga Hypermotion, Primera Federación (2 grupos) y Segunda Federación
    (5 grupos).
  - Primeras divisiones europeas: Premier League, Bundesliga, Serie A, Ligue 1, Eredivisie, Liga
    Portugal, Bélgica, Escocia, Turquía, Grecia, Austria, Suiza y Dinamarca.
  - UEFA Champions League y UEFA Europa League.
- **Clasificaciones y partidos**, con el estado en directo cuando el proveedor lo ofrece.
- **Ficha de equipo:**
  - Datos del club, cuerpo técnico y plantilla completa por posiciones.
  - Estadio: aforo, inauguración y enlace a OpenStreetMap.
  - Directiva y cifras económicas (ingresos, beneficio, activo, socios…), cada una con su año.
- **Favoritos:** competiciones y equipos, guardados solo en el teléfono.
- **Sin conexión:** los últimos datos siguen disponibles, marcados como no actualizados.
- **Fuente en cada bloque de datos:** proveedor, hora de consulta, licencia o condiciones, y enlace
  al origen.
- **Asistente de primera configuración:** explica cómo conseguir las claves gratuitas y qué da cada
  plan gratuito.
- **Interfaz en castellano e inglés:** en castellano si el teléfono está en castellano, catalán,
  gallego o euskera, y en inglés en los demás casos. También se puede elegir en *Ajustes → Idioma* y
  aplicarlo sin reiniciar la app.

Novedades de cada versión: [CHANGELOG.es.md](CHANGELOG.es.md).

## Instalación

1. En [Releases](https://github.com/Jabato01/harbour-sportsfish/releases), descarga el `.rpm` de tu
   teléfono:

   | Arquitectura | Teléfonos (ejemplos) |
   |---|---|
   | `aarch64` | Xperia 10 II / III / IV / V y otros con Sailfish OS de 64 bits |
   | `armv7hl` | Xperia X, XA2, Xperia 10 (1.ª gen.), Jolla C y otros de 32 bits |
   | `i486` | Emulador y tabletas x86 |

   Si no sabes cuál es la tuya, ejecuta `uname -m` en una terminal del teléfono.
2. Instálalo de una de estas dos formas:
   - **Desde el teléfono:** activa *Ajustes → Aplicaciones no confiables* y abre el `.rpm` desde
     *Transferencias* o desde un gestor de archivos.
   - **Desde una terminal**, con el modo desarrollador activado:
     `devel-su pkcon install-local harbour-sportsfish-*.rpm`
3. La primera vez que abras la app, Sailfish OS pedirá permiso para usar **Internet** y el
   **almacén cifrado de claves** (Secrets).

## Claves de datos (planes gratuitos)

Las ligas y federaciones no publican APIs abiertas, así que la app usa servicios de terceros. Cada
usuario se registra en ellos y pega su propia clave en el asistente inicial. En *Ajustes* puedes
cambiar las claves, o borrarlas todas y repetir el asistente.

| Servicio | Qué da gratis | Límites del plan gratuito |
|---|---|---|
| [football-data.org](https://www.football-data.org/client/register) (recomendada) | Clasificaciones y partidos completos de LaLiga, Premier, Bundesliga, Serie A, Ligue 1, Eredivisie, Liga Portugal y Champions | 10 consultas/minuto |
| [API-Football](https://dashboard.api-football.com/register) | Partidos de todas las competiciones (Hypermotion, Federación, Europa League…), plantillas completas y entrenadores | 100 consultas/día; **partidos solo de ayer, hoy y mañana; sin clasificaciones de la temporada en curso** |
| TheSportsDB (sin registro) | Alternativa si no hay claves | Clasificaciones de solo 5 equipos y plantillas de 10 jugadores |
| Wikidata (sin registro) | Estadio, directiva y datos económicos | Datos colaborativos, a menudo incompletos |

> [!NOTE]
> Son **planes gratuitos** (*free tier*), y la app solo muestra lo que cada uno permite. Si tienes un
> plan de pago de API-Football, la app lo detecta y también muestra sus clasificaciones. Las
> condiciones de cada proveedor las aceptas tú, como titular de la clave.

El detalle, con los límites comprobados y los identificadores de liga, está en
[docs/FUENTES.md](docs/FUENTES.md).

## Seguridad y privacidad

- **Sin rastreo:** no hay telemetría, analítica, cuentas ni identificadores publicitarios. Los
  favoritos y ajustes se quedan en el teléfono.
- **Claves cifradas en Sailfish Secrets** (permiso de Sailjail `Secrets`):
  - Se guardan en una colección que solo esta app puede abrir y que se desbloquea con el bloqueo
    del dispositivo.
  - La app no puede volver a mostrar una clave guardada.
  - Si el almacén cifrado no está disponible, las claves solo se recuerdan durante la sesión.
    Nunca se escriben en un archivo sin cifrar.
- **Cada clave solo viaja a su servicio:** las claves nunca pasan por la capa QML/JavaScript. Es la
  capa de red en C++ la que añade cada una solo al servidor y la cabecera de su proveedor.
- **Solo https y solo estos servidores:** `api.football-data.org`, `v3.football.api-sports.io`,
  `www.thesportsdb.com`, `www.wikidata.org` y `query.wikidata.org`. No se siguen redirecciones, así
  que una clave nunca puede reenviarse a otro servidor.
- **Los datos de los proveedores se tratan como no fiables:**
  - Se neutralizan `<` y `>`, para que nada se interprete como texto enriquecido.
  - Los identificadores se validan antes de ir en una petición.
  - Los escudos solo se cargan por https desde los servidores de imágenes de los proveedores.
  - Los enlaces solo se abren si son `http(s)` simples.
- **Respuestas:** tienen un límite de tamaño y se guardan en caché en la carpeta privada de la app,
  con permisos solo para su propietario.
- **Permisos de Sailjail:** solo `Internet` y `Secrets`.

Cada servicio recibe solo lo necesario para responder: la competición, el equipo o la fecha que
consultas, y tu clave de ese servicio. La única cabecera adicional es un `User-Agent` genérico, que
exige Wikidata.

## Compilar

Hace falta el [Sailfish SDK](https://docs.sailfishos.org/Tools/Sailfish_SDK/).

```bash
sfdk config target=SailfishOS-5.1.0.11-aarch64
sfdk build
```

Compila cada arquitectura en su propia copia del código. Si reutilizas una misma copia para varios
destinos, los binarios pueden mezclarse.

```
src/                    C++: arranque, KeyStore (Sailfish Secrets), NetClient (https, servidores permitidos, caché, límites)
qml/js/api.js           punto de entrada de la interfaz: elige proveedor y devuelve (error, datos, fuente)
qml/js/providers/       football-data.org, API-Football, TheSportsDB, Wikidata → un único modelo de datos
qml/js/safe.js          validación de enlaces, imágenes e identificadores que llegan de los proveedores
qml/js/competitions.js  catálogo de competiciones e identificadores de cada proveedor
qml/pages/              interfaz Silica
translations/           interfaz en inglés (los textos originales están en castellano); lupdate la actualiza al compilar
tools/                  script de desarrollo para comprobar qué da una clave de API-Football
```

## Licencia

[MIT](LICENSE). Puedes usar, copiar, modificar y redistribuir SportsFish, también modificada,
**siempre que conserves el aviso de copyright y menciones su origen** (este repositorio). Los datos
que muestra la app pertenecen a sus proveedores y se rigen por sus propias condiciones.

## Contacto

Para problemas, sugerencias o cualquier reclamación, usa las
[issues](https://github.com/Jabato01/harbour-sportsfish/issues).
