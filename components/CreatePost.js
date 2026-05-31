'use client'

import { useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'

export default function CreatePost({ profile, onPost }) {
  const [content, setContent] = useState('')
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [posting, setPosting] = useState(false)
  const fileRef = useRef()

  const handleImage = (e) => {
    const file = e.target.files[0]
    if (file) {
      setImage(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async () => {
    if (!content.trim() && !image) return
    setPosting(true)

    let imageUrl = null

    // Upload image if present
    if (image) {
      const ext = image.name.split('.').pop()
      const fileName = `${Date.now()}.${ext}`
      const { data: uploadData } = await supabase.storage
        .from('post-images')
        .upload(fileName, image)

      if (uploadData) {
        const { data: urlData } = supabase.storage
          .from('post-images')
          .getPublicUrl(uploadData.path)
        imageUrl = urlData.publicUrl
      }
    }

    // Create post
    const { data: newPost, error } = await supabase
      .from('posts')
      .insert({
        user_id: profile.id,
        content: content.trim(),
        image_url: imageUrl,
      })
      .select()
      .single()

    if (!error && newPost) {
      onPost(newPost)
      setContent('')
      setImage(null)
      setImagePreview(null)
    }

    setPosting(false)
  }

  return (
    <div className="rounded-lg p-4 shadow-sm" style={{ background: 'var(--nassat-card)' }}>
      <div className="flex gap-3">
        <div
          className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold"
          style={{ background: 'var(--nassat-green)' }}
        >
          {profile?.full_name?.[0]?.toUpperCase() || 'N'}
        </div>
        <div className="flex-1">
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="What's on your mind?"
            className="w-full p-3 rounded-2xl text-base resize-none outline-none border-0"
            style={{ background: 'var(--nassat-hover)' }}
            rows={2}
          />
        </div>
      </div>

      {/* Image preview */}
      {imagePreview && (
        <div className="mt-3 relative">
          <img src={imagePreview} alt="Preview" className="w-full max-h-[300px] object-cover rounded-lg" />
          <button
            onClick={() => { setImage(null); setImagePreview(null) }}
            className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
            style={{ background: 'rgba(0,0,0,0.6)' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: '1px solid var(--nassat-border)' }}>
        <div className="flex gap-1">
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium hover:opacity-80"
            style={{ color: '#45bd62' }}
          >
            📷 Photo
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
        </div>

        <button
          onClick={handleSubmit}
          disabled={posting || (!content.trim() && !image)}
          className="px-6 py-2 rounded-lg text-white font-bold text-sm disabled:opacity-40"
          style={{ background: 'var(--nassat-green)' }}
        >
          {posting ? 'Posting...' : 'Post'}
        </button>
      </div>
    </div>
  )
}
