'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useParams, useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import PostCard from '@/components/PostCard'
import CreatePost from '@/components/CreatePost'

export default function ProfilePage() {
  const params = useParams()
  const profileId = params.id
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [isOwnProfile, setIsOwnProfile] = useState(false)
  const [friendStatus, setFriendStatus] = useState(null) // null, 'none', 'pending_sent', 'pending_received', 'friends'
  const [mutualFriends, setMutualFriends] = useState(0)

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user)
      setIsOwnProfile(session?.user?.id === profileId)

      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileId)
        .single()
      setProfile(prof)

      const { data: userPosts } = await supabase
        .from('posts')
        .select('*, profiles!posts_user_id_fkey(full_name, avatar_url, username)')
        .eq('user_id', profileId)
        .order('created_at', { ascending: false })
      if (userPosts) setPosts(userPosts)

      // Check friend status
      if (session?.user && session.user.id !== profileId) {
        const { data: sent } = await supabase
          .from('friend_requests')
          .select('*')
          .eq('sender_id', session.user.id)
          .eq('receiver_id', profileId)
          .single()

        const { data: received } = await supabase
          .from('friend_requests')
          .select('*')
          .eq('sender_id', profileId)
          .eq('receiver_id', session.user.id)
          .single()

        if (sent?.status === 'accepted' || received?.status === 'accepted') {
          setFriendStatus('friends')
        } else if (sent?.status === 'pending') {
          setFriendStatus('pending_sent')
        } else if (received?.status === 'pending') {
          setFriendStatus('pending_received')
        } else {
          setFriendStatus('none')
        }

        // Count mutual friends
        if (session?.user) {
          const { data: myFriends1 } = await supabase
            .from('friend_requests')
            .select('receiver_id')
            .eq('sender_id', session.user.id)
            .eq('status', 'accepted')
          const { data: myFriends2 } = await supabase
            .from('friend_requests')
            .select('sender_id')
            .eq('receiver_id', session.user.id)
            .eq('status', 'accepted')

          const myFriendIds = new Set([
            ...(myFriends1?.map(f => f.receiver_id) || []),
            ...(myFriends2?.map(f => f.sender_id) || [])
          ])

          const { data: theirFriends1 } = await supabase
            .from('friend_requests')
            .select('receiver_id')
            .eq('sender_id', profileId)
            .eq('status', 'accepted')
          const { data: theirFriends2 } = await supabase
            .from('friend_requests')
            .select('sender_id')
            .eq('receiver_id', profileId)
            .eq('status', 'accepted')

          const theirFriendIds = new Set([
            ...(theirFriends1?.map(f => f.receiver_id) || []),
            ...(theirFriends2?.map(f => f.sender_id) || [])
          ])

          let count = 0
          myFriendIds.forEach(id => { if (theirFriendIds.has(id)) count++ })
          setMutualFriends(count)
        }
      }

      setLoading(false)
    }
    load()
  }, [profileId])

  const handleFriendRequest = async () => {
    if (friendStatus === 'none') {
      await supabase.from('friend_requests').insert({
        sender_id: user.id,
        receiver_id: profileId
      })
      // Create notification
      await supabase.from('notifications').insert({
        user_id: profileId,
        from_user_id: user.id,
        type: 'friend_request',
        reference_id: user.id
      })
      setFriendStatus('pending_sent')
    } else if (friendStatus === 'pending_received') {
      // Accept
      await supabase
        .from('friend_requests')
        .update({ status: 'accepted' })
        .eq('sender_id', profileId)
        .eq('receiver_id', user.id)
      setFriendStatus('friends')
    }
  }

  const handleStartChat = async () => {
    const u1 = user.id < profileId ? user.id : profileId
    const u2 = user.id < profileId ? profileId : user.id

    // Check if conversation exists
    const { data: existing } = await supabase
      .from('conversations')
      .select('*')
      .eq('user1_id', u1)
      .eq('user2_id', u2)
      .single()

    if (existing) {
      router.push('/messages')
      return
    }

    // Create new
    await supabase.from('conversations').insert({ user1_id: u1, user2_id: u2 })
    router.push('/messages')
  }

  const handleNewPost = (post) => {
    setPosts(prev => [{ ...post, profiles: profile }, ...prev])
  }

  const handleDeletePost = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId))
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--nassat-bg)' }}>
      <div style={{ color: 'var(--nassat-green)' }}>Loading...</div>
    </div>
  )

  const getFriendButton = () => {
    if (isOwnProfile) return null

    switch (friendStatus) {
      case 'friends':
        return (
          <div className="flex gap-2">
            <span className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: 'var(--nassat-hover)', color: 'var(--nassat-text)' }}>
              ✓ Friends
            </span>
            <button
              onClick={handleStartChat}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white"
              style={{ background: 'var(--nassat-green)' }}
            >
              💬 Message
            </button>
          </div>
        )
      case 'pending_sent':
        return (
          <span className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: 'var(--nassat-hover)', color: 'var(--nassat-muted)' }}>
            Request Sent
          </span>
        )
      case 'pending_received':
        return (
          <button
            onClick={handleFriendRequest}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white"
            style={{ background: 'var(--nassat-green)' }}
          >
            Accept Request
          </button>
        )
      default:
        return (
          <button
            onClick={handleFriendRequest}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white"
            style={{ background: 'var(--nassat-green)' }}
          >
            + Add Friend
          </button>
        )
    }
  }

  return (
    <div style={{ background: 'var(--nassat-bg)', minHeight: '100vh' }}>
      <Navbar user={user} profile={user?.id === profileId ? profile : null} />

      {/* Cover photo */}
      <div className="h-[200px] md:h-[300px] w-full" style={{ background: 'linear-gradient(135deg, #1a8917 0%, #156d12 100%)' }} />

      {/* Profile header */}
      <div className="max-w-[900px] mx-auto px-4">
        <div className="relative flex flex-col md:flex-row items-center md:items-end gap-4 -mt-12 md:-mt-8 pb-4">
          <div
            className="w-[160px] h-[160px] rounded-full border-4 flex items-center justify-center text-white text-5xl font-bold shadow-lg"
            style={{ background: profile?.avatar_url ? `url(${profile.avatar_url}) center/cover` : 'var(--nassat-green)', borderColor: 'var(--nassat-card)' }}
          >
            {!profile?.avatar_url && (profile?.full_name?.[0]?.toUpperCase() || 'N')}
          </div>
          <div className="flex-1 md:pb-2">
            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
              <h1 className="text-2xl font-bold m-0">{profile?.full_name}</h1>
              <div className="flex gap-2 items-center">
                {getFriendButton()}
              </div>
            </div>
            <p className="text-sm m-0" style={{ color: 'var(--nassat-muted)' }}>@{profile?.username}</p>
            {profile?.bio && <p className="text-sm mt-2 m-0">{profile.bio}</p>}
            <div className="flex gap-4 mt-2 text-sm" style={{ color: 'var(--nassat-muted)' }}>
              <span>{posts.length} post{posts.length !== 1 ? 's' : ''}</span>
              {mutualFriends > 0 && <span>{mutualFriends} mutual friend{mutualFriends !== 1 ? 's' : ''}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[680px] mx-auto pb-20 px-4">
        {isOwnProfile && <CreatePost profile={profile} onPost={handleNewPost} />}

        <div className="mt-4 space-y-4">
          {posts.map(post => (
            <PostCard key={post.id} post={post} currentUser={user} onDelete={handleDeletePost} />
          ))}
        </div>

        {posts.length === 0 && (
          <div className="text-center py-16" style={{ color: 'var(--nassat-muted)' }}>
            <p>No posts yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
