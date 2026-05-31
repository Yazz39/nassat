'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Navbar from '@/components/Navbar'
import CreatePost from '@/components/CreatePost'
import PostCard from '@/components/PostCard'

export default function Home() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUser(session.user)

      // Get profile
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (data) setProfile(data)

      // Get feed posts
      const { data: feedPosts } = await supabase
        .from('posts')
        .select('*, profiles!posts_user_id_fkey(full_name, avatar_url, username)')
        .order('created_at', { ascending: false })
        .limit(50)

      if (feedPosts) setPosts(feedPosts)
      setLoading(false)
    }

    checkAuth()
  }, [router])

  const handleNewPost = (post) => {
    setPosts(prev => [{ ...post, profiles: profile }, ...prev])
  }

  const handleDeletePost = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId))
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--nassat-bg)' }}>
        <div className="text-xl" style={{ color: 'var(--nassat-green)' }}>
          ناسات
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: 'var(--nassat-bg)', minHeight: '100vh' }}>
      <Navbar user={user} profile={profile} />

      <main className="max-w-[680px] mx-auto pt-4 pb-20 px-4">
        {/* Create Post */}
        <CreatePost profile={profile} onPost={handleNewPost} />

        {/* Posts Feed */}
        <div className="mt-4 space-y-4">
          {posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={user}
              onDelete={handleDeletePost}
            />
          ))}
        </div>

        {posts.length === 0 && (
          <div className="text-center py-20" style={{ color: 'var(--nassat-muted)' }}>
            <p className="text-lg mb-2">No posts yet</p>
            <p className="text-sm">Be the first to share something!</p>
          </div>
        )}
      </main>
    </div>
  )
}
