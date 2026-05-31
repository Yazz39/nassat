'use client'

import { useState, useEffect, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { formatDistanceToNow } from 'date-fns'

export default function ChatPage() {
  const [user, setUser] = useState(null)
  const [conversations, setConversations] = useState([])
  const [selectedConvo, setSelectedConvo] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [otherUser, setOtherUser] = useState(null)
  const messagesEnd = useRef()
  const inputRef = useRef()

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { window.location.href = '/login'; return }
      setUser(session.user)
      await loadConversations(session.user.id)
      setLoading(false)
    }
    init()
  }, [])

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Real-time messages
  useEffect(() => {
    if (!selectedConvo) return

    const channel = supabase
      .channel(`messages:${selectedConvo.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${selectedConvo.id}`
      }, async (payload) => {
        const msg = payload.new
        // Fetch sender profile
        const { data: sender } = await supabase
          .from('profiles')
          .select('full_name, avatar_url')
          .eq('id', msg.sender_id)
          .single()

        setMessages(prev => [...prev, { ...msg, profiles: sender }])
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [selectedConvo])

  // Real-time conversation list updates
  useEffect(() => {
    if (!user) return

    const channel = supabase
      .channel('conversations-list')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'conversations'
      }, (payload) => {
        loadConversations(user.id)
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user])

  const loadConversations = async (userId) => {
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
      .order('last_message_at', { ascending: false })

    if (data) {
      // Fetch other user profiles
      const enriched = await Promise.all(data.map(async (convo) => {
        const otherId = convo.user1_id === userId ? convo.user2_id : convo.user1_id
        const { data: prof } = await supabase
          .from('profiles')
          .select('full_name, avatar_url, username')
          .eq('id', otherId)
          .single()
        return { ...convo, otherProfile: prof, otherId }
      }))
      setConversations(enriched)
    }
  }

  const selectConversation = async (convo) => {
    setSelectedConvo(convo)
    setOtherUser({ id: convo.otherId, ...convo.otherProfile })

    // Load messages
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', convo.id)
      .order('created_at', { ascending: true })

    if (data) {
      // Fetch all sender profiles
      const senderIds = [...new Set(data.map(m => m.sender_id))]
      const { data: senders } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', senderIds)

      const senderMap = {}
      senders?.forEach(s => senderMap[s.id] = s)

      setMessages(data.map(m => ({ ...m, profiles: senderMap[m.sender_id] })))
    }

    // Mark messages as read
    await supabase
      .from('messages')
      .update({ read: true })
      .eq('conversation_id', convo.id)
      .neq('sender_id', user.id)
      .eq('read', false)
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConvo) return
    const text = newMessage.trim()
    setNewMessage('')

    const { data: msg } = await supabase
      .from('messages')
      .insert({
        conversation_id: selectedConvo.id,
        sender_id: user.id,
        content: text
      })
      .select()
      .single()

    if (msg) {
      // Update conversation
      await supabase
        .from('conversations')
        .update({ last_message: text, last_message_at: new Date().toISOString() })
        .eq('id', selectedConvo.id)

      // Add to local state
      setMessages(prev => [...prev, { ...msg, profiles: { full_name: user.email, avatar_url: null } }])

      // Reload conversations to update last message
      loadConversations(user.id)
    }
  }

  const startNewChat = async (userId) => {
    // Check if conversation exists
    const u1 = user.id < userId ? user.id : userId
    const u2 = user.id < userId ? userId : user.id

    const { data: existing } = await supabase
      .from('conversations')
      .select('*')
      .eq('user1_id', u1)
      .eq('user2_id', u2)
      .single()

    if (existing) {
      loadConversations(user.id)
      return
    }

    // Create new conversation
    const { data: newConvo } = await supabase
      .from('conversations')
      .insert({ user1_id: u1, user2_id: u2 })
      .select()
      .single()

    if (newConvo) {
      await loadConversations(user.id)
    }
  }

  // Expose startNewChat globally for profile page
  useEffect(() => {
    window.__nassat_startChat = startNewChat
    return () => { delete window.__nassat_startChat }
  }, [user])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--nassat-bg)' }}>
        <div style={{ color: 'var(--nassat-green)' }}>Loading chats...</div>
      </div>
    )
  }

  return (
    <div className="h-screen flex" style={{ background: 'var(--nassat-bg)' }}>
      {/* Conversations sidebar */}
      <div
        className="w-full md:w-[360px] flex-shrink-0 flex flex-col border-r"
        style={{ background: 'var(--nassat-card)', borderColor: 'var(--nassat-border)' }}
      >
        {/* Header */}
        <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--nassat-border)' }}>
          <h2 className="text-xl font-bold m-0">Chats</h2>
          <a href="/" className="text-sm no-underline" style={{ color: 'var(--nassat-green)' }}>← Feed</a>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 && (
            <div className="p-8 text-center" style={{ color: 'var(--nassat-muted)' }}>
              <p className="text-sm">No conversations yet</p>
              <p className="text-xs mt-1">Visit a friend&apos;s profile to start chatting</p>
            </div>
          )}

          {conversations.map(convo => (
            <button
              key={convo.id}
              onClick={() => selectConversation(convo)}
              className="w-full flex items-center gap-3 p-3 text-left hover:opacity-90"
              style={{
                background: selectedConvo?.id === convo.id ? 'var(--nassat-hover)' : 'transparent',
                color: 'var(--nassat-text)',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <div
                className="w-12 h-12 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold"
                style={{ background: convo.otherProfile?.avatar_url ? `url(${convo.otherProfile.avatar_url}) center/cover` : 'var(--nassat-green)' }}
              >
                {!convo.otherProfile?.avatar_url && (convo.otherProfile?.full_name?.[0]?.toUpperCase() || '?')}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm truncate">{convo.otherProfile?.full_name || 'Unknown'}</span>
                  <span className="text-xs flex-shrink-0 ml-2" style={{ color: 'var(--nassat-muted)' }}>
                    {convo.last_message_at && formatDistanceToNow(new Date(convo.last_message_at), { addSuffix: false })}
                  </span>
                </div>
                <p className="text-xs truncate m-0 mt-1" style={{ color: 'var(--nassat-muted)' }}>
                  {convo.last_message || 'Start a conversation...'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="hidden md:flex flex-1 flex-col" style={{ background: 'var(--nassat-card)' }}>
        {selectedConvo ? (
          <>
            {/* Chat header */}
            <div className="flex items-center gap-3 p-3" style={{ borderBottom: '1px solid var(--nassat-border)' }}>
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                style={{ background: otherUser?.avatar_url ? `url(${otherUser.avatar_url}) center/cover` : 'var(--nassat-green)' }}
              >
                {!otherUser?.avatar_url && (otherUser?.full_name?.[0]?.toUpperCase() || '?')}
              </div>
              <div>
                <div className="font-semibold text-sm">{otherUser?.full_name}</div>
                <div className="text-xs" style={{ color: 'var(--nassat-muted)' }}>@{otherUser?.username}</div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => {
                const isMine = msg.sender_id === user.id
                return (
                  <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div className="flex items-end gap-2 max-w-[70%]">
                      {!isMine && (
                        <div
                          className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold"
                          style={{ background: 'var(--nassat-green)' }}
                        >
                          {msg.profiles?.full_name?.[0]?.toUpperCase() || '?'}
                        </div>
                      )}
                      <div>
                        <div
                          className="px-4 py-2 rounded-2xl text-sm"
                          style={{
                            background: isMine ? 'var(--nassat-green)' : 'var(--nassat-hover)',
                            color: isMine ? 'white' : 'var(--nassat-text)',
                            borderBottomRightRadius: isMine ? '4px' : '16px',
                            borderBottomLeftRadius: isMine ? '16px' : '4px'
                          }}
                        >
                          {msg.content}
                        </div>
                        <div className={`text-xs mt-1 ${isMine ? 'text-right' : ''}`} style={{ color: 'var(--nassat-muted)' }}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEnd} />
            </div>

            {/* Input */}
            <div className="p-3 flex gap-2" style={{ borderTop: '1px solid var(--nassat-border)' }}>
              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                placeholder="Type a message..."
                className="flex-1 p-3 rounded-full text-sm outline-none"
                style={{ background: 'var(--nassat-hover)' }}
              />
              <button
                onClick={sendMessage}
                disabled={!newMessage.trim()}
                className="px-6 py-3 rounded-full text-white font-bold text-sm disabled:opacity-40"
                style={{ background: 'var(--nassat-green)' }}
              >
                Send
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--nassat-muted)' }}>
            <div className="text-center">
              <div className="text-5xl mb-4">💬</div>
              <p className="text-lg font-semibold">Select a chat</p>
              <p className="text-sm">Choose a conversation or start a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
