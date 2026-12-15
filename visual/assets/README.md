# Carpeta de Assets Personalizables (`visual/assets/`)

Por defecto, **Bocata Defense** funciona con gráficos vectoriales propios y sonido sintetizado (0 KB de descarga y carga instantánea en móvil).

Cuando quieras personalizar el aspecto o el audio sin tocar la lógica del juego:

1. Copia tus imágenes (`.png`, `.svg`, `.webp`) o sonidos cortos (`.ogg`, `.mp3`) dentro de esta carpeta.
2. Edita `visual/theme-manifest.json` y cambia `null` por la ruta relativa de tu archivo.

### Tamaños recomendados
- **Fondos de escenario** (`backgroundSpritePath`): `720 x 1040 px` (relación vertical 9:13).
- **Bocata** (`bocata.spritePath`): `128 x 128 px` con fondo transparente.
- **Torres** (`towers.<id>.spritePath`): `96 x 96 px` con fondo transparente (apuntando hacia la derecha).
- **Enemigos** (`enemies.<id>.spritePath`): `96 x 96 px` con fondo transparente.
- **Sonidos cortos** (`sounds.customFiles.<evento>`): menos de 1 segundo en formato `.ogg` o `.mp3`.
