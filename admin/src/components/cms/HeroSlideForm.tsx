import { Film } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import type { HeroSlideInput } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { uploadFile } from '@/api/uploads'
import { FormSection, ToggleRow } from '@/components/form-section'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ImagePreview, UploadDropzone } from '@/components/ui/upload-dropzone'
import type { HeroSlide } from '@/types/api'

export function HeroSlideForm({
  initial,
  onSubmit,
  submitLabel,
  submitting,
}: {
  initial?: HeroSlide
  onSubmit: (input: HeroSlideInput) => void
  submitLabel: string
  submitting: boolean
}) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [subtitle, setSubtitle] = useState(initial?.subtitle ?? '')
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '')
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? '')
  const [linkUrl, setLinkUrl] = useState(initial?.linkUrl ?? '')
  const [linkText, setLinkText] = useState(initial?.linkText ?? '')
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)

  async function handleImage(file: File) {
    setUploadingImage(true)
    try {
      setImageUrl(await uploadFile(file, 'hero-images'))
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadingImage(false)
    }
  }

  async function handleVideo(file: File) {
    setUploadingVideo(true)
    try {
      setVideoUrl(await uploadFile(file, 'videos/hero'))
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadingVideo(false)
    }
  }

  return (
    <form
      className="max-w-2xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ title, subtitle, imageUrl, videoUrl, linkUrl, linkText, isActive })
      }}
    >
      <FormSection title="Content">
        <div className="space-y-1.5">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="subtitle">Subtitle</Label>
          <Input id="subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="linkUrl">Link URL</Label>
            <Input id="linkUrl" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="linkText">Link text</Label>
            <Input id="linkText" value={linkText} onChange={(e) => setLinkText(e.target.value)} />
          </div>
        </div>
      </FormSection>

      <FormSection title="Media" description="A video takes priority over the image when both are set.">
        <div className="space-y-1.5">
          <Label>Image</Label>
          <UploadDropzone
            preview={<ImagePreview src={imageUrl ? (resolveAssetUrl(imageUrl) ?? undefined) : undefined} />}
            title={uploadingImage ? 'Uploading…' : imageUrl ? 'Replace image' : 'Upload image'}
            subtitle="Click to browse or drag and drop"
            accept="image/*"
            onFile={handleImage}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Video (optional)</Label>
          <UploadDropzone
            preview={
              <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Film className="h-5 w-5" />
              </div>
            }
            title={uploadingVideo ? 'Uploading…' : videoUrl ? 'Replace video' : 'Upload video'}
            subtitle={videoUrl || 'Click to browse or drag and drop'}
            accept="video/*"
            onFile={handleVideo}
          />
        </div>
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
          description="Shown in the storefront hero carousel"
          checked={isActive}
          onCheckedChange={setIsActive}
        />
      </FormSection>
    </form>
  )
}
