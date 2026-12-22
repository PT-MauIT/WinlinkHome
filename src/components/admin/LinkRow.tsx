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
