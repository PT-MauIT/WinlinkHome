import { useEffect, useMemo } from 'react'
import { DirectNotification2 } from 'reicon-react'
import { useNews } from '../../store/useNews'
import { useStore } from '../../store/useStore'

const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })

/** Muro de noticias de lectura — mismo contenido para admin y miembros.
 *  El server le da al admin todas las noticias (las necesita NewsSection, en
 *  la consola, para gestionarlas); acá se filtra a lo que vería un miembro:
 *  generales + las de los grupos propios. */
export function NewsWall() {
  const allItems = useNews((s) => s.items)
  const loaded = useNews((s) => s.loaded)
  const load = useNews((s) => s.load)
  const myGroupIds = useStore((s) => s.myGroupIds)

  useEffect(() => {
    void load()
  }, [load])

  const items = useMemo(
    () =>
      allItems.filter(
        (n) => n.audience === 'general' || (n.groupId !== null && myGroupIds.includes(n.groupId)),
      ),
    [allItems, myGroupIds],
  )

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
