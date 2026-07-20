import { useState } from 'react'
import { addPrefix, updateCounter, deletePrefix, countIdentifiersForPrefix } from '../lib/supabase'

const MAX_LEN = 10

function pad(n, digits) {
  return String(n).padStart(digits, '0')
}

function formatId(prefix, counter) {
  const digits = MAX_LEN - prefix.length
  return prefix + pad(counter, digits)
}

// Suggests a sensible default starting number for a given prefix length.
// The old hardcoded 26000001 default only fits prefixes with 8 available
// digits (i.e. 2-letter prefixes like FI) — for anything longer it would
// silently overflow the digit budget and produce an over-length ID.
function suggestedStart(prefixLength) {
  const digits = MAX_LEN - prefixLength
  return digits >= 8 ? 26000001 : 1
}

export default function Prefixes({ prefixes, onRefresh }) {
  const [name, setName] = useState('')
  const [startAt, setStartAt] = useState(26000001)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Inline counter editing
  const [editingName, setEditingName] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [editError, setEditError] = useState('')
  const [rowLoading, setRowLoading] = useState(null)

  function handleNameChange(v) {
    const cleaned = v.toUpperCase().replace(/[^A-Z]/g, '')
    setName(cleaned)
    // Keep the suggested start number in step with the prefix length,
    // but only while the field still holds a previous suggestion —
    // if the person typed their own number, leave it alone.
    const prevSuggested = suggestedStart(name.length)
    if (parseInt(startAt) === prevSuggested || startAt === '') {
      setStartAt(suggestedStart(cleaned.length))
    }
  }

  async function handleAdd() {
    const p = name.trim().toUpperCase()
    setError('')
    setSuccess('')

    if (!p || p.length < 2) { setError('Prefix must be at least 2 characters.'); return }
    if (p.length > 8) { setError('Prefix too long — must be 8 characters or fewer to leave room for sequence digits.'); return }
    if (!/^[A-Z]+$/.test(p)) { setError('Prefix must be letters only (A–Z).'); return }
    if (prefixes.find(x => x.name === p)) { setError(`Prefix ${p} already exists.`); return }

    const digits = MAX_LEN - p.length
    const startNum = parseInt(startAt) || 1
    if (String(startNum).length > digits) {
      setError(`Starting number is too long — ${p} only has ${digits} digits available (max ${'9'.repeat(digits)}).`)
      return
    }

    setLoading(true)
    try {
      await addPrefix(p, startNum)
      setSuccess(`Added ${p} — next ID will be ${formatId(p, startNum)}`)
      setName('')
      setStartAt(26000001)
      onRefresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function startEdit(p) {
    setEditingName(p.name)
    setEditValue(String(p.counter))
    setEditError('')
  }

  function cancelEdit() {
    setEditingName(null)
    setEditValue('')
    setEditError('')
  }

  async function saveEdit(p) {
    const digits = MAX_LEN - p.name.length
    const n = parseInt(editValue)
    if (!n || n < 1) { setEditError('Enter a whole number of 1 or more.'); return }
    if (String(n).length > digits) {
      setEditError(`Too long — ${p.name} only has ${digits} digits available (max ${'9'.repeat(digits)}).`)
      return
    }
    const nextId = formatId(p.name, n)
    if (!window.confirm(`Set ${p.name}'s next ID to ${nextId}?\n\nDouble check this against your records first — setting it too low risks reusing a number that's already out there.`)) {
      return
    }
    setRowLoading(p.name)
    setEditError('')
    try {
      await updateCounter(p.name, n)
      setEditingName(null)
      setEditValue('')
      onRefresh()
    } catch (err) {
      setEditError(err.message)
    } finally {
      setRowLoading(null)
    }
  }

  async function handleDelete(p) {
    setRowLoading(p.name)
    try {
      const inUse = await countIdentifiersForPrefix(p.name)
      if (inUse > 0) {
        window.alert(`Can't delete ${p.name} — it's already used by ${inUse.toLocaleString()} identifier${inUse !== 1 ? 's' : ''} in the log. Editing the counter is the safe way to fix it instead.`)
        return
      }
      if (!window.confirm(`Delete prefix ${p.name}? This can't be undone.`)) return
      await deletePrefix(p.name)
      onRefresh()
    } catch (err) {
      window.alert(`Couldn't delete: ${err.message}`)
    } finally {
      setRowLoading(null)
    }
  }

  return (
    <div>
      <div style={s.card}>
        <p style={s.sectionTitle}>Active prefixes</p>
        {prefixes.map(p => {
          const digits = MAX_LEN - p.name.length
          const next = formatId(p.name, p.counter)
          const isEditing = editingName === p.name
          return (
            <div key={p.name} style={s.prefixRow}>
              <div>
                <span style={s.prefixName}>{p.name}</span>
                <span style={s.prefixMeta}>{digits}-digit sequence · {10} characters total</span>
              </div>

              {isEditing ? (
                <div style={s.editArea}>
                  <input
                    type="number"
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    style={s.editInput}
                    autoFocus
                  />
                  <span style={s.editPreview}>→ {formatId(p.name, parseInt(editValue) || 1)}</span>
                  <button style={s.btnSmallPrimary} onClick={() => saveEdit(p)} disabled={rowLoading === p.name}>
                    {rowLoading === p.name ? 'Saving…' : 'Save'}
                  </button>
                  <button style={s.btnSmall} onClick={cancelEdit}>Cancel</button>
                </div>
              ) : (
                <div style={s.prefixRight}>
                  <div>
                    <span style={s.prefixLabel}>Next ID</span>
                    <span style={s.prefixNext}>{next}</span>
                  </div>
                  <div style={s.rowActions}>
                    <button style={s.linkBtn} onClick={() => startEdit(p)}>Edit counter</button>
                    <button style={s.linkBtnDanger} onClick={() => handleDelete(p)} disabled={rowLoading === p.name}>
                      {rowLoading === p.name ? '…' : 'Delete'}
                    </button>
                  </div>
                </div>
              )}
              {isEditing && editError && <div style={s.editErrorFull}>{editError}</div>}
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
              onChange={e => handleNameChange(e.target.value)}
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
            <p style={s.hint}>
              {MAX_LEN - name.length >= 8
                ? 'Starting at 26000001 keeps the convention of "26" as the year prefix.'
                : `This prefix only has ${MAX_LEN - name.length} digits available, so the default starting number is smaller.`}
            </p>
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
        <p style={s.infoText}>
          Made a mistake on a starting number, or importing legacy IDs left the counter
          behind? Use <strong>Edit counter</strong> above rather than deleting and
          re-adding — it's safer and keeps your identifier log intact. Delete only
          works on a prefix that has no identifiers logged against it yet.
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
    padding: '14px 0', borderBottom: '1px solid #f0ede8', flexWrap: 'wrap', gap: 8,
  },
  prefixName: {
    fontFamily: 'Georgia, serif', fontSize: 18, fontWeight: 700,
    letterSpacing: 2, marginRight: 12,
  },
  prefixMeta: { fontSize: 12, color: '#aaa', fontFamily: 'system-ui, sans-serif' },
  prefixRight: { display: 'flex', alignItems: 'center', gap: 16 },
  prefixLabel: { fontSize: 11, color: '#aaa', display: 'block', marginBottom: 2, fontFamily: 'system-ui, sans-serif', textAlign: 'right' },
  prefixNext: { fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 600, letterSpacing: 1 },
  rowActions: { display: 'flex', gap: 10 },
  linkBtn: {
    background: 'none', border: 'none', color: '#1a1a1a', fontSize: 12,
    textDecoration: 'underline', cursor: 'pointer', fontFamily: 'system-ui, sans-serif', padding: 0,
  },
  linkBtnDanger: {
    background: 'none', border: 'none', color: '#c0392b', fontSize: 12,
    textDecoration: 'underline', cursor: 'pointer', fontFamily: 'system-ui, sans-serif', padding: 0,
  },
  editArea: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  editInput: {
    width: 110, padding: '6px 10px', border: '1px solid #d8d5ce',
    borderRadius: 6, fontSize: 13, fontFamily: 'system-ui, sans-serif',
  },
  editPreview: { fontFamily: 'Georgia, serif', fontSize: 13, color: '#555' },
  editErrorFull: {
    width: '100%', background: '#fff0f0', color: '#c0392b', borderRadius: 6,
    padding: '6px 10px', fontSize: 12, marginTop: 8, fontFamily: 'system-ui, sans-serif',
  },
  btnSmall: {
    background: 'none', color: '#1a1a1a', border: '1px solid #d8d5ce',
    borderRadius: 6, padding: '5px 10px', fontSize: 12, cursor: 'pointer',
    fontFamily: 'system-ui, sans-serif',
  },
  btnSmallPrimary: {
    background: '#1a1a1a', color: '#fff', border: 'none', borderRadius: 6,
    padding: '5px 10px', fontSize: 12, cursor: 'pointer', fontFamily: 'system-ui, sans-serif',
  },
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
  infoText: { fontSize: 13, color: '#555', lineHeight: 1.6, marginBottom: 8, fontFamily: 'system-ui, sans-serif' },
}
