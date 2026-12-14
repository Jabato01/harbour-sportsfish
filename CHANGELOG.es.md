# Historial de versiones

[English](CHANGELOG.md) · **Español**

## 0.4.0

- **Aplicar el idioma sin reiniciar.** Al elegir otro idioma en *Ajustes → Idioma* aparece el botón
  «Aplicar idioma». Reconstruye la interfaz en el nuevo idioma al momento y te devuelve a Ajustes.
- **«Resultado pendiente».** Un partido que empezó hace más de tres horas y del que el proveedor
  todavía no ha enviado el resultado se muestra como «Resultado pendiente», en vez de con su hora
  de inicio como si no se hubiera jugado. Pasa a veces con el plan gratuito de API-Football.

## 0.3.0

- **Interfaz en inglés.** La app sigue el idioma del teléfono: castellano para castellano, catalán,
  gallego y euskera, e inglés para todos los demás. También se puede elegir en *Ajustes*.
- Fechas, posiciones, países, cifras económicas y etiquetas de Wikidata siguen el idioma elegido.

## 0.2.0

Primera versión pública.

- Fútbol español (LaLiga, Hypermotion, Primera y Segunda Federación), primeras divisiones
  europeas, Champions League y Europa League.
- Clasificaciones, partidos, plantillas, cuerpo técnico, estadio, directiva y datos económicos,
  siempre con su fuente.
- Sin telemetría ni cuentas. Un asistente inicial ayuda a conseguir tus propias claves gratuitas.
- Seguridad:
  - las claves se cifran en Sailfish Secrets y solo se envían a su propio servicio;
  - solo https, a una lista cerrada de servidores y sin redirecciones;
  - los datos de los proveedores se validan.
