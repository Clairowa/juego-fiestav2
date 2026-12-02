# Fiesta Party

Juegos de fiesta multijugador. HTML, CSS y JavaScript puro (módulos ES), Firebase Realtime Database y GitHub Pages. Sin frameworks.

## Dónde va cada cosa
| Qué | Dónde |
|---|---|
| Estructura de la página | `index.html` (nunca lleva lógica ni preguntas) |
| Datos de Firebase | `config.js` |
| Lógica y pantallas | `js/` |
| Reglas de cada modo de juego | `games/` |
| Preguntas, verdades, retos, categorías y ajustes | `data/` (JSON) |
| Reglas de seguridad de Firebase | `firebase/database.rules.json` |

Los archivos de las etapas futuras ya existen y están vacíos a propósito. Cada uno dice en su primera línea a qué etapa pertenece.

## Estado de las etapas
1.5 Cimientos y conexión a Firebase: **hecha** · 2 Perfil y personajes · 3 Menú y catálogo · 4 Salas y lobby (aquí se publican las reglas) · 5 Modo un solo celular · 6 Motor de juegos · 7 Categorías e intensidades · 8 Sistema JSON · 9 Otros modos · 10 Pruebas.

## Probar en tu PC
Los módulos ES y los JSON **no funcionan abriendo `index.html` con doble clic**. Usa un servidor local:
- VS Code: extensión *Live Server* → clic derecho en `index.html` → *Open with Live Server*.
- O en la carpeta del proyecto: `python -m http.server 8000` y abre `http://localhost:8000`.

## Firebase (proyecto nuevo, aparte de juego-fiesta)
1. Crea un proyecto en la consola de Firebase.
2. Compilación → **Realtime Database** → Crear base de datos.
3. Compilación → **Authentication** → Método de acceso → **Anónimo** → Habilitar.
4. Configuración del proyecto → Tus apps → registra una app web y copia los valores en `config.js`.

## Avisos importantes
- **No publiques `firebase/database.rules.json` hasta la Etapa 4.** Exige sesión anónima y la app de la Etapa 4 está preparada para eso. Hasta entonces, mantén las reglas de prueba de tu proyecto nuevo.
- GitHub Pages distingue mayúsculas de minúsculas: `games/` y `Games/` no son lo mismo.
- Al cambiar un archivo JSON, GitHub Pages puede tardar unos minutos en mostrarlo.
