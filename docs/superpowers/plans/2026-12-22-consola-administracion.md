# Consola de administración Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sacar toda la gestión de admin (enlaces por departamento, workspace global, categorías, grupos/usuarios, noticias, fondo) del home y ponerla en una pantalla dedicada (`AdminConsole`), para que el home se vea idéntico para admin y miembros; además, convertir la lectura de noticias de modal a un muro de noticias a pantalla completa, para todos.

**Architecture:** Frontend-only, sin router. Un nuevo campo `screen: 'home' | 'admin'` en `useUI` decide si `App.tsx` monta `Board` o el nuevo `AdminConsole`. `AdminConsole` es un layout de sidebar + panel, con navegación local (`useState`) entre departamentos (`useGroups().groups`) y secciones de ajustes, reusando la lógica de CRUD ya existente (`useStore`, `useGroups`, `useNews`) pero sin los wrappers `<Modal>` que hoy la encierran. "Noticias" deja de ser un modal y pasa a ser una vista más de `useStore().view` (como Inicio/Workspace/Favoritos), mostrando `NewsWall` a pantalla completa dentro de `Board`.

**Tech Stack:** React 19 + TypeScript 6 + Vite 8 + Tailwind 4, Zustand, `reicon-react`.

**Spec:** `docs/superpowers/specs/2026-12-22-consola-administracion-design.md`

## Global Constraints

- **Frontend-only.** Sin cambios de backend ni BD — todos los endpoints ya existen.
- **Sin router.** `screen` (home/admin) y `view` (all/workspace/favorites/news) son estado en memoria (Zustand), no rutas.
- **Identidad visual actual.** Fondo oscuro/vidrio esmerilado de WinlinkHome; **no** se aplica la marca Parque Tempisque (verde/beige/Gabarito) de la web de mercadeo.
- **Home idéntico para admin y miembros.** Sin tags de departamento, sin lápiz/basura en tarjetas, sin "+ Agregar" de categorías, sin engranaje — toda esa gestión vive solo en `AdminConsole`.
- **El muro de noticias es para todos los usuarios**, no solo el admin; solo la gestión (publicar/eliminar) es admin-only y vive en la consola.
- **Sin framework de tests** (por diseño del proyecto). Verificación: `pnpm build` (tsc + vite) exit 0 en cada task; verificación runtime final por el dev server.
- **Git.** Rama `feat/consola-administracion`. PR/merge a `origin` (PT-MauIT), base `master`. Cada commit termina con `Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>`.

## Review Focus

- Admin sin departamentos: la consola debe arrancar en "Workspace global" sin reventar al leer `groups[0]` o al calcular conteos sobre un arreglo vacío.
- Admin elimina el departamento que tiene abierto en la consola: la sección debe caer a "Workspace global" en vez de mostrar un grupo que ya no existe.
- Un usuario no-admin con `screen` en `'admin'` por estado colgado (p. ej. tras un cambio de sesión) nunca debe ver `AdminConsole` — `App.tsx` lo trata como `'home'`.
- Lista de noticias vacía, tanto en `NewsWall` (lectura) como en `NewsSection` (gestión): debe mostrarse el mensaje de estado vacío existente, no un grid vacío ni un error de `.map` sobre `undefined`.
- Un enlace con URL sin esquema o malformada: `LinkRow` debe mostrar el dominio usando `getDomain` (que ya tiene try/catch) tal cual existe, sin reimplementar el parseo.

---

### Task 1: Estado de navegación — `useUI.screen` y `useStore.BoardView` con `'news'`

**Files:**
- Modify: `src/store/useUI.ts`
- Modify: `src/store/useStore.ts`

**Interfaces:**
- Produces:
  - `useUI().screen: 'home' | 'admin'`, `useUI().setScreen(s: 'home' | 'admin'): void`
  - `useStore().view: 'all' | 'workspace' | 'favorites' | 'news'` (tipo `BoardView` ampliado)

- [ ] **Step 1: `useUI.ts` — agregar `screen`/`setScreen`, quitar el estado del panel de noticias**

