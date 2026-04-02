import { useState, useEffect, useCallback } from 'react'
import { getSession, onAuthChange, signOut, getPrefixes } from './lib/supabase'
import Login from './components/Login'
import Generate from './components/Generate'
import Batch from './components/Batch'
import Log from './components/Log'
import Import from './components/Import'
import Prefixes from './components/Prefixes'

const TABS = [
  { id: 'generate', label: 'Generate' },
  { id: 'batch', label: 'Batch reserve' },
  { id: 'log', label: 'Log' },
  { id: 'import', label: 'Import existing' },
  { id: 'prefixes', label: 'Prefixes' },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [tab, setTab] = useState('generate')
  const [prefixes, setPrefixes] = useState([])
  const [prefixLoading, setPrefixLoading] = useState(false)

  useEffect(() => {
    getSession().then(s => {
      setSession(s)
      setAuthLoading(false)
    })
    const { data: { subscription } } = onAuthChange(s => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  const loadPrefixes = useCallback(async () => {
    if (!session) return
    setPrefixLoading(true)
    try {
      const data = await getPrefixes()
      setPrefixes(data || [])
    } catch (err) {
      console.error('Failed to load prefixes:', err)
    } finally {
      setPrefixLoading(false)
    }
  }, [session])

  useEffect(() => { loadPrefixes() }, [loadPrefixes])

  if (authLoading) {
    return <div style={s.loading}>Loading…</div>
  }

  if (!session) {
    return <Login />
  }

  const user = session.user

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <div>
            <p style={s.logo}>FI#</p>
            <p style={s.subtitle}>Identifier system · FIU Digital Collections</p>
          </div>
          <div style={s.userArea}>
            <p style={s.userEmail}>{user.email}</p>
            <button style={s.signOutBtn} onClick={signOut}>Sign out</button>
          </div>
        </div>

        <div style={s.nav}>
          {TABS.map(t => (
            <button
              key={t.id}
              style={{ ...s.navBtn, ...(tab === t.id ? s.navBtnActive : {}) }}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={s.content}>
          {prefixLoading && tab !== 'log' && tab !== 'import' ? (
            <div style={s.innerLoading}>Loading prefixes…</div>
          ) : (
            <>
              {tab === 'generate' && <Generate prefixes={prefixes} onRefresh={loadPrefixes} user={user} />}
              {tab === 'batch' && <Batch prefixes={prefixes} onRefresh={loadPrefixes} user={user} />}
              {tab === 'log' && <Log />}
              {tab === 'import' && <Import prefixes={prefixes} onRefresh={loadPrefixes} />}
              {tab === 'prefixes' && <Prefixes prefixes={prefixes} onRefresh={loadPrefixes} />}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const s = {
  page: {
    minHeight: '100vh',
    background: '#f5f4f0',
    fontFamily: 'system-ui, sans-serif',
  },
  container: {
    maxWidth: 820,
    margin: '0 auto',
    padding: '0 1rem 3rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: '2rem 0 1.5rem',
    borderBottom: '1px solid #e0ddd6',
    marginBottom: '1.5rem',
  },
  logo: {
    fontSize: 28,
    fontWeight: 700,
    letterSpacing: 3,
    fontFamily: 'Georgia, serif',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
    color: '#999',
  },
  userArea: {
    textAlign: 'right',
  },
  userEmail: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
  },
  signOutBtn: {
    background: 'none',
    border: '1px solid #d8d5ce',
    borderRadius: 6,
    padding: '5px 12px',
    fontSize: 12,
    color: '#666',
    cursor: 'pointer',
  },
  nav: {
    display: 'flex',
    gap: 2,
    marginBottom: '1.5rem',
    borderBottom: '1px solid #e0ddd6',
  },
  navBtn: {
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    padding: '8px 16px',
    fontSize: 14,
    color: '#888',
    cursor: 'pointer',
    marginBottom: -1,
    whiteSpace: 'nowrap',
  },
  navBtnActive: {
    color: '#1a1a1a',
    borderBottomColor: '#1a1a1a',
    fontWeight: 500,
  },
  content: {
    minHeight: 400,
  },
  loading: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 14,
    color: '#888',
    fontFamily: 'system-ui, sans-serif',
  },
  innerLoading: {
    padding: '2rem',
    textAlign: 'center',
    fontSize: 13,
    color: '#aaa',
  },
}
