# petrol4you_precios

Copia de respaldo de los **precios de carburantes en estaciones de servicio de España** que usa la app
[Petrol4you](https://github.com/santiatienza-collab/petrol4you), para que siga funcionando cuando el servicio
oficial del Ministerio esté caído (HTTP 503).

## Cómo funciona
- Un flujo de GitHub Actions (`.github/workflows/actualizar.yml`) descarga cada hora el servicio REST oficial,
  valida la respuesta (JSON correcto, consulta `OK` y más de 5.000 estaciones) y la publica comprimida en la
  rama **`data`** (un único commit, sin historial).
- Si el Ministerio falla o devuelve datos no válidos, **no se toca** la rama `data`: se conserva la última copia buena.
- La app descarga primero del Ministerio y, solo si falla, de esta copia.

## Archivos (rama `data`)
- `precios.json.gz`: respuesta del Ministerio, tal cual, comprimida con gzip.
  `https://raw.githubusercontent.com/santiatienza-collab/petrol4you_precios/data/precios.json.gz`
- `meta.json`: fecha de la copia, fecha del Ministerio y número de estaciones.

## Fuente y licencia de los datos
Datos abiertos del Ministerio (Geoportal de Gasolineras, servicio REST de precios de carburantes en
estaciones terrestres). Se reproducen sin modificar; la fuente es el Ministerio.

## Nota
GitHub desactiva los flujos programados tras 60 días sin actividad en el repositorio. Si dejara de actualizarse,
pulsa *Actions → Actualizar precios → Run workflow*.