En `src/store/useUI.ts`:
1. En `interface UIStore`, agregar `screen: 'home' | 'admin'` y la firma `setScreen: (s: 'home' | 'admin') => void`.
2. En la misma interfaz, **eliminar** `newsPanelOpen: boolean`, `openNewsPanel: () => void`, `closeNewsPanel: () => void` (conservar `newsFormOpen`/`openNewsForm`/`closeNewsForm` sin cambios — los sigue usando la gestión de noticias).
3. En el `create`, agregar `screen: 'home',` al estado inicial y `setScreen: (s) => set({ screen: s }),` junto a las demás acciones.
4. Eliminar `newsPanelOpen: false,` del estado inicial y las dos acciones `openNewsPanel`/`closeNewsPanel`.

- [ ] **Step 2: `useStore.ts` — ampliar `BoardView`**

En `src/store/useStore.ts`, cambiar:
```ts
export type BoardView = 'all' | 'workspace' | 'favorites'
```
por:
```ts
export type BoardView = 'all' | 'workspace' | 'favorites' | 'news'
```
(sin otros cambios en este archivo — `view`/`setView` ya existen y no necesitan tocarse).

- [ ] **Step 3: Verificar build**

Run: `pnpm build`
Expected: PASS (exit 0). Es esperable que aparezcan errores de "no usado"/referencias rotas en `NewsPanel.tsx` y `LiquidRail.tsx` porque todavía usan `newsPanelOpen`/`openNewsPanel`/`closeNewsPanel` — **si el build falla solo por esos dos archivos**, continuar: se corrigen en el Task 2. Si falla por otro motivo, detenerse y revisar.

- [ ] **Step 4: Commit**

```bash
git add src/store/useUI.ts src/store/useStore.ts
git commit -m "feat(nav): screen home/admin en useUI, BoardView gana 'news'"
```

---

### Task 2: Muro de noticias (`NewsWall`) — lectura a pantalla completa, para todos

**Files:**
- Create: `src/components/news/NewsWall.tsx`
- Delete: `src/components/news/NewsPanel.tsx`
- Modify: `src/components/LiquidRail.tsx`
- Modify: `src/components/Board.tsx`

**Interfaces:**
- Consumes: `useNews().items/loaded/load` (sin cambios), `useStore().view/setView` (Task 1).
- Produces: `NewsWall()` — componente sin props, se monta dentro de `Board` cuando `view === 'news'`.

- [ ] **Step 1: Borrar `NewsPanel.tsx`**

```bash
git rm src/components/news/NewsPanel.tsx
```

(Su rol de lectura lo reemplaza `NewsWall`; su rol de gestión —publicar/eliminar— se reconstruye en el Task 5 como `NewsSection`, dentro de la consola.)

- [ ] **Step 2: Crear `src/components/news/NewsWall.tsx`**

```tsx
import { useEffect } from 'react'
import { DirectNotification2 } from 'reicon-react'
import { useNews } from '../../store/useNews'

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })

/** Muro de noticias de lectura — mismo contenido para admin y miembros. */
export function NewsWall() {
  const items = useNews((s) => s.items)
  const loaded = useNews((s) => s.loaded)
  const load = useNews((s) => s.load)

  useEffect(() => {
    void load()
  }, [load])

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <DirectNotification2 size={28} className="text-slate-600" />
        <p className="mt-2.5 text-sm text-slate-400">
          {loaded ? 'No hay noticias por ahora.' : 'Cargando…'}
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {items.map((n) => (
        <article
          key={n.id}
          className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
        >
          <h3 className="font-medium text-slate-100">{n.title}</h3>
          <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-300">{n.body}</p>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
            <span>{fmtDate(n.createdAt)}</span>
            <span
              className={`rounded-full px-2 py-0.5 ${
                n.audience === 'group'
                  ? 'bg-emerald-400/15 text-emerald-300'
                  : 'bg-white/[0.06] text-slate-400'
              }`}
            >
              {n.audience === 'group' ? (n.groupName ?? 'Grupo') : 'General'}
            </span>
            {n.authorName && <span>· {n.authorName}</span>}
          </div>
        </article>
      ))}
    </div>
  )
}
```

- [ ] **Step 3: `LiquidRail.tsx` — "Noticias" pasa a ser una vista más**

