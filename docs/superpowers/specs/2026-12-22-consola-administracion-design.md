# Consola de administración — Diseño

**Fecha:** 2026-12-22
**Rama:** `feat/consola-administracion`
**Estado:** en revisión (builder check pendiente)

## Problema

Hoy la gestión del admin está repartida y mezclada con su propio home:

- Tags de departamento (`DeptTabs`) + botones "Agregar" + lápiz/basura en cada
  tarjeta, directamente en el tablero (`LinkGrid`, `LinkCard`).
- Un "+ Agregar" de categorías metido en la fila de filtro (`CategoryFilter`).
- Un engranaje flotante (`SettingsFab`) con "Origen de imagen" y "Grupos y
  usuarios" (`GroupsPanel`), en modales.
- "Publicar noticia" / eliminar noticia dentro del panel de lectura de
  noticias (`NewsPanel`), que comparten todos los usuarios.

El admin, al entrar, no ve un home — ve un panel de control. El usuario quiere
que su home se vea igual que el de cualquier colaborador, y que toda la
gestión viva en una **pantalla dedicada**, aparte, donde se pueda navegar
entre departamentos y ajustar todo.

## Objetivo

- El **home** (Inicio/Workspace/Favoritos) se ve **idéntico para admin y
  miembros**: sin tags de departamento, sin lápiz/basura en las tarjetas, sin
  "+ Agregar" en categorías, sin engranaje.
- Toda la gestión (enlaces por departamento, workspace global, categorías,
  grupos y usuarios, noticias, fondo) vive en una **pantalla de
  Administración** aparte, con su propio sidebar de navegación entre
  departamentos y secciones.
- Se llega a esa pantalla desde un botón nuevo, visible solo para el admin, y
  desde ahí hay un "Volver al Inicio" para salir.
- Se mantiene la identidad visual oscura/vidrio actual de la app — **sin**
  aplicar la marca Parque Tempisque (verde/beige/Gabarito) de la web de
  mercadeo.

## No objetivos

- No se toca el backend ni el modelo de datos — todo lo que gestiona la
  consola ya tiene endpoints (`/links`, `/categories`, `/groups`, `/users/:id/groups`,
  `/news`, `/settings/background`).
- No se agrega un router (`react-router` o similar). Se mantiene el patrón
  actual de la app: estado en memoria decide qué se renderiza.
- La lectura de noticias pasa de modal a **muro de noticias a pantalla
  completa** (ver sección 6) — pero sigue siendo para todos los usuarios, no
  solo el admin. Solo la **gestión** (crear/eliminar) se mueve a la consola.

## Decisiones (del brainstorming)

- **Estructura elegida: Opción A — consola con sidebar.** Un sidebar de
  navegación a la izquierda con tres grupos: **Departamentos** (uno por
  grupo/depto, click cambia el panel de la derecha), **Workspace global**
  (los enlaces sin departamento), y **Ajustes** (Categorías · Grupos y
  usuarios · Noticias · Fondo). Se descartó la variante de pestañas (B) por no
  aportar frente al sidebar con pocas secciones, y el alcance mínimo (C) por
  dejar la gestión repartida en dos lugares otra vez.
- **Cómo se llega:** nuevo botón "Administración" en el rail lateral
  (`LiquidRail`), visible solo si `isAdmin`. Dentro de la consola, un enlace
  "Volver al Inicio" arriba del sidebar regresa al home.
- **Estilo visual:** se mantiene la identidad actual de WinlinkHome (fondo
  oscuro, vidrio esmerilado, acentos por color de categoría). No se usa el
  Design System de Parque Tempisque (ese es para la web de mercadeo).

## Diseño

### 1. Navegación de pantalla completa (sin router)

`src/store/useUI.ts`:
- Agregar `screen: 'home' | 'admin'` y `setScreen: (s: 'home' | 'admin') => void`,
  inicial `'home'`.

`src/App.tsx`:
- Cuando `status === 'authed'`, renderizar `<AdminConsole />` si
  `screen === 'admin'` (y `isAdmin`), si no `<Board />`. Si un no-admin
  llegara con `screen === 'admin'` por estado colgado, se trata como `'home'`
  (fallback defensivo, no debería ocurrir porque el botón que lo abre ya está
  gateado por rol).

