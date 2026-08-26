import { useRef, useState } from 'react'
import { toast } from 'sonner'

import type { HeroSlideInput } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { uploadFile } from '@/api/uploads'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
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
      className="max-w-xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ title, subtitle, imageUrl, videoUrl, linkUrl, linkText, isActive })
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subtitle">Subtitle</Label>
        <Input id="subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
      </div>

      <div className="space-y-1.5">
        <Label>Image</Label>
        {imageUrl && <img src={resolveAssetUrl(imageUrl) ?? undefined} alt="" className="h-24 w-full rounded object-cover" />}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) handleImage(file)
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={uploadingImage} onClick={() => imageInputRef.current?.click()}>
          {uploadingImage ? 'Uploading…' : imageUrl ? 'Replace image' : 'Upload image'}
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label>Video (optional, takes priority over image)</Label>
        {videoUrl && <p className="truncate text-xs text-muted-foreground">{videoUrl}</p>}
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) handleVideo(file)
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={uploadingVideo} onClick={() => videoInputRef.current?.click()}>
          {uploadingVideo ? 'Uploading…' : videoUrl ? 'Replace video' : 'Upload video'}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="linkUrl">Link URL</Label>
          <Input id="linkUrl" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="linkText">Link Text</Label>
          <Input id="linkText" value={linkText} onChange={(e) => setLinkText(e.target.value)} />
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