En `src/components/LiquidRail.tsx`:
1. Quitar `const openNewsPanel = useUI((s) => s.openNewsPanel)` y `const newsPanelOpen = useUI((s) => s.newsPanelOpen)`.
2. Cambiar la firma de `goto` de `(v: 'all' | 'workspace' | 'favorites')` a `(v: 'all' | 'workspace' | 'favorites' | 'news')`.
3. Reemplazar:
```tsx
<RailButton label="Noticias" icon={DirectNotification2} active={newsPanelOpen} onClick={openNewsPanel} />
```
por:
```tsx
<RailButton label="Noticias" icon={DirectNotification2} active={view === 'news'} onClick={() => goto('news')} />
```
4. Si `useUI` queda sin usarse en este archivo tras el cambio, quitar su import.

- [ ] **Step 4: `Board.tsx` — ocultar `SearchBar`/`CategoryFilter` y renderizar `NewsWall` en la vista "news"**

En `src/components/Board.tsx`:
1. Agregar el import `import { NewsWall } from './news/NewsWall'` y leer `const view = useStore((s) => s.view)` junto al resto de los `useStore` existentes.
2. Envolver `<SearchBar />` y `<CategoryFilter />` en `{view !== 'news' && (<>...</>)}`.
3. En el `<main>`, cuando `view === 'news'`, renderizar `<NewsWall />` en lugar de la lógica actual de `loaded ? <LinkGrid /> : <Loader ... />` — queda:
```tsx
<main className="flex-1">
  {view === 'news' ? (
    <NewsWall />
  ) : loaded ? (
    <LinkGrid />
  ) : (
    <div className="flex justify-center py-16">
      <Loader size={24} className="animate-spin text-slate-600" />
    </div>
  )}
</main>
```
4. Quitar el import y el montaje de `<NewsPanel />` y `<NewsFormModal />` **no** se tocan en este paso — `NewsFormModal` se mantiene montado en `Board` hasta el Task 6 (se mueve a `App.tsx` recién cuando `AdminConsole` también lo necesita). Si `Board.tsx` ya no importa `NewsPanel` en ningún lado (fue borrado en el Step 1), no queda nada que quitar aquí además de verificar que no haya un import colgado.

- [ ] **Step 5: Verificar build**

Run: `pnpm build`
Expected: PASS (exit 0).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(news): muro de noticias a pantalla completa, reemplaza el modal de lectura"
```

---

### Task 3: Secciones de ajustes sin `Modal` — `GroupsSection`, `CategoriesSection`, `NewsSection`

**Files:**
- Create: `src/components/admin/GroupsSection.tsx`
- Create: `src/components/admin/CategoriesSection.tsx`
- Create: `src/components/admin/NewsSection.tsx`
- Delete: `src/components/admin/GroupsPanel.tsx`
- Delete: `src/components/modals/CategoryFormModal.tsx`

**Interfaces:**
- Consumes: `useGroups()` (sin cambios), `useStore().categories/addCategory/updateCategory/removeCategory` (sin cambios), `useNews()` (sin cambios), `useUI().openNewsForm` (sin cambios).
- Produces: `GroupsSection()`, `CategoriesSection()`, `NewsSection()` — los tres sin props, montables directamente (sin `<Modal>`).

Estos tres componentes **no se montan todavía** (eso ocurre en el Task 5, dentro de `AdminConsole`); esta task solo los crea.

- [ ] **Step 1: `GroupsSection.tsx` — copia de `GroupsPanel` sin el wrapper `Modal`**

Copiar el contenido de `src/components/admin/GroupsPanel.tsx` a `src/components/admin/GroupsSection.tsx`:
1. Quitar el import `import { Modal } from '../ui/Modal'` y las líneas `const open = useUI((s) => s.groupsPanelOpen)` / `const close = useUI((s) => s.closeGroupsPanel)` (y el import de `useUI` si queda sin uso).
2. Quitar el `useEffect` que llamaba `if (open) void load()`; reemplazarlo por `useEffect(() => { void load() }, [load])` (carga siempre al montar — ya no depende de que un modal esté abierto).
3. Reemplazar `<Modal open={open} onClose={close} title="Grupos y usuarios">...</Modal>` por un `<div className="space-y-5">...</div>` que envuelva exactamente el mismo contenido interior (las dos `<section>` de grupos y usuarios, sin cambios).
4. Renombrar la función exportada de `GroupsPanel` a `GroupsSection`.

```bash
git rm src/components/admin/GroupsPanel.tsx
```

- [ ] **Step 2: `CategoriesSection.tsx` — copia de `CategoryFormModal` sin el wrapper `Modal`**

Copiar el contenido de `src/components/modals/CategoryFormModal.tsx` a `src/components/admin/CategoriesSection.tsx`:
1. Quitar el import `import { Modal } from '../ui/Modal'` y las líneas `const open = useUI((s) => s.categoryModalOpen)` / `const close = useUI((s) => s.closeCategoryModal)` (y el import de `useUI`).
2. Reemplazar `<Modal open={open} onClose={close} title="Categorías">...</Modal>` por `<div className="space-y-4">...</div>` con el mismo contenido interior (lista de categorías + formulario, sin cambios).
3. Renombrar la función exportada de `CategoryFormModal` a `CategoriesSection`.

```bash
git rm src/components/modals/CategoryFormModal.tsx
```

- [ ] **Step 3: Crear `src/components/admin/NewsSection.tsx` — gestión de noticias (crear/eliminar)**

```tsx
import { useEffect } from 'react'
import { Plus, Trash, DirectNotification2 } from 'reicon-react'
import { useUI } from '../../store/useUI'
import { useNews } from '../../store/useNews'

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })

/** Gestión de noticias (admin): publicar y eliminar. La lectura vive en NewsWall. */
export function NewsSection() {
  const openForm = useUI((s) => s.openNewsForm)
  const items = useNews((s) => s.items)
  const loaded = useNews((s) => s.loaded)
  const load = useNews((s) => s.load)
  const remove = useNews((s) => s.remove)

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="space-y-4">
      <button
        onClick={openForm}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/[0.07]"
      >
        <Plus size={16} />
        Publicar noticia
      </button>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <DirectNotification2 size={28} className="text-slate-600" />
          <p className="mt-2.5 text-sm text-slate-400">
            {loaded ? 'No hay noticias por ahora.' : 'Cargando…'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <article
              key={n.id}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-medium text-slate-100">{n.title}</h3>
                <button
                  onClick={() => remove(n.id)}
                  className="shrink-0 rounded-md p-1 text-slate-500 transition hover:bg-red-500/15 hover:text-red-300"
                  title="Eliminar"
                >
                  <Trash size={14} />
                </button>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{n.body}</p>
              <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-500">
                <span>{fmtDate(n.createdAt)}</span>
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    n.audience === 'group'
                      ? 'bg-emerald-400/15 text-emerald-300'
                      : 'bg-white/[0.06] text-slate-400'
                  }`}
                >
                  {n.audience === 'group' ? (n.groupName ?? 'Grupo') : 'General'}
                </span>
                {n.authorName && <span>· {n.authorName}</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: Verificar build**

Run: `pnpm build`
Expected: PASS (exit 0). `GroupsSection`/`CategoriesSection`/`NewsSection` no se usan todavía en ningún lado — no deben dar error por eso (un componente exportado y no importado no es un error de TS); si aparece un error de import roto hacia `GroupsPanel.tsx`/`CategoryFormModal.tsx` desde otro archivo, se resuelve en el Task 6.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "refactor(admin): GroupsSection/CategoriesSection/NewsSection sin Modal, para la consola"
```

---

### Task 4: `LinkRow` — fila de enlace en modo gestión

**Files:**
- Create: `src/components/admin/LinkRow.tsx`

**Interfaces:**
- Consumes: `Favicon` (`src/components/ui/Favicon.tsx`, sin cambios), `getDomain` (`src/lib/url.ts`, sin cambios).
- Produces: `LinkRow({ link: LinkItem, onEdit: () => void, onRemove: () => void })`.

- [ ] **Step 1: Crear `src/components/admin/LinkRow.tsx`**

```tsx
import { Pen, Trash } from 'reicon-react'
import type { LinkItem } from '../../types'
import { getDomain } from '../../lib/url'
import { Favicon } from '../ui/Favicon'

interface LinkRowProps {
  link: LinkItem
  onEdit: () => void
  onRemove: () => void
}

/** Fila de enlace en modo gestión (consola de administración) — editar/eliminar siempre visibles. */
export function LinkRow({ link, onEdit, onRemove }: LinkRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/10 text-xs font-semibold text-slate-200">
        <Favicon url={link.url} title={link.title} imgClassName="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-slate-100">{link.title}</p>
        <p className="truncate text-xs text-slate-500">{getDomain(link.url)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          onClick={onEdit}
          className="rounded-md p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-slate-200"
          title="Editar"
        >
          <Pen size={14} />
        </button>
        <button
          onClick={onRemove}
          className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-500/15 hover:text-red-300"
          title="Eliminar"
        >
          <Trash size={14} />
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verificar build**

Run: `pnpm build`
Expected: PASS (exit 0).

- [ ] **Step 3: Commit**

```bash
git add src/components/admin/LinkRow.tsx
git commit -m "feat(admin): componente LinkRow para la consola"
```

---

### Task 5: `AdminConsole` — layout de sidebar + panel

**Files:**
- Create: `src/components/AdminConsole.tsx`

**Interfaces:**
- Consumes: `useUI().setScreen` (Task 1), `useUI().openAddLink/openEditLink` (sin cambios), `useGroups()` (sin cambios), `useStore().links/groupLinks/removeLink` (sin cambios), `LinkRow` (Task 4), `GroupsSection`/`CategoriesSection`/`NewsSection` (Task 3), `ImageSourcePanel` (sin cambios).
- Produces: `AdminConsole()` — sin props.

- [ ] **Step 1: Crear `src/components/AdminConsole.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { ArrowLeft, Plus } from 'reicon-react'
import type { LinkItem } from '../types'
import { useUI } from '../store/useUI'
import { useStore } from '../store/useStore'
import { useGroups } from '../store/useGroups'
import { LinkRow } from './admin/LinkRow'
import { GroupsSection } from './admin/GroupsSection'
import { CategoriesSection } from './admin/CategoriesSection'
import { NewsSection } from './admin/NewsSection'
import { ImageSourcePanel } from './settings/ImageSourcePanel'

type Section =
  | { kind: 'dept'; id: string }
  | { kind: 'workspace' }
  | { kind: 'categories' }
  | { kind: 'groups' }
  | { kind: 'news' }
  | { kind: 'background' }

const navItem = (active: boolean) =>
  `rounded-xl px-2.5 py-2 text-sm transition ${
    active
      ? 'bg-white/10 font-semibold text-white'
      : 'text-slate-300 hover:bg-white/[0.06]'
  }`

export function AdminConsole() {
  const setScreen = useUI((s) => s.setScreen)
  const openAddLink = useUI((s) => s.openAddLink)
  const openEditLink = useUI((s) => s.openEditLink)

  const links = useStore((s) => s.links)
  const groupLinks = useStore((s) => s.groupLinks)
  const removeLink = useStore((s) => s.removeLink)

  const groups = useGroups((s) => s.groups)
  const users = useGroups((s) => s.users)
  const loadGroups = useGroups((s) => s.load)
  const addGroup = useGroups((s) => s.addGroup)

  const [section, setSection] = useState<Section>({ kind: 'workspace' })
  const [addingDept, setAddingDept] = useState(false)
  const [deptName, setDeptName] = useState('')

  useEffect(() => {
    void loadGroups()
  }, [loadGroups])

  // Si el departamento abierto deja de existir (lo borraron), cae a Workspace global.
  useEffect(() => {
    if (section.kind === 'dept' && !groups.some((g) => g.id === section.id)) {
      setSection({ kind: 'workspace' })
    }
  }, [groups, section])

  const createDept = async () => {
    const name = deptName.trim()
    if (!name) return
    setDeptName('')
    setAddingDept(false)
    await addGroup(name)
  }

  return (
    <div className="flex min-h-screen bg-[#0c0e13] text-slate-100">
      {/* Sidebar */}
      <div className="flex w-64 shrink-0 flex-col gap-6 border-r border-white/10 p-5">
        <button
          onClick={() => setScreen('home')}
          className="flex items-center gap-2 self-start text-sm text-slate-400 transition hover:text-slate-200"
        >
          <ArrowLeft size={15} />
          Volver al Inicio
        </button>

        <div>
          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Departamentos
          </p>
          <div className="flex flex-col gap-0.5">
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => setSection({ kind: 'dept', id: g.id })}
                className={navItem(section.kind === 'dept' && section.id === g.id)}
              >
                {g.name}
              </button>
            ))}
            {addingDept ? (
              <div className="mt-1 flex gap-1.5 px-1">
                <input
                  autoFocus
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && createDept()}
                  placeholder="Nombre"
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-white/25"
                />
                <button
                  onClick={createDept}
                  className="rounded-lg bg-white/10 px-2 text-slate-200 transition hover:bg-white/15"
                >
                  <Plus size={14} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAddingDept(true)}
                className="rounded-xl px-2.5 py-2 text-left text-sm text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-300"
              >
                + Nuevo departamento
              </button>
            )}
          </div>
        </div>

        <div>
          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Workspace global
          </p>
          <button
            onClick={() => setSection({ kind: 'workspace' })}
            className={navItem(section.kind === 'workspace')}
          >
            Enlaces base
          </button>
        </div>

        <div>
          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Ajustes
          </p>
          <div className="flex flex-col gap-0.5">
            <button onClick={() => setSection({ kind: 'categories' })} className={navItem(section.kind === 'categories')}>
              Categorías
            </button>
            <button onClick={() => setSection({ kind: 'groups' })} className={navItem(section.kind === 'groups')}>
              Grupos y usuarios
            </button>
            <button onClick={() => setSection({ kind: 'news' })} className={navItem(section.kind === 'news')}>
              Noticias
            </button>
            <button onClick={() => setSection({ kind: 'background' })} className={navItem(section.kind === 'background')}>
              Fondo
            </button>
          </div>
        </div>
      </div>

      {/* Panel derecho */}
      <div className="flex-1 overflow-y-auto p-8">
        {(section.kind === 'dept' || section.kind === 'workspace') && (
          <LinksPane
            title={section.kind === 'workspace' ? 'Workspace global' : groups.find((g) => g.id === section.id)?.name ?? ''}
            items={section.kind === 'workspace' ? links : groupLinks.find((gl) => gl.group.id === section.id)?.links ?? []}
            peopleCount={
              section.kind === 'dept'
                ? users.filter((u) => u.groups.some((g) => g.id === section.id)).length
                : null
            }
            onAdd={() =>
              openAddLink('workspace', '', section.kind === 'dept' ? [section.id] : [])
            }
            onEdit={(id) => openEditLink('workspace', id)}
            onRemove={removeLink}
          />
        )}
        {section.kind === 'categories' && <CategoriesSection />}
        {section.kind === 'groups' && <GroupsSection />}
        {section.kind === 'news' && <NewsSection />}
        {section.kind === 'background' && <ImageSourcePanel />}
      </div>
    </div>
  )
}