`src/components/LiquidRail.tsx`:
- Agregar un `RailButton` más, **solo si `isAdmin`**: ícono `Shield` (o
  similar de `reicon-react`), label "Administración",
  `onClick={() => setScreen('admin')}`, `active={screen === 'admin'}`.
- **Mi decisión (builder check):** entrar/salir de la consola no toca
  `useStore().view`. "Volver al Inicio" es `setScreen('home')` únicamente —
  el admin vuelve al mismo sub-home (Inicio/Workspace/Favoritos/Noticias) en
  el que estaba antes de entrar a Administración, igual que cualquier otra
  navegación de la app no resetea el estado de otra pantalla.

### 2. `src/components/AdminConsole.tsx` (nuevo)

Layout de dos columnas a pantalla completa (no usa `Board`'s `Header`/
`SearchBar`/`Footer`):

```
┌─────────────────────────────────────────────────┐
│ ← Volver al Inicio                               │
│                                                   │
│ DEPARTAMENTOS          │  TI                      │
│  • TI                  │  4 enlaces · 3 personas  │
│  • Administrativos     │                [+ Agregar]│
│  • Finanzas            │  ──────────────────────  │
│  + Nuevo departamento  │  [fila de enlace] ✎ 🗑   │
│                         │  [fila de enlace] ✎ 🗑   │
│ WORKSPACE GLOBAL        │  [fila de enlace] ✎ 🗑   │
│  • Enlaces base         │                          │
│                         │                          │
│ AJUSTES                 │                          │
│  • Categorías           │                          │
│  • Grupos y usuarios    │                          │
│  • Noticias             │                          │
│  • Fondo                │                          │
└─────────────────────────────────────────────────┘
```

- Estado local (`useState` dentro de `AdminConsole`, no en un store global —
  es navegación interna de una sola pantalla):
  `section: { kind: 'dept'; id: string } | { kind: 'workspace' } | { kind: 'categories' } | { kind: 'groups' } | { kind: 'news' } | { kind: 'background' }`.
  Inicial: `{ kind: 'workspace' }` (ver nota de carga debajo).
- Carga `useGroups().load()` al montar (igual que hoy hace `LinkGrid` para el
  admin). **Mi decisión (builder check):** como `groups` llega async y está
  vacío en el primer render, no hay forma de arrancar ya posicionado en "el
  primer departamento" sin otro efecto. En vez de agregar esa sincronización,
  la consola arranca siempre en "Workspace global" (estado inicial estable,
  sin parpadeo) y el admin elige el departamento con un clic; es más simple y
  evita un efecto extra que solo importaría la primera vez que cambian los
  grupos.
- Sidebar: tres bloques con rótulo (reusa el estilo `text-xs font-semibold
  uppercase tracking-wider text-slate-500` ya usado en la app). Cada fila es
  un botón; la activa usa el mismo estilo resaltado que `DeptTabs`/`Chip`
  (`bg-white/10 text-white` vs `text-slate-300 hover:bg-white/[0.07]`), pero
  en lista vertical en vez de pills.
- "+ Nuevo departamento" al final de Departamentos abre un input inline (como
  el de `GroupsPanel` hoy) que llama a `useGroups().addGroup`.

### 3. Panel derecho — reutiliza lo existente, sin `Modal`

| `section.kind` | Contenido | De dónde sale |
|---|---|---|
| `dept` | Título = nombre del grupo + conteo de enlaces/personas, botón "+ Agregar enlace" (abre `LinkFormModal` vía `openAddLink('workspace', '', [id])`), lista de enlaces del grupo con editar/eliminar | Datos de `useStore().groupLinks`; UI nueva, ya no apilada — reemplaza la sección `Section` que hoy arma `LinkGrid` para el admin |
| `workspace` | Igual que `dept` pero para `useStore().links` (enlaces sin grupo); `onAdd={() => openAddLink('workspace')}` | ídem |
| `categories` | Se reutiliza el contenido de `CategoryFormModal` (lista + editar/eliminar + formulario) | **Se quita el `<Modal>` que lo envuelve**; pasa a ser un componente presentacional embebido directo |
| `groups` | Se reutiliza el contenido de `GroupsPanel` (grupos + usuarios con toggle de pertenencia) | ídem — se quita el `<Modal>` |
| `news` | Lista de noticias con fecha/audiencia, botón "Publicar noticia" (abre `NewsFormModal`) y eliminar por ítem | Reusa `useNews()`; es una **vista nueva de gestión**, separada del `NewsPanel` de lectura (que sigue en el rail para todos) |
| `background` | `ImageSourcePanel` tal cual (ya es presentacional, sin `Modal`) | sin cambios internos |

