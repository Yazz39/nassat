'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function SignupPage() {
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSignup = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    // Check username uniqueness
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username.toLowerCase())
      .single()

    if (existing) {
      setError('Username already taken')
      setLoading(false)
      return
    }

    // Create auth user
    const { data, error: authError } = await supabase.auth.signUp({ email, password })
    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    // Create profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: data.user.id,
        full_name: fullName,
        username: username.toLowerCase(),
      })

    if (profileError) {
      setError(profileError.message)
      setLoading(false)
    } else {
      router.push('/')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--nassat-bg)' }}>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2" style={{ color: 'var(--nassat-green)' }}>ناسات</h1>
          <p className="text-lg" style={{ color: 'var(--nassat-muted)' }}>Create your account</p>
        </div>

        <div className="rounded-lg p-6 shadow-lg" style={{ background: 'var(--nassat-card)' }}>
          <form onSubmit={handleSignup} className="space-y-4">
            <input
              type="text"
              placeholder="Full Name"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              className="w-full p-3 rounded-lg border text-base outline-none focus:ring-2"
              style={{ borderColor: 'var(--nassat-border)' }}
              required
            />
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())}
              className="w-full p-3 rounded-lg border text-base outline-none focus:ring-2"
              style={{ borderColor: 'var(--nassat-border)' }}
              required
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full p-3 rounded-lg border text-base outline-none focus:ring-2"
              style={{ borderColor: 'var(--nassat-border)' }}
              required
            />
            <input
              type="password"
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full p-3 rounded-lg border text-base outline-none focus:ring-2"
              style={{ borderColor: 'var(--nassat-border)' }}
              minLength={6}
              required
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full p-3 rounded-lg text-white font-bold text-lg disabled:opacity-50"
              style={{ background: 'var(--nassat-green)' }}
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <a href="/login" className="text-sm" style={{ color: 'var(--nassat-green)' }}>
              Already have an account? Log in
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
