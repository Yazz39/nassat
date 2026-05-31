'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { formatDistanceToNow } from 'date-fns'

export default function PostCard({ post, currentUser, onDelete }) {
  const [likes, setLikes] = useState(post.likes_count || 0)
  const [comments, setComments] = useState([])
  const [showComments, setShowComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [liked, setLiked] = useState(false)
  const [commentCount, setCommentCount] = useState(0)

  const profile = post.profiles
  const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true })

  const handleLike = async () => {
    if (liked) {
      setLiked(false)
      setLikes(prev => prev - 1)
      await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', currentUser.id)
    } else {
      setLiked(true)
      setLikes(prev => prev + 1)
      await supabase.from('likes').insert({ post_id: post.id, user_id: currentUser.id })
    }
  }

  const loadComments = async () => {
    if (!showComments) {
      const { data } = await supabase
        .from('comments')
        .select('*, profiles!comments_user_id_fkey(full_name, avatar_url)')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true })
      if (data) setComments(data)
    }
    setShowComments(!showComments)
  }

  const addComment = async () => {
    if (!commentText.trim()) return
    const { data: newComment } = await supabase
      .from('comments')
      .insert({ post_id: post.id, user_id: currentUser.id, content: commentText.trim() })
      .select('*, profiles!comments_user_id_fkey(full_name, avatar_url)')
      .single()

    if (newComment) {
      setComments(prev => [...prev, newComment])
      setCommentCount(prev => prev + 1)
      setCommentText('')
    }
  }

  const handleDelete = async () => {
    if (confirm('Delete this post?')) {
      await supabase.from('posts').delete().eq('id', post.id)
      onDelete(post.id)
    }
  }

  return (
    <div className="rounded-lg shadow-sm overflow-hidden" style={{ background: 'var(--nassat-card)' }}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 pb-2">
        <a href={`/profile/${post.user_id}`} className="flex items-center gap-3 no-underline">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
            style={{ background: profile?.avatar_url ? `url(${profile.avatar_url}) center/cover` : 'var(--nassat-green)' }}
          >
            {!profile?.avatar_url && (profile?.full_name?.[0]?.toUpperCase() || 'N')}
          </div>
          <div>
            <div className="font-semibold text-sm" style={{ color: 'var(--nassat-text)' }}>
              {profile?.full_name || 'Unknown'}
            </div>
            <div className="text-xs" style={{ color: 'var(--nassat-muted)' }}>{timeAgo}</div>
          </div>
        </a>

        {currentUser?.id === post.user_id && (
          <button onClick={handleDelete} className="text-sm px-2 py-1 rounded hover:opacity-70" style={{ color: 'var(--nassat-muted)' }}>
            🗑
          </button>
        )}
      </div>

      {/* Content */}
      {post.content && (
        <p className="px-4 pb-3 text-base leading-relaxed whitespace-pre-wrap">{post.content}</p>
      )}

      {/* Image */}
      {post.image_url && (
        <img src={post.image_url} alt="Post" className="w-full object-cover max-h-[500px]" />
      )}

      {/* Stats */}
      <div className="flex items-center justify-between px-4 py-2 text-sm" style={{ color: 'var(--nassat-muted)' }}>
        <span>{likes > 0 ? `${likes} like${likes !== 1 ? 's' : ''}` : ''}</span>
        <span>{commentCount > 0 ? `${commentCount} comment${commentCount !== 1 ? 's' : ''}` : ''}</span>
      </div>

      {/* Action buttons */}
      <div className="flex mx-4 py-1" style={{ borderTop: '1px solid var(--nassat-border)', borderBottom: '1px solid var(--nassat-border)' }}>
        <button
          onClick={handleLike}
          className="flex-1 py-2 text-sm font-semibold rounded-lg hover:opacity-80"
          style={{ color: liked ? 'var(--nassat-green)' : 'var(--nassat-muted)' }}
        >
          {liked ? '👍 Liked' : '👍 Like'}
        </button>
        <button
          onClick={loadComments}
          className="flex-1 py-2 text-sm font-semibold rounded-lg hover:opacity-80"
          style={{ color: 'var(--nassat-muted)' }}
        >
          💬 Comment
        </button>
      </div>

      {/* Comments section */}
      {showComments && (
        <div className="px-4 py-3">
          {comments.map(c => (
            <div key={c.id} className="flex gap-2 mb-3">
              <div
                className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
                style={{ background: 'var(--nassat-green)' }}
              >
                {c.profiles?.full_name?.[0]?.toUpperCase() || 'N'}
              </div>
              <div className="flex-1">
                <div className="px-3 py-2 rounded-2xl" style={{ background: 'var(--nassat-hover)' }}>
                  <span className="font-semibold text-xs block">{c.profiles?.full_name}</span>
                  <span className="text-sm">{c.content}</span>
                </div>
                <div className="text-xs mt-1 px-3" style={{ color: 'var(--nassat-muted)' }}>
                  {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                </div>
              </div>
            </div>
          ))}

          {/* Add comment */}
          <div className="flex gap-2 mt-2">
            <input
              type="text"
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addComment()}
              placeholder="Write a comment..."
              className="flex-1 px-3 py-2 rounded-full text-sm outline-none"
              style={{ background: 'var(--nassat-hover)' }}
            />
            <button
              onClick={addComment}
              disabled={!commentText.trim()}
              className="px-4 py-2 rounded-full text-sm font-semibold text-white disabled:opacity-40"
              style={{ background: 'var(--nassat-green)' }}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
