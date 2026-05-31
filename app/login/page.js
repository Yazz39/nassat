'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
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
          <p className="text-lg" style={{ color: 'var(--nassat-muted)' }}>Nassat — Connect with Sudanese people</p>
        </div>

        <div className="rounded-lg p-6 shadow-lg" style={{ background: 'var(--nassat-card)' }}>
          <form onSubmit={handleLogin} className="space-y-4">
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
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full p-3 rounded-lg border text-base outline-none focus:ring-2"
              style={{ borderColor: 'var(--nassat-border)' }}
              required
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full p-3 rounded-lg text-white font-bold text-lg disabled:opacity-50"
              style={{ background: 'var(--nassat-green)' }}
            >
              {loading ? 'Logging in...' : 'Log In'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <a href="/signup" className="text-sm" style={{ color: 'var(--nassat-green)' }}>
              Create new account
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
