import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ── Prefixes ──────────────────────────────────────────────────────────────────

export async function getPrefixes() {
  const { data, error } = await supabase
    .from('prefixes')
    .select('*')
    .order('name')
  if (error) throw error
  return data
}

export async function addPrefix(name, startAt = 1) {
  const digits = 10 - name.length
  const { data, error } = await supabase
    .from('prefixes')
    .insert({ name: name.toUpperCase(), counter: startAt, digits })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateCounter(prefixName, newCounter) {
  const { error } = await supabase
    .from('prefixes')
    .update({ counter: newCounter })
    .eq('name', prefixName)
  if (error) throw error
}

export async function countIdentifiersForPrefix(prefixName) {
  const { count, error } = await supabase
    .from('identifiers')
    .select('identifier', { count: 'exact', head: true })
    .eq('prefix', prefixName)
  if (error) throw error
  return count || 0
}

export async function deletePrefix(prefixName) {
  const { error } = await supabase
    .from('prefixes')
    .delete()
    .eq('name', prefixName)
  if (error) throw error
}

// ── Identifiers ───────────────────────────────────────────────────────────────

export async function getIdentifiers({ status, limit = 500, offset = 0 }) {
  let query = supabase
    .from('identifiers')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (status && status !== 'all') {
    query = query.eq('status', status)
  }

  const { data, error, count } = await query
  if (error) throw error
  return { data, count }
}

export async function insertIdentifiers(rows) {
  // rows: [{ identifier, prefix, status, reserved_by }]
  const { error } = await supabase.from('identifiers').insert(rows)
  if (error) throw error
}

export async function identifierExists(id) {
  const { data } = await supabase
    .from('identifiers')
    .select('identifier')
    .eq('identifier', id)
    .maybeSingle()
  return !!data
}

export async function bulkImport(identifiers, knownPrefixNames = []) {
  // Upsert so re-importing the same CSV is safe
  const rows = identifiers.map(id => ({
    identifier: id,
    prefix: guessPrefix(id, knownPrefixNames),
    status: 'imported',
    reserved_by: null,
  }))
  const { error } = await supabase
    .from('identifiers')
    .upsert(rows, { onConflict: 'identifier', ignoreDuplicates: true })
  if (error) throw error
  return rows.length
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}

export async function signOut() {
  await supabase.auth.signOut()
}

export async function getSession() {
  const { data } = await supabase.auth.getSession()
  return data.session
}

export function onAuthChange(cb) {
  return supabase.auth.onAuthStateChange((_event, session) => cb(session))
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function guessPrefix(id, knownPrefixNames = []) {
  // longest known prefix wins; falls back to hardcoded defaults if the
  // live prefix list wasn't passed in, then to stripping trailing digits
  const known = knownPrefixNames.length > 0
    ? [...knownPrefixNames].sort((a, b) => b.length - a.length)
    : ['FIUNH', 'FISMS', 'FISP', 'FIUA', 'FI']
  for (const p of known) {
    if (id.startsWith(p)) return p
  }
  return id.replace(/\d.*$/, '') || 'FI'
}
