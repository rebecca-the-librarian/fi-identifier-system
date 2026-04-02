import { useState } from 'react'
import { addPrefix } from '../lib/supabase'

const MAX_LEN = 10

function pad(n, digits) {
  return String(n).padStart(digits, '0')
}

function formatId(prefix, counter) {
  const digits = MAX_LEN - prefix.length
  return prefix + pad(counter, digits)
}

export default function Prefixes({ prefixes, onRefresh }) {
  const [name, setName] = useState('')
  const [startAt, setStartAt] = useState(26000001)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleAdd() {
    const p = name.trim().toUpperCase()
    setError('')
    setSuccess('')

    if (!p || p.length < 2) { setError('Prefix must be at least 2 characters.'); return }
    if (p.length > 8) { setError('Prefix too long — must be 8 characters or fewer to leave room for sequence digits.'); return }
    if (!/^[A-Z]+$/.test(p)) { setError('Prefix must be letters only (A–Z).'); return }
    if (prefixes.find(x => x.name === p)) { setError(`Prefix ${p} already exists.`); return }

    setLoading(true)
    try {
      await addPrefix(p, parseInt(startAt) || 1)
      setSuccess(`Added ${p} — next ID will be ${formatId(p, parseInt(startAt) || 1)}`)
      setName('')
      setStartAt(26000001)
      onRefresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div style={s.card}>
        <p style={s.sectionTitle}>Active prefixes</p>
        {prefixes.map(p => {
          const digits = MAX_LEN - p.name.length
          const next = formatId(p.name, p.counter)
          return (
            <div key={p.name} style={s.prefixRow}>
              <div>
                <span style={s.prefixName}>{p.name}</span>
                <span style={s.prefixMeta}>{digits}-digit sequence · {10} characters total</span>
              </div>
              <div style={s.prefixRight}>
                <span style={s.prefixLabel}>Next ID</span>
                <span style={s.prefixNext}>{next}</span>
              </div>
            </div>
          )
        })}
        {prefixes.length === 0 && (
          <p style={s.empty}>No prefixes yet — add one below.</p>
        )}
      </div>

      <div style={s.card}>
        <p style={s.sectionTitle}>Add new prefix</p>

        <div style={s.row}>
          <div style={s.field}>
            <label style={s.label}>Prefix (letters only, e.g. FISMS)</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              placeholder="FISMS"
              maxLength={8}
              style={s.input}
            />
            {name.length > 0 && (
              <p style={s.hint}>
                Full ID will be {MAX_LEN} chars: {name} + {MAX_LEN - name.length} digits
                {MAX_LEN - name.length < 2 ? ' — too few digits, shorten the prefix' : ''}
              </p>
            )}
          </div>
          <div style={s.field}>
            <label style={s.label}>Start sequence at</label>
            <input
              type="number"
              value={startAt}
              onChange={e => setStartAt(e.target.value)}
              min={1}
              style={s.input}
            />
            <p style={s.hint}>Starting at 26000001 keeps the convention of "26" as the year prefix.</p>
          </div>
        </div>

        {name.length > 0 && name.length <= 8 && MAX_LEN - name.length >= 2 && (
          <div style={s.preview}>
            <span style={s.previewLabel}>First ID would be: </span>
            <span style={s.mono}>{formatId(name, parseInt(startAt) || 1)}</span>
          </div>
        )}

        {error && <div style={s.error}>{error}</div>}
        {success && <div style={s.successMsg}>{success}</div>}

        <button style={s.btnPrimary} onClick={handleAdd} disabled={loading}>
          {loading ? 'Adding…' : 'Add prefix'}
        </button>
      </div>

      <div style={s.infoCard}>
        <p style={s.infoTitle}>How prefixes work</p>
        <p style={s.infoText}>
          Every identifier is exactly 10 characters. The prefix takes the first
          N characters; the sequence fills the rest with zero-padded numbers.
          So <code>FI</code> (2 chars) gets an 8-digit sequence, while <code>FISP</code> (4 chars)
          gets a 6-digit sequence. All sequences are completely independent.
        </p>
      </div>
    </div>
  )
}

const s = {
  card: {
    background: '#fff', border: '1px solid #e0ddd6',
    borderRadius: 12, padding: '1.5rem', marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14, fontWeight: 600, marginBottom: 16,
    fontFamily: 'system-ui, sans-serif', color: '#1a1a1a',
  },
  prefixRow: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '14px 0', borderBottom: '1px solid #f0ede8',
  },
  prefixName: {
    fontFamily: 'Georgia, serif', fontSize: 18, fontWeight: 700,
    letterSpacing: 2, marginRight: 12,
  },
  prefixMeta: { fontSize: 12, color: '#aaa', fontFamily: 'system-ui, sans-serif' },
  prefixRight: { textAlign: 'right' },
  prefixLabel: { fontSize: 11, color: '#aaa', display: 'block', marginBottom: 2, fontFamily: 'system-ui, sans-serif' },
  prefixNext: { fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 600, letterSpacing: 1 },
  empty: { fontSize: 13, color: '#aaa', fontFamily: 'system-ui, sans-serif' },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, color: '#666', display: 'block', marginBottom: 6, fontFamily: 'system-ui, sans-serif' },
  input: {
    width: '100%', padding: '9px 12px', border: '1px solid #d8d5ce',
    borderRadius: 6, fontSize: 14, fontFamily: 'system-ui, sans-serif',
    boxSizing: 'border-box',
  },
  hint: { fontSize: 12, color: '#999', marginTop: 5, fontFamily: 'system-ui, sans-serif' },
  preview: {
    background: '#f5f4f0', borderRadius: 6, padding: '10px 14px',
    fontSize: 13, marginBottom: 16, fontFamily: 'system-ui, sans-serif',
  },
  previewLabel: { color: '#888' },
  mono: { fontFamily: 'Georgia, serif', fontWeight: 600 },
  error: {
    background: '#fff0f0', color: '#c0392b', borderRadius: 6,
    padding: '8px 12px', fontSize: 13, marginBottom: 12,
    fontFamily: 'system-ui, sans-serif',
  },
  successMsg: {
    background: '#eafaf1', color: '#1e8449', borderRadius: 6,
    padding: '8px 12px', fontSize: 13, marginBottom: 12,
    fontFamily: 'system-ui, sans-serif',
  },
  btnPrimary: {
    background: '#1a1a1a', color: '#fff', border: 'none', borderRadius: 6,
    padding: '9px 20px', fontSize: 14, cursor: 'pointer',
    fontFamily: 'system-ui, sans-serif',
  },
  infoCard: { background: '#f5f4f0', borderRadius: 12, padding: '1.25rem 1.5rem' },
  infoTitle: { fontSize: 13, fontWeight: 600, marginBottom: 8, fontFamily: 'system-ui, sans-serif' },
  infoText: { fontSize: 13, color: '#555', lineHeight: 1.6, fontFamily: 'system-ui, sans-serif' },
}
