import { useState } from 'react'
import { signIn } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <p style={styles.logo}>FI#</p>
          <p style={styles.title}>Identifier system</p>
          <p style={styles.sub}>FIU Digital Collections</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
              style={styles.input}
              placeholder="you@fiu.edu"
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={styles.input}
            />
          </div>
          {error && <div style={styles.error}>{error}</div>}
          <button type="submit" style={styles.btn} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f5f4f0',
    fontFamily: 'Georgia, serif',
  },
  card: {
    background: '#fff',
    border: '1px solid #e0ddd6',
    borderRadius: 12,
    padding: '2.5rem 2rem',
    width: '100%',
    maxWidth: 380,
  },
  header: {
    textAlign: 'center',
    marginBottom: '2rem',
  },
  logo: {
    fontSize: 36,
    fontWeight: 700,
    letterSpacing: 3,
    color: '#1a1a1a',
    marginBottom: 4,
    fontFamily: 'Georgia, serif',
  },
  title: {
    fontSize: 16,
    color: '#1a1a1a',
    marginBottom: 4,
  },
  sub: {
    fontSize: 13,
    color: '#888',
  },
  form: { display: 'flex', flexDirection: 'column', gap: 16 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, color: '#555', fontFamily: 'system-ui, sans-serif' },
  input: {
    padding: '9px 12px',
    border: '1px solid #d8d5ce',
    borderRadius: 6,
    fontSize: 14,
    fontFamily: 'system-ui, sans-serif',
    outline: 'none',
  },
  error: {
    background: '#fff0f0',
    color: '#c0392b',
    borderRadius: 6,
    padding: '8px 12px',
    fontSize: 13,
    fontFamily: 'system-ui, sans-serif',
  },
  btn: {
    background: '#1a1a1a',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: '10px 0',
    fontSize: 14,
    fontFamily: 'system-ui, sans-serif',
    cursor: 'pointer',
    marginTop: 4,
  },
}
