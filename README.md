# Fiesta Party

[Jugar en el navegador](https://clairowa.github.io/juego-fiestav2/) · [Juegos y dinámicas](docs/juegos.md) · [Historial de cambios](CHANGELOG.md)

Nueve juegos para grupos de amigos. En **Un solo celular** se comparte el teléfono y se juega sin Firebase. **En línea** cada persona entra con su dispositivo. Fiesta Cards funciona solo en línea. Las reglas están en **Modos de juego**.

## Desarrollar sin perder fluidez

- Reutiliza las funciones comunes de `js/` y mantén las reglas de cada juego en `games/`. Conserva HTML, CSS y JavaScript modular sin frameworks.
- Registra cada juego y su guía en `data/games.json`. Edita las cartas en `data/content/` con IDs estables. Respeta los filtros de grupo, categoría e intensidad y mantén +18 como opción explícita.
- Carga los recursos de cada pantalla al abrirla. Al repetir o salir, cancela sus relojes, efectos y suscripciones. Evita reconstruir elementos que siguen iguales.
- Antes de publicar, comprueba la carga inicial, varias partidas seguidas, la navegación atrás y la reconexión. Prueba también los otros modos que usen los módulos modificados.

## Ejecutar y publicar

1. Desde la raíz, ejecuta `python -m http.server 8000` y abre [localhost](http://localhost:8000).
2. Con Node.js 24, ejecuta `npm run check` para validar contenido y versiones, correr las pruebas y simular Fiesta Cards.
3. Para publicar, cambia la versión en `package.json` y añade al inicio de [CHANGELOG.md](CHANGELOG.md) una sección con dos a cuatro viñetas breves. Ejecuta `npm run versionar` para sincronizar los recursos y el resumen al final de este archivo.
4. Repite `npm run check`, sube los cambios juntos y verifica las pruebas y el despliegue de GitHub Pages.

## Salas en línea

Configura la autenticación anónima y Realtime Database en Firebase. Conserva `config.js` y publica las [reglas](firebase/database.rules.json) por separado cuando cambien. GitHub Pages solo publica la web.

Usa las salas con personas de confianza. Los miembros pueden leer votos antes de la revelación y el anfitrión coordina los datos privados de los juegos de mesa. Las salas abandonadas aún no se eliminan automáticamente.

<!-- novedades -->
## Novedades de la versión 14.5.0

- El perfil y el menú se abren sin descargar los módulos de las partidas.
- La guía y Fiesta Cards cargan sus estilos al abrirse.
- El README reúne las pautas de desarrollo y muestra automáticamente los cambios de la última versión.
