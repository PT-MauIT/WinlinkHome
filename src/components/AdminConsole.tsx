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
  `rounded-xl px-2.5 py-2 text-left text-sm transition ${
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
    <div className="flex h-screen flex-col overflow-hidden bg-[#0c0e13] text-slate-100 md:flex-row">
      {/* Sidebar */}
      <div className="flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-b border-white/10 p-5 md:h-full md:w-64 md:border-b-0 md:border-r">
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
      <div className="flex-1 overflow-y-auto p-5 sm:p-8">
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