interface LinksPaneProps {
  title: string
  items: LinkItem[]
  peopleCount: number | null
  onAdd: () => void
  onEdit: (id: string) => void
  onRemove: (id: string) => void
}

function LinksPane({ title, items, peopleCount, onAdd, onEdit, onRemove }: LinksPaneProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-100">{title}</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {items.length} enlace{items.length === 1 ? '' : 's'}
            {peopleCount !== null && ` · ${peopleCount} persona${peopleCount === 1 ? '' : 's'} en este grupo`}
          </p>
        </div>
        <button
          onClick={onAdd}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-400"
        >
          <Plus size={16} />
          Agregar enlace
        </button>
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500">
          Aún no hay enlaces aquí. Agrega el primero.
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((link) => (
            <LinkRow
              key={link.id}
              link={link}
              onEdit={() => onEdit(link.id)}
              onRemove={() => onRemove(link.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verificar build**

Run: `pnpm build`
Expected: PASS (exit 0).

- [ ] **Step 3: Commit**

```bash
git add src/components/AdminConsole.tsx
git commit -m "feat(admin): AdminConsole — sidebar de departamentos y ajustes"
```

---

### Task 6: Montar `AdminConsole` — `App.tsx`, botón en `LiquidRail`, modales globales

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/LiquidRail.tsx`
- Modify: `src/components/Board.tsx`

**Interfaces:**
- Consumes: `AdminConsole` (Task 5), `useUI().screen` (Task 1), `useAuth().user?.role`.

- [ ] **Step 1: `Board.tsx` — quitar `LinkFormModal` y `NewsFormModal` de aquí (se mueven a `App.tsx`)**

En `src/components/Board.tsx`:
1. Quitar los imports `import { LinkFormModal } from './modals/LinkFormModal'` y `import { NewsFormModal } from './news/NewsFormModal'`.
2. Quitar `<LinkFormModal />` y `<NewsFormModal />` del JSX (ambos los sigue usando `AdminConsole`, por eso se elevan a `App.tsx`, fuera de `Board`).
3. Quitar también `<SettingsFab />` y su import, `<GroupsPanel />` y su import, `<CategoryFormModal />` y su import (ya no existen esos dos últimos componentes desde el Task 3 — si quedó algún import colgando hacia los archivos borrados, quitarlo aquí).

- [ ] **Step 2: `App.tsx` — bifurcar `Board`/`AdminConsole` y montar los modales globales**

En `src/App.tsx`:
```tsx
import { useEffect } from 'react'
import { useAuth } from './store/useAuth'
import { useUI } from './store/useUI'
import { Background } from './components/Background'
import { Splash } from './components/Splash'
import { LoginGate } from './components/LoginGate'
import { Board } from './components/Board'
import { AdminConsole } from './components/AdminConsole'
import { LinkFormModal } from './components/modals/LinkFormModal'
import { NewsFormModal } from './components/news/NewsFormModal'

function App() {
  const status = useAuth((s) => s.status)
  const check = useAuth((s) => s.check)
  const isAdmin = useAuth((s) => s.user?.role === 'admin')
  const screen = useUI((s) => s.screen)

  useEffect(() => {
    void check()
  }, [check])

  const showAdmin = status === 'authed' && isAdmin && screen === 'admin'

  return (
    <>
      <Background />
      {status === 'checking' && <Splash />}
      {status === 'anon' && <LoginGate />}
      {status === 'authed' && (showAdmin ? <AdminConsole /> : <Board />)}
      {status === 'authed' && (
        <>
          <LinkFormModal />
          <NewsFormModal />
        </>
      )}
    </>
  )
}

export default App
```

(`showAdmin` exige `isAdmin` además de `screen === 'admin'`: si un no-admin llegara con `screen` colgado en `'admin'`, de todas formas ve `Board` — ver Review Focus.)

- [ ] **Step 3: `LiquidRail.tsx` — botón "Administración" (solo admin)**

En `src/components/LiquidRail.tsx`:
1. Agregar los imports que falten: `Shield` de `reicon-react`, `useAuth` de `../store/useAuth`, `useUI` de `../store/useUI`.
2. Dentro de `LiquidRail`, agregar:
```tsx
  const isAdmin = useAuth((s) => s.user?.role === 'admin')
  const setScreen = useUI((s) => s.setScreen)
```
3. Agregar, después del botón "Noticias":
```tsx
        {isAdmin && (
          <>
            <div className="my-0.5 h-px w-7 bg-white/10" />
            <RailButton
              label="Administración"
              icon={Shield}
              onClick={() => setScreen('admin')}
            />
          </>
        )}
```

- [ ] **Step 4: Verificar build**

Run: `pnpm build`
Expected: PASS (exit 0). No deben quedar referencias a `SettingsFab`, `GroupsPanel` ni `CategoryFormModal` (archivos ya borrados en tasks previas).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(admin): monta AdminConsole, boton Administracion en el rail"
```

---

### Task 7: Limpiar el home — revertir gestión inline, borrar `SettingsFab`/`DeptTabs`

**Files:**
- Modify: `src/components/LinkGrid.tsx`
- Modify: `src/components/LinkCard.tsx`
- Modify: `src/components/CategoryFilter.tsx`
- Delete: `src/components/SettingsFab.tsx`
- Delete: `src/components/DeptTabs.tsx`

**Interfaces:**
- Ninguna nueva — esta task solo quita código.

- [ ] **Step 1: `LinkCard.tsx` — una sola regla de gestión**

En `src/components/LinkCard.tsx`:
1. Quitar el import `import { useAuth } from '../store/useAuth'` y la línea `const isAdmin = useAuth((s) => s.user?.role === 'admin')`.
2. Cambiar `const canManage = kind === 'favorite' || isAdmin` por:
```tsx
  const canManage = kind === 'favorite'
```

- [ ] **Step 2: `LinkGrid.tsx` — quitar la bifurcación admin**

En `src/components/LinkGrid.tsx`:
1. Quitar los imports `useAuth`, `useGroups` y `DeptTabs`.
2. Quitar las líneas `const isAdmin = ...`, `const activeDept = ...`, `const setActiveDept = ...`, `const groups = ...`, `const loadGroups = ...`, el `useEffect` que llama `loadGroups`, y `const effectiveDept = ...`.
3. En la sección WORKSPACE, `canAdd={isAdmin}` vuelve a `canAdd={false}`, y el texto de `emptyLabel` vuelve a ser fijo: `'El administrador aún no agregó herramientas.'` (sin el condicional por rol).
4. Quitar por completo el bloque `{/* Admin: tags de departamento ... */}` (el que renderiza `<DeptTabs>` + la `Section` del `effectiveDept`).
5. En el bloque `{/* Miembro: secciones apiladas ... */}`, quitar la condición `!isAdmin &&` (queda solo `showWorkspace && groupLinks.some(...)`), ya que ahora es el único camino para todos los usuarios.

- [ ] **Step 3: `CategoryFilter.tsx` — quitar "+ Agregar"**

En `src/components/CategoryFilter.tsx`:
1. Quitar los imports `useAuth` y `useUI` (y `Plus` de `reicon-react` si queda sin uso).
2. Quitar las líneas `const openCategoryModal = ...` y `const isAdmin = ...`.
3. Quitar el bloque `{isAdmin && (<button onClick={openCategoryModal}>...Agregar</button>)}`.

- [ ] **Step 4: Borrar `SettingsFab.tsx` y `DeptTabs.tsx`**

```bash
git rm src/components/SettingsFab.tsx src/components/DeptTabs.tsx
```

- [ ] **Step 5: Verificar build**

Run: `pnpm build`
Expected: PASS (exit 0; sin imports ni variables sin usar).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "refactor(home): revierte gestion inline del admin; home igual para todos"
```

---

### Task 8: Verificación runtime

**Files:** ninguno (verificación).

**Prerequisitos:** Postgres local + dev server (ver `SETUP.md`). El login lo hace el usuario (no se ingresan contraseñas por automatización).

- [ ] **Step 1: Build de producción**

Run: `pnpm build`
Expected: PASS.

- [ ] **Step 2: Revisar como admin**

- El home (Inicio/Workspace/Favoritos) se ve **igual que el de un miembro**: sin tags de departamento, sin lápiz/basura en las tarjetas de Workspace, sin "+ Agregar" en categorías, sin engranaje flotante.
- El rail muestra un botón nuevo "Administración" (con separador antes), que no aparece para un usuario sin rol admin.
- Al entrar a Administración: el sidebar lista los departamentos, Workspace global y Ajustes; arranca en "Workspace global".
- Click en un departamento muestra sus enlaces; "Agregar enlace" abre el modal con ese departamento preseleccionado; editar/eliminar funcionan.
- "Categorías", "Grupos y usuarios", "Noticias" (publicar y eliminar) y "Fondo" funcionan igual que antes, ahora dentro de la consola.
- "+ Nuevo departamento" crea un grupo y aparece en la lista.
- Eliminar el departamento abierto hace caer la vista a "Workspace global".
- "Volver al Inicio" regresa al home.
- El botón "Noticias" del rail muestra el muro de noticias a pantalla completa (ya no un modal).

- [ ] **Step 3: Revisar como miembro (si es posible)**

- El home se ve igual que antes de este cambio: Workspace de solo lectura + secciones de sus grupos + Favoritos, sin ningún control de gestión.
- "Noticias" en el rail muestra el mismo muro de noticias que ve el admin (solo lectura).
- No hay forma de llegar a "Administración".

## Notas de despliegue

- Frontend-only: sin migración ni backup especial.
- PR contra `origin` (PT-MauIT), base `master`. Merge a `master` para producción.
