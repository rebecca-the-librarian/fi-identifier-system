import { useState } from 'react'
import { insertIdentifiers, updateCounter } from '../lib/supabase'

const MAX_LEN = 10

function pad(n, digits) {
  return String(n).padStart(digits, '0')
}

function formatId(prefix, counter) {
  const digits = MAX_LEN - prefix.length
  return prefix + pad(counter, digits)
}

export default function Batch({ prefixes, onRefresh, user }) {
  const [selectedPrefix, setSelectedPrefix] = useState(prefixes[0]?.name || 'FI')
  const [count, setCount] = useState(10)
  const [reservedBy, setReservedBy] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const prefix = prefixes.find(p => p.name === selectedPrefix) || prefixes[0]

  async function reserve() {
    if (!prefix) return
    const n = Math.max(1, Math.min(500, parseInt(count) || 10))
    const by = reservedBy.trim() || user.email
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const ids = []
      let c = prefix.counter
      for (let i = 0; i < n; i++) {
        ids.push(formatId(prefix.name, c++))
      }
      await insertIdentifiers(ids.map(id => ({
        identifier: id,
        prefix: prefix.name,
        status: 'locked',
        reserved_by: by,
      })))
      await updateCounter(prefix.name, prefix.counter + n)
      setResult({ ids, by, prefix: prefix.name })
      onRefresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function copyAll() {
    if (!result) return
    navigator.clipboard?.writeText(result.ids.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  function downloadCSV() {
    if (!result) return
    const rows = [['identifier', 'prefix', 'reserved_by'], ...result.ids.map(id => [id, result.prefix, result.by])]
    const csv = rows.map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv,' + encodeURIComponent(csv)
    a.download = `fi-batch-${result.prefix}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <div>
      <div style={s.card}>
        <div style={s.row}>
          <div style={s.field}>
            <label style={s.label}>Prefix</label>
            <select value={selectedPrefix} onChange={e => setSelectedPrefix(e.target.value)} style={s.select}>
              {prefixes.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div style={s.field}>
            <label style={s.label}>How many? (max 500)</label>
            <input
              type="number" value={count} min={1} max={500}
              onChange={e => setCount(e.target.value)}
              style={s.input}
            />
          </div>
        </div>

        <div style={s.field}>
          <label style={s.label}>Reserved by</label>
          <input
            type="text" value={reservedBy}
            onChange={e => setReservedBy(e.target.value)}
            placeholder={user.email}
            style={s.input}
          />
        </div>

        {prefix && (
          <div style={s.preview}>
            <span style={s.previewLabel}>Range preview: </span>
            <span style={s.mono}>{formatId(prefix.name, prefix.counter)}</span>
            <span style={s.previewLabel}> → </span>
            <span style={s.mono}>{formatId(prefix.name, prefix.counter + Math.max(1, parseInt(count) || 1) - 1)}</span>
          </div>
        )}

        {error && <div style={s.error}>{error}</div>}

        <button style={s.btnPrimary} onClick={reserve} disabled={loading}>
          {loading ? 'Reserving…' : `Reserve ${count || '?'} identifiers`}
        </button>
      </div>

      {result && (
        <div style={s.result}>
          <div style={s.resultHeader}>
            <div>
              <p style={s.resultTitle}>✓ {result.ids.length} identifiers reserved for {result.by}</p>
              <p style={s.resultSub}>{result.ids[0]} → {result.ids[result.ids.length - 1]}</p>
            </div>
            <div style={s.resultBtns}>
              <button style={s.btn} onClick={copyAll}>
                {copied ? '✓ Copied' : 'Copy all'}
              </button>
              <button style={s.btn} onClick={downloadCSV}>Download CSV</button>
            </div>
          </div>
          <div style={s.idList}>
            {result.ids.map(id => <div key={id} style={s.idRow}>{id}</div>)}
          </div>
        </div>
      )}
    </div>
  )
}

const s = {
  card: {
    background: '#fff', border: '1px solid #e0ddd6',
    borderRadius: 12, padding: '1.5rem', marginBottom: 16,
  },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, color: '#666', display: 'block', marginBottom: 6, fontFamily: 'system-ui, sans-serif' },
  select: {
    width: '100%', padding: '9px 12px', border: '1px solid #d8d5ce',
    borderRadius: 6, fontSize: 14, fontFamily: 'system-ui, sans-serif', background: '#fff',
  },
  input: {
    width: '100%', padding: '9px 12px', border: '1px solid #d8d5ce',
    borderRadius: 6, fontSize: 14, fontFamily: 'system-ui, sans-serif',
    boxSizing: 'border-box',
  },
  preview: {
    background: '#f5f4f0', borderRadius: 6, padding: '10px 14px',
    fontSize: 13, marginBottom: 16, fontFamily: 'system-ui, sans-serif',
  },
  previewLabel: { color: '#888' },
  mono: { fontFamily: 'Georgia, serif', fontWeight: 600 },
  error: {
    background: '#fff0f0', color: '#c0392b', borderRadius: 6,
    padding: '8px 12px', fontSize: 13, marginBottom: 12, fontFamily: 'system-ui, sans-serif',
  },
  btnPrimary: {
    background: '#1a1a1a', color: '#fff', border: 'none', borderRadius: 6,
    padding: '9px 20px', fontSize: 14, cursor: 'pointer', fontFamily: 'system-ui, sans-serif',
  },
  btn: {
    background: 'none', color: '#1a1a1a', border: '1px solid #d8d5ce',
    borderRadius: 6, padding: '7px 14px', fontSize: 13, cursor: 'pointer',
    fontFamily: 'system-ui, sans-serif',
  },
  result: {
    background: '#fff', border: '1px solid #e0ddd6', borderRadius: 12, padding: '1.25rem 1.5rem',
  },
  resultHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    marginBottom: 12, gap: 12, flexWrap: 'wrap',
  },
  resultTitle: { fontSize: 14, fontWeight: 600, color: '#27ae60', marginBottom: 4, fontFamily: 'system-ui, sans-serif' },
  resultSub: { fontSize: 13, color: '#888', fontFamily: 'Georgia, serif' },
  resultBtns: { display: 'flex', gap: 8, flexShrink: 0 },
  idList: {
    maxHeight: 200, overflowY: 'auto', background: '#f5f4f0',
    borderRadius: 6, padding: '10px 14px',
  },
  idRow: {
    fontFamily: 'Georgia, serif', fontSize: 13, letterSpacing: 1,
    padding: '3px 0', color: '#1a1a1a',
  },
}
