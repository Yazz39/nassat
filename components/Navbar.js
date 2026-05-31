'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Navbar({ user, profile }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const router = useRouter()

  useEffect(() => {
    if (!user) return

    const checkUnread = async () => {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .neq('sender_id', user.id)
        .eq('read', false)
        .in('conversation_id',
          supabase.from('conversations').select('id').or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        )
      setUnreadCount(count || 0)
    }

    checkUnread()
    const interval = setInterval(checkUnread, 10000)
    return () => clearInterval(interval)
  }, [user])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <nav className="sticky top-0 z-50 px-4 py-2 shadow-sm" style={{ background: 'var(--nassat-card)', borderBottom: '1px solid var(--nassat-border)' }}>
      <div className="max-w-[1100px] mx-auto flex items-center justify-between">
        {/* Logo */}
        <a href="/" className="text-2xl font-bold no-underline" style={{ color: 'var(--nassat-green)' }}>
          ناسات
        </a>

        {/* Search */}
        <div className="hidden md:flex flex-1 max-w-[400px] mx-8">
          <input
            type="text"
            placeholder="Search Nassat"
            className="w-full p-2 rounded-full text-sm outline-none"
            style={{ background: 'var(--nassat-hover)', color: 'var(--nassat-text)' }}
          />
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Chat link */}
          <a
            href="/messages"
            className="relative p-2 rounded-full hover:opacity-80 no-underline"
            style={{ background: 'var(--nassat-hover)' }}
          >
            💬
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold"
                style={{ background: '#e41e3f', fontSize: '10px' }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </a>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 p-1 rounded-full hover:opacity-80"
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm"
                style={{ background: profile?.avatar_url ? `url(${profile.avatar_url}) center/cover` : 'var(--nassat-green)' }}
              >
                {!profile?.avatar_url && (profile?.full_name?.[0]?.toUpperCase() || 'N')}
              </div>
              <span className="hidden md:inline text-sm font-medium">
                {profile?.full_name || 'User'}
              </span>
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div
                  className="absolute right-0 top-12 w-64 rounded-lg shadow-lg z-50 py-2"
                  style={{ background: 'var(--nassat-card)', border: '1px solid var(--nassat-border)' }}
                >
                  <a
                    href={`/profile/${user?.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:opacity-80 no-underline"
                    style={{ color: 'var(--nassat-text)' }}
                    onClick={() => setMenuOpen(false)}
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                      style={{ background: profile?.avatar_url ? `url(${profile.avatar_url}) center/cover` : 'var(--nassat-green)' }}
                    >
                      {!profile?.avatar_url && (profile?.full_name?.[0]?.toUpperCase() || 'N')}
                    </div>
                    <div>
                      <div className="font-semibold text-sm">{profile?.full_name}</div>
                      <div className="text-xs" style={{ color: 'var(--nassat-muted)' }}>View profile</div>
                    </div>
                  </a>

                  <div className="mx-4 my-2" style={{ borderTop: '1px solid var(--nassat-border)' }} />

                  <a
                    href="/messages"
                    className="flex items-center gap-3 px-4 py-3 text-sm hover:opacity-80 no-underline"
                    style={{ color: 'var(--nassat-text)' }}
                    onClick={() => setMenuOpen(false)}
                  >
                    💬 Messages
                  </a>

                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-3 text-sm hover:opacity-80"
                    style={{ color: 'var(--nassat-text)' }}
                  >
                    Log Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
