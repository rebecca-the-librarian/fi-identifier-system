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

export default function Generate({ prefixes, onRefresh, user }) {
  const [selectedPrefix, setSelectedPrefix] = useState(prefixes[0]?.name || 'FI')
  const [lastGenerated, setLastGenerated] = useState(null)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const prefix = prefixes.find(p => p.name === selectedPrefix) || prefixes[0]

  const preview = prefix ? formatId(prefix.name, prefix.counter) : '—'

  async function generate() {
    if (!prefix) return
    setLoading(true)
    setError('')
    try {
      const id = formatId(prefix.name, prefix.counter)
      await insertIdentifiers([{
        identifier: id,
        prefix: prefix.name,
        status: 'locked',
        reserved_by: user.email,
      }])
      await updateCounter(prefix.name, prefix.counter + 1)
      setLastGenerated(id)
      navigator.clipboard?.writeText(id).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      })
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
        <div style={s.field}>
          <label style={s.label}>Prefix</label>
          <select
            value={selectedPrefix}
            onChange={e => setSelectedPrefix(e.target.value)}
            style={s.select}
          >
            {prefixes.map(p => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        </div>

        <div style={s.field}>
          <label style={s.label}>Next identifier</label>
          <div style={s.idBox}>{lastGenerated || preview}</div>
          {lastGenerated && (
            <p style={s.hint}>
              {copied ? '✓ Copied to clipboard' : 'Click "Copy" to copy again'}
            </p>
          )}
        </div>

        {error && <div style={s.error}>{error}</div>}

        <div style={s.btnRow}>
          <button style={s.btnPrimary} onClick={generate} disabled={loading}>
            {loading ? 'Generating…' : 'Generate & lock'}
          </button>
          {lastGenerated && (
            <button style={s.btn} onClick={() => {
              navigator.clipboard?.writeText(lastGenerated)
              setCopied(true)
              setTimeout(() => setCopied(false), 2500)
            }}>
              Copy
            </button>
          )}
        </div>
      </div>

      <div style={s.infoCard}>
        <p style={s.infoTitle}>How this works</p>
        <p style={s.infoText}>
          Each identifier is unique and permanently locked once generated —
          the sequence counter advances and will never repeat. The full
          10-character ID is copied to your clipboard automatically.
        </p>
        <p style={s.infoText}>
          Current next IDs:{' '}
          {prefixes.map(p => (
            <span key={p.name} style={s.pill}>
              {formatId(p.name, p.counter)}
            </span>
          ))}
        </p>
      </div>
    </div>
  )
}

const s = {
  card: {
    background: '#fff',
    border: '1px solid #e0ddd6',
    borderRadius: 12,
    padding: '1.5rem',
    marginBottom: 16,
  },
  field: { marginBottom: 20 },
  label: { fontSize: 13, color: '#666', display: 'block', marginBottom: 6, fontFamily: 'system-ui, sans-serif' },
  select: {
    width: '100%', padding: '9px 12px', border: '1px solid #d8d5ce',
    borderRadius: 6, fontSize: 14, fontFamily: 'system-ui, sans-serif',
    background: '#fff', cursor: 'pointer',
  },
  idBox: {
    fontFamily: 'Georgia, serif',
    fontSize: 32,
    fontWeight: 700,
    letterSpacing: 4,
    padding: '1.25rem',
    background: '#f5f4f0',
    borderRadius: 8,
    textAlign: 'center',
    color: '#1a1a1a',
  },
  hint: { fontSize: 12, color: '#27ae60', textAlign: 'center', marginTop: 8, fontFamily: 'system-ui, sans-serif' },
  error: {
    background: '#fff0f0', color: '#c0392b', borderRadius: 6,
    padding: '8px 12px', fontSize: 13, marginBottom: 12,
    fontFamily: 'system-ui, sans-serif',
  },
  btnRow: { display: 'flex', gap: 8 },
  btnPrimary: {
    background: '#1a1a1a', color: '#fff', border: 'none', borderRadius: 6,
    padding: '9px 20px', fontSize: 14, cursor: 'pointer',
    fontFamily: 'system-ui, sans-serif',
  },
  btn: {
    background: 'none', color: '#1a1a1a', border: '1px solid #d8d5ce',
    borderRadius: 6, padding: '9px 20px', fontSize: 14, cursor: 'pointer',
    fontFamily: 'system-ui, sans-serif',
  },
  infoCard: {
    background: '#f5f4f0',
    borderRadius: 12,
    padding: '1.25rem 1.5rem',
  },
  infoTitle: { fontSize: 13, fontWeight: 600, marginBottom: 8, fontFamily: 'system-ui, sans-serif' },
  infoText: { fontSize: 13, color: '#555', lineHeight: 1.6, marginBottom: 8, fontFamily: 'system-ui, sans-serif' },
  pill: {
    fontFamily: 'Georgia, serif',
    fontSize: 13,
    background: '#fff',
    border: '1px solid #e0ddd6',
    borderRadius: 4,
    padding: '1px 6px',
    marginRight: 6,
    display: 'inline-block',
  },
}
