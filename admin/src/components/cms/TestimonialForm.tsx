import { useRef, useState } from 'react'
import { toast } from 'sonner'

import type { TestimonialInput } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { uploadFile } from '@/api/uploads'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { Testimonial } from '@/types/api'

export function TestimonialForm({
  initial,
  onSubmit,
  submitLabel,
  submitting,
}: {
  initial?: Testimonial
  onSubmit: (input: TestimonialInput) => void
  submitLabel: string
  submitting: boolean
}) {
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(initial?.name ?? '')
  const [content, setContent] = useState(initial?.content ?? '')
  const [rating, setRating] = useState(String(initial?.rating ?? 5))
  const [avatarUrl, setAvatarUrl] = useState(initial?.avatarUrl ?? '')
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [uploading, setUploading] = useState(false)

  async function handleAvatar(file: File) {
    setUploading(true)
    try {
      setAvatarUrl(await uploadFile(file, 'avatars'))
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <form
      className="max-w-xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ name, content, rating: Number(rating), avatarUrl, isActive })
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="name">Name *</Label>
        <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="content">Content *</Label>
        <Textarea id="content" required rows={4} value={content} onChange={(e) => setContent(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Rating</Label>
        <Select value={rating} onValueChange={setRating}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[1, 2, 3, 4, 5].map((n) => (
              <SelectItem key={n} value={String(n)}>
                {n} Star{n > 1 ? 's' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Avatar</Label>
        {avatarUrl && <img src={resolveAssetUrl(avatarUrl) ?? undefined} alt="" className="h-16 w-16 rounded-full object-cover" />}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) handleAvatar(file)
          }}
        />
        <div>
          <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => avatarInputRef.current?.click()}>
            {uploading ? 'Uploading…' : avatarUrl ? 'Replace avatar' : 'Upload avatar'}
          </Button>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={isActive} onCheckedChange={(v) => setIsActive(v === true)} />
        Active
      </label>
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