Las filas de enlace (en `dept`/`workspace`) son una versión de lista — no
grilla de tarjetas — con favicon pequeño, título, dominio y ✎/🗑 siempre
visibles (no hace falta ocultarlos en hover: esta pantalla es 100% de
gestión). Nuevo componente presentacional, p.ej. `src/components/admin/LinkRow.tsx`,
usado solo aquí.

### 4. Limpiar el home

- `src/components/LinkGrid.tsx`: eliminar la bifurcación por `isAdmin`. Queda
  una sola rama — la que hoy usan los miembros (Workspace de solo lectura +
  secciones apiladas de `groupLinks` + Favoritos). Se quita el import de
  `DeptTabs`, `useGroups`, `useAuth` si dejan de usarse ahí.
- `src/components/LinkCard.tsx`: revertir `canManage` a `kind === 'favorite'`
  únicamente (sin rama admin). Se quita el import de `useAuth` si deja de
  usarse.
- `src/components/CategoryFilter.tsx`: quitar el botón "+ Agregar" y el
  `isAdmin`/`openCategoryModal` que ya no se usan ahí.
- `src/components/SettingsFab.tsx`: **se borra** (su único contenido hoy —
  Origen de imagen y Grupos y usuarios — vive ahora en la consola).
- `src/components/Board.tsx`: quitar `<SettingsFab />` y su import. Quitar
  `<GroupsPanel />` y `<CategoryFormModal />` de aquí (pasan a vivir dentro de
  `AdminConsole`, sin `Modal`). `LinkFormModal` y `NewsFormModal` **se
  quedan** en `Board`... en realidad no: como `AdminConsole` también los usa
  (para agregar enlaces y publicar noticias), ambos modales se declaran una
  vez en `App.tsx` (fuera de `Board`/`AdminConsole`), ya que son estado
  global de `useUI` y se pueden abrir desde cualquiera de las dos pantallas.
- `src/components/DeptTabs.tsx`: se borra (reemplazado por la lista del
  sidebar de la consola).
- `src/components/admin/GroupsPanel.tsx` → se convierte en
  `src/components/admin/GroupsSection.tsx`: mismo contenido, sin `Modal`.
- `src/components/modals/CategoryFormModal.tsx` → se convierte en
  `src/components/admin/CategoriesSection.tsx`: mismo contenido, sin `Modal`.
- `src/components/news/NewsPanel.tsx`: se le quita el botón "Publicar
  noticia" y el botón de eliminar por ítem (pasan a `NewsSection`, nuevo, en
  la consola). `NewsPanel` queda puramente de lectura para todos.

### 6. Muro de noticias (lectura, para todos)

Hoy "Noticias" en el rail abre `NewsPanel` como modal. Pasa a comportarse
**igual que Inicio/Workspace/Favoritos**: una vista más de `BoardView`, a
pantalla completa, dentro del layout normal de `Board`.

- `src/store/useStore.ts`: `BoardView` gana `'news'`
  (`'all' | 'workspace' | 'favorites' | 'news'`). Sin store nuevo — reusa
  `view`/`setView` que ya existen.
- `src/components/LiquidRail.tsx`: el botón "Noticias" deja de llamar
  `openNewsPanel` y pasa a ser un `RailButton` más de `goto('news')`
  (idéntico a los otros tres), con `active={view === 'news'}`.
- `src/components/Board.tsx`: `SearchBar` y `CategoryFilter` se ocultan
  cuando `view === 'news'` (no aplican a noticias). El área principal
  renderiza `<NewsWall />` en vez de `<LinkGrid />` cuando `view === 'news'`.
