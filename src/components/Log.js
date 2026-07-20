import { useState, useEffect, useCallback } from 'react'
import { getIdentifiers } from '../lib/supabase'

export default function Log() {
  const [records, setRecords] = useState([])
  const [count, setCount] = useState(0)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const PER_PAGE = 100

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data, count: total } = await getIdentifiers({
        status: filter,
        limit: PER_PAGE,
        offset: page * PER_PAGE,
      })
      setRecords(data || [])
      setCount(total || 0)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [filter, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(0) }, [filter])

  function exportCSV() {
    const header = 'identifier,prefix,status,reserved_by,created_at'
    const rows = records.map(r =>
      [r.identifier, r.prefix, r.status, r.reserved_by || '', r.created_at || ''].join(',')
    )
    const csv = [header, ...rows].join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv,' + encodeURIComponent(csv)
    a.download = `fi-identifiers-${filter}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  function formatDate(iso) {
    if (!iso) return '—'
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return (
    <div>
      <div style={s.toolbar}>
        <p style={s.total}>{count.toLocaleString()} record{count !== 1 ? 's' : ''}</p>
        <div style={s.toolbarRight}>
          <select value={filter} onChange={e => setFilter(e.target.value)} style={s.select}>
            <option value="all">All</option>
            <option value="locked">Reserved</option>
            <option value="imported">Imported</option>
          </select>
          <button style={s.btn} onClick={exportCSV} disabled={loading || records.length === 0}>
            Export CSV
          </button>
        </div>
      </div>

      <div style={s.table}>
        <div style={s.headerRow}>
          <span>Identifier</span>
          <span>Prefix</span>
          <span>Status</span>
          <span>Reserved by</span>
          <span>Date</span>
        </div>

        {loading && (
          <div style={s.empty}>Loading…</div>
        )}

        {!loading && records.length === 0 && (
          <div style={s.empty}>No records yet.</div>
        )}

        {!loading && records.map(r => (
          <div key={r.identifier} style={s.row}>
            <span style={s.mono}>{r.identifier}</span>
            <span style={s.dim}>{r.prefix}</span>
            <span>
              <span style={{ ...s.badge, ...(r.status === 'locked' ? s.badgeLocked : s.badgeImported) }}>
                {r.status === 'locked' ? '✓ Reserved' : 'Imported'}
              </span>
            </span>
            <span style={s.dim}>{r.reserved_by || '—'}</span>
            <span style={s.dim}>{formatDate(r.created_at)}</span>
          </div>
        ))}
      </div>

      {count > PER_PAGE && (
        <div style={s.pagination}>
          <button style={s.btn} onClick={() => setPage(p => p - 1)} disabled={page === 0}>
            ← Previous
          </button>
          <span style={s.pageInfo}>
            {page * PER_PAGE + 1}–{Math.min((page + 1) * PER_PAGE, count)} of {count.toLocaleString()}
          </span>
          <button style={s.btn} onClick={() => setPage(p => p + 1)} disabled={(page + 1) * PER_PAGE >= count}>
            Next →
          </button>
        </div>
      )}
    </div>
  )
}

const s = {
  toolbar: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  total: { fontSize: 14, color: '#555', fontFamily: 'system-ui, sans-serif' },
  toolbarRight: { display: 'flex', gap: 8, alignItems: 'center' },
  select: {
    padding: '7px 10px', border: '1px solid #d8d5ce', borderRadius: 6,
    fontSize: 13, fontFamily: 'system-ui, sans-serif', background: '#fff',
  },
  btn: {
    background: 'none', color: '#1a1a1a', border: '1px solid #d8d5ce',
    borderRadius: 6, padding: '7px 14px', fontSize: 13, cursor: 'pointer',
    fontFamily: 'system-ui, sans-serif',
  },
  table: {
    background: '#fff', border: '1px solid #e0ddd6', borderRadius: 12, overflow: 'hidden',
  },
  headerRow: {
    display: 'grid', gridTemplateColumns: '1.5fr 0.6fr 0.8fr 1.2fr 0.8fr',
    padding: '10px 16px', background: '#f5f4f0',
    fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
    letterSpacing: '0.05em', color: '#888', fontFamily: 'system-ui, sans-serif',
    gap: 8,
  },
  row: {
    display: 'grid', gridTemplateColumns: '1.5fr 0.6fr 0.8fr 1.2fr 0.8fr',
    padding: '11px 16px', borderTop: '1px solid #f0ede8',
    fontSize: 13, alignItems: 'center', gap: 8,
    fontFamily: 'system-ui, sans-serif',
  },
  mono: { fontFamily: 'Georgia, serif', fontWeight: 600, letterSpacing: 1, fontSize: 13 },
  dim: { color: '#666' },
  badge: {
    display: 'inline-block', fontSize: 11, padding: '2px 8px',
    borderRadius: 4, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.03em',
  },
  badgeLocked: { background: '#d1f0e0', color: '#155724' },
  badgeImported: { background: '#d1f0e0', color: '#155724' },
  empty: {
    padding: '2rem', textAlign: 'center', fontSize: 13,
    color: '#888', fontFamily: 'system-ui, sans-serif',
  },
  pagination: {
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    gap: 16, marginTop: 16,
  },
  pageInfo: { fontSize: 13, color: '#666', fontFamily: 'system-ui, sans-serif' },
}
