import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Empty } from './ui'

/**
 * columns: [{ key, label, render?(row), className? }]
 * searchKeys: array fungsi/kunci untuk pencarian sisi klien.
 */
export default function DataTable({ columns, rows, pageSize = 10, searchKeys, searchPlaceholder = 'Cari…', empty, toolbar }) {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    if (!searchKeys || !q.trim()) return rows
    const needle = q.toLowerCase()
    return rows.filter((r) => searchKeys.some((k) => String(typeof k === 'function' ? k(r) : r[k] ?? '').toLowerCase().includes(needle)))
  }, [rows, q, searchKeys])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  useEffect(() => { if (page > pages) setPage(pages) }, [page, pages])
  useEffect(() => { setPage(1) }, [q])
  const slice = filtered.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="panel overflow-hidden">
      {(searchKeys || toolbar) && (
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-white/5 no-print">
          {searchKeys && (
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <input className="input !pl-9" placeholder={searchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
          {toolbar}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr>{columns.map((c) => <th key={c.key} className={`th ${c.className || ''}`}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {slice.map((row, i) => (
              <tr key={row.id ?? i} className="hover:bg-white/[.03] transition-colors">
                {columns.map((c) => <td key={c.key} className={`td ${c.className || ''}`}>{c.render ? c.render(row) : row[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {slice.length === 0 && <Empty text={empty} />}
      </div>
      {filtered.length > pageSize && (
        <div className="flex items-center justify-between p-3 text-sm text-mute border-t border-white/5 no-print">
          <span>{filtered.length} data</span>
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={14} /></button>
            <span>{page} / {pages}</span>
            <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </div>
  )
}
