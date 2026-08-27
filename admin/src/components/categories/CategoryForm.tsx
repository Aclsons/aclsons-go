import { useState } from 'react'
import { toast } from 'sonner'

import { resolveAssetUrl } from '@/api/client'
import type { CategoryInput } from '@/api/categories'
import { uploadFile } from '@/api/uploads'
import { FormSection, ToggleRow } from '@/components/form-section'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ImagePreview, UploadDropzone } from '@/components/ui/upload-dropzone'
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
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '')
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [uploading, setUploading] = useState(false)

  async function handleFile(file: File) {
    setUploading(true)
    try {
      setImageUrl(await uploadFile(file, 'categories'))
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
        onSubmit({ name, description, imageUrl, isActive })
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
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </FormSection>

      <FormSection title="Image">
        <UploadDropzone
          preview={<ImagePreview src={imageUrl ? (resolveAssetUrl(imageUrl) ?? undefined) : undefined} shape="square" />}
          title={uploading ? 'Uploading…' : imageUrl ? 'Replace image' : 'Upload image'}
          subtitle="Click to browse or drag and drop"
          accept="image/*"
          onFile={handleFile}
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
          description="Visible to customers on the storefront"
          checked={isActive}
          onCheckedChange={setIsActive}
        />
      </FormSection>
    </form>
  )
}
