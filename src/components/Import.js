import { useState } from 'react'
import { bulkImport, getPrefixes, updateCounter } from '../lib/supabase'

function guessPrefix(id, knownPrefixes) {
  const sorted = [...knownPrefixes].sort((a, b) => b.name.length - a.name.length)
  for (const p of sorted) {
    if (id.startsWith(p.name)) return p.name
  }
  return id.replace(/\d.*$/, '') || 'FI'
}

export default function Import({ prefixes, onRefresh }) {
  const [text, setText] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  function parseIds(raw) {
    return raw
      .split(/[\n,\r\t]+/)
      .map(s => s.trim().toUpperCase())
      .filter(s => s.length >= 4 && /^[A-Z]+\d+$/.test(s))
  }

  async function handleImport() {
    const raw = text.trim()
    if (!raw) { setError('Paste some identifiers first.'); return }
    const ids = parseIds(raw)
    if (ids.length === 0) { setError('No valid identifiers found — make sure they match the format (letters then numbers, e.g. FI21020249).'); return }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const added = await bulkImport(ids)

      // Update any prefix counters that are now behind the imported numbers
      const fresh = await getPrefixes()
      for (const p of fresh) {
        const relevantIds = ids.filter(id => id.startsWith(p.name))
        if (relevantIds.length === 0) continue
        const maxNum = Math.max(...relevantIds.map(id => parseInt(id.slice(p.name.length)) || 0))
        if (maxNum >= p.counter) {
          await updateCounter(p.name, maxNum + 1)
        }
      }

      setResult({ count: added, sample: ids.slice(0, 5) })
      setText('')
      setFile(null)
      onRefresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleFileChange(e) {
    const f = e.target.files[0]
    if (!f) return
    setFile(f)
    const reader = new FileReader()
    reader.onload = ev => setText(ev.target.result)
    reader.readAsText(f)
  }

  return (
    <div>
      <div style={s.card}>
        <p style={s.intro}>
          Paste in FI#s from your old repository — or upload a CSV — and the
          system will mark them as imported and advance the sequence counters
          so they'll never be reused. Re-importing the same IDs is safe; duplicates are skipped.
        </p>

        <div style={s.uploadZone} onClick={() => document.getElementById('csv-upload').click()}>
          <p style={s.uploadIcon}>↑</p>
          <p style={s.uploadText}>
            {file ? file.name : 'Click to upload a CSV or text file'}
          </p>
          <p style={s.uploadHint}>or paste identifiers below</p>
          <input
            id="csv-upload" type="file" accept=".csv,.txt"
            onChange={handleFileChange} style={{ display: 'none' }}
          />
        </div>

        <div style={s.field}>
          <label style={s.label}>Identifiers (one per line, or comma-separated)</label>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            rows={10}
            placeholder={'FI21020249\nFI21020250\nFISP21030001\n...'}
            style={s.textarea}
          />
        </div>

        <p style={s.formatNote}>
          Expected format: letters followed by numbers, e.g. <code>FI21020249</code> or <code>FISP21030001</code>.
          Column headers and extra columns in CSVs are ignored automatically.
        </p>

        {error && <div style={s.error}>{error}</div>}

        <button style={s.btnPrimary} onClick={handleImport} disabled={loading || !text.trim()}>
          {loading ? 'Importing…' : 'Import identifiers'}
        </button>
      </div>

      {result && (
        <div style={s.success}>
          <p style={s.successTitle}>✓ Import complete</p>
          <p style={s.successText}>
            {result.count.toLocaleString()} identifier{result.count !== 1 ? 's' : ''} imported.
            Sequence counters updated. Sample: {result.sample.join(', ')}{result.sample.length < result.count ? '…' : ''}
          </p>
          <p style={s.successText}>
            Check the Log tab to see everything that was imported.
          </p>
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
  intro: {
    fontSize: 14, color: '#555', lineHeight: 1.6,
    marginBottom: 20, fontFamily: 'system-ui, sans-serif',
  },
  uploadZone: {
    border: '1.5px dashed #d8d5ce', borderRadius: 8, padding: '1.5rem',
    textAlign: 'center', cursor: 'pointer', marginBottom: 20,
    transition: 'background 0.15s',
  },
  uploadIcon: { fontSize: 24, color: '#bbb', marginBottom: 4 },
  uploadText: { fontSize: 14, color: '#444', marginBottom: 4, fontFamily: 'system-ui, sans-serif' },
  uploadHint: { fontSize: 12, color: '#aaa', fontFamily: 'system-ui, sans-serif' },
  field: { marginBottom: 12 },
  label: { fontSize: 13, color: '#666', display: 'block', marginBottom: 6, fontFamily: 'system-ui, sans-serif' },
  textarea: {
    width: '100%', padding: '9px 12px', border: '1px solid #d8d5ce',
    borderRadius: 6, fontSize: 13, fontFamily: 'Georgia, serif',
    lineHeight: 1.7, resize: 'vertical', boxSizing: 'border-box',
    letterSpacing: 0.5,
  },
  formatNote: {
    fontSize: 12, color: '#999', marginBottom: 16,
    fontFamily: 'system-ui, sans-serif', lineHeight: 1.5,
  },
  error: {
    background: '#fff0f0', color: '#c0392b', borderRadius: 6,
    padding: '8px 12px', fontSize: 13, marginBottom: 12,
    fontFamily: 'system-ui, sans-serif',
  },
  btnPrimary: {
    background: '#1a1a1a', color: '#fff', border: 'none', borderRadius: 6,
    padding: '9px 20px', fontSize: 14, cursor: 'pointer',
    fontFamily: 'system-ui, sans-serif',
  },
  success: {
    background: '#eafaf1', border: '1px solid #a9dfbf',
    borderRadius: 12, padding: '1.25rem 1.5rem',
  },
  successTitle: { fontSize: 14, fontWeight: 600, color: '#1e8449', marginBottom: 6, fontFamily: 'system-ui, sans-serif' },
  successText: { fontSize: 13, color: '#1e8449', lineHeight: 1.6, fontFamily: 'system-ui, sans-serif' },
}
