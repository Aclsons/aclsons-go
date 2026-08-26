import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { resolveAssetUrl } from '@/api/client'
import type { CategoryInput } from '@/api/categories'
import { uploadFile } from '@/api/uploads'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Category } from '@/types/api'

export function CategoryForm({
  initial,
  onSubmit,
  submitLabel,
  submitting,
}: {
  initial?: Category
  onSubmit: (input: CategoryInput) => void
  submitLabel: string
  submitting: boolean
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '')
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [uploading, setUploading] = useState(false)

  async function handleFile(file: File) {
    setUploading(true)
    try {
      const url = await uploadFile(file, 'categories')
      setImageUrl(url)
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
        onSubmit({ name, description, imageUrl, isActive })
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="name">Name *</Label>
        <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label>Image</Label>
        {imageUrl && (
          <img src={resolveAssetUrl(imageUrl) ?? undefined} alt="" className="h-20 w-20 rounded object-cover" />
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) handleFile(file)
          }}
        />
        <div>
          <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
            {uploading ? 'Uploading…' : imageUrl ? 'Replace image' : 'Upload image'}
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