- `src/components/news/NewsWall.tsx` (**nuevo**, reemplaza el rol de lectura
  de `NewsPanel.tsx`): grilla de tarjetas (2 columnas en desktop, 1 en
  mobile — mismo breakpoint que usa `LinkGrid` hoy), cada una con título,
  cuerpo, fecha, tag de audiencia (General / nombre de grupo) y autor; mismo
  estilo visual que las `article` de hoy (`rounded-xl border border-white/10
  bg-white/[0.03] p-3.5`) pero en grilla en vez de lista angosta de modal, y
  sin controles de gestión (eso vive únicamente en `NewsSection` dentro de la
  consola). Estado vacío: igual mensaje que hoy ("No hay noticias por
  ahora."/"Cargando…").
- `src/components/news/NewsPanel.tsx`: **se borra** — su contenido de lectura
  se reemplaza por `NewsWall`; su contenido de gestión ya estaba destinado a
  `NewsSection` (sección 3).
- `src/store/useUI.ts`: se quitan `newsPanelOpen`, `openNewsPanel`,
  `closeNewsPanel` (ya no hace falta un modal para leer noticias).
  `newsFormOpen`/`openNewsForm`/`closeNewsForm` **se mantienen** — los sigue
  usando `NewsSection` en la consola para publicar.

### 7. Casos borde

- Admin sin departamentos → la consola abre directo en "Workspace global";
  "Departamentos" muestra solo "+ Nuevo departamento".
- Se elimina el departamento que estaba seleccionado → cae a "Workspace
  global" (mismo criterio de fallback que ya existe hoy para `activeDept`).
- Un miembro nunca ve el botón "Administración" ni puede llegar a
  `screen: 'admin'` (gateado en el rail y, por defensa, en `App.tsx`).

## Archivos afectados

| Archivo | Cambio |
|---|---|
| `src/store/useUI.ts` | agrega `screen` + `setScreen`; quita `newsPanelOpen`/`openNewsPanel`/`closeNewsPanel` |
| `src/store/useStore.ts` | `BoardView` gana `'news'` |
| `src/App.tsx` | bifurca `Board`/`AdminConsole` por `screen`; mueve `LinkFormModal`/`NewsFormModal` aquí |
| `src/components/LiquidRail.tsx` | botón "Administración" (solo admin); "Noticias" pasa a `goto('news')` |
| `src/components/AdminConsole.tsx` | **nuevo** — layout sidebar + panel derecho |
| `src/components/admin/LinkRow.tsx` | **nuevo** — fila de enlace en modo gestión |
| `src/components/admin/GroupsSection.tsx` | **nuevo**, reemplaza `GroupsPanel.tsx` (sin `Modal`) |
| `src/components/admin/CategoriesSection.tsx` | **nuevo**, reemplaza `modals/CategoryFormModal.tsx` (sin `Modal`) |
| `src/components/admin/NewsSection.tsx` | **nuevo** — gestión de noticias (crear/eliminar) |
| `src/components/news/NewsWall.tsx` | **nuevo** — muro de noticias (lectura, pantalla completa, para todos) |
| `src/components/news/NewsPanel.tsx` | **se borra** — reemplazado por `NewsWall` (lectura) + `NewsSection` (gestión) |
| `src/components/Board.tsx` | oculta `SearchBar`/`CategoryFilter` y renderiza `NewsWall` cuando `view === 'news'`; además quita `SettingsFab`, `GroupsPanel`, `CategoryFormModal` |
| `src/components/LinkGrid.tsx` | se quita la bifurcación admin; una sola vista para todos |
| `src/components/LinkCard.tsx` | `canManage = kind === 'favorite'` (revertir) |
| `src/components/CategoryFilter.tsx` | se quita "+ Agregar" |
| `src/components/SettingsFab.tsx` | **se borra** |
| `src/components/DeptTabs.tsx` | **se borra** |
| `src/components/admin/GroupsPanel.tsx` | **se borra** (renombrado/reescrito como `GroupsSection.tsx`) |
| `src/components/modals/CategoryFormModal.tsx` | **se borra** (renombrado/reescrito como `CategoriesSection.tsx`) |

## Verificación

Sin framework de tests (por diseño del proyecto). `pnpm build` (tsc + vite)
verde. Runtime por el dev server: un miembro ve el home igual que antes, sin
rastro de gestión; el admin ve el home idéntico al de un miembro y, desde el
rail, entra a Administración; ahí navega entre departamentos, agrega/edita/
elimina enlaces, gestiona categorías, grupos/usuarios, noticias y fondo; "Volver
al Inicio" regresa al home limpio.
