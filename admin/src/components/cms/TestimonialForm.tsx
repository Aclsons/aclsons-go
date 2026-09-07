import { useState } from 'react'
import { toast } from 'sonner'

import type { TestimonialInput } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { uploadFile } from '@/api/uploads'
import { FormSection, ToggleRow } from '@/components/form-section'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ImagePreview, UploadDropzone } from '@/components/ui/upload-dropzone'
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
      className="max-w-2xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ name, content, rating: Number(rating), avatarUrl, isActive })
      }}
    >
      <FormSection title="Details">
        <div className="space-y-1.5">
          <Label htmlFor="name">
            Name <span className="text-destructive">*</span>
          </Label>
          <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="content">Review text</Label>
          <Textarea
            id="content"
            rows={4}
            placeholder="Leave blank for a star-only rating, same as some real Google reviews"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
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
      </FormSection>

      <FormSection title="Avatar">
        <UploadDropzone
          preview={<ImagePreview src={avatarUrl ? (resolveAssetUrl(avatarUrl) ?? undefined) : undefined} shape="circle" />}
          title={uploading ? 'Uploading…' : avatarUrl ? 'Replace avatar' : 'Upload avatar'}
          subtitle="Click to browse or drag and drop"
          accept="image/*"
          onFile={handleAvatar}
        />
      </FormSection>

      <FormSection
        title="Visibility"
        footer={
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : submitLabel}
          </Button>
        }
      >
        <ToggleRow
          label="Active"
          description="Shown in the storefront testimonials section"
          checked={isActive}
          onCheckedChange={setIsActive}
        />
      </FormSection>
    </form>
  )
}
