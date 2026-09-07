import { useState } from 'react'
import { toast } from 'sonner'

import type { HeroSlideInput } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { uploadFile } from '@/api/uploads'
import { FormSection, ToggleRow } from '@/components/form-section'
import { HelpDialog } from '@/components/help-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ImagePreview, UploadDropzone, VideoPreview } from '@/components/ui/upload-dropzone'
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
  const [mobileVideoUrl, setMobileVideoUrl] = useState(initial?.mobileVideoUrl ?? '')
  const [linkUrl, setLinkUrl] = useState(initial?.linkUrl ?? '')
  const [linkText, setLinkText] = useState(initial?.linkText ?? '')
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [uploadingMobileVideo, setUploadingMobileVideo] = useState(false)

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

  async function handleMobileVideo(file: File) {
    setUploadingMobileVideo(true)
    try {
      setMobileVideoUrl(await uploadFile(file, 'videos/hero'))
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploadingMobileVideo(false)
    }
  }

  return (
    <form
      className="max-w-2xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ title, subtitle, imageUrl, videoUrl, mobileVideoUrl, linkUrl, linkText, isActive })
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
            <div className="flex items-center gap-1.5">
              <Label htmlFor="linkUrl">Link URL</Label>
              <HelpDialog title="Link URL & link text" description="Adds an optional call-to-action button on this slide.">
                <p>
                  If both fields are filled in, the storefront shows a button on top of the slide using{' '}
                  <span className="font-medium text-foreground">link text</span> as its label — clicking it sends the
                  shopper to <span className="font-medium text-foreground">link URL</span>.
                </p>
                <p className="text-muted-foreground">
                  Example: link text "Shop Spices", link URL "/products?category=spices". Leave both blank for a
                  slide with no button.
                </p>
              </HelpDialog>
            </div>
            <Input id="linkUrl" placeholder="/products?category=spices" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="linkText">Link text</Label>
            <Input id="linkText" placeholder="Shop Spices" value={linkText} onChange={(e) => setLinkText(e.target.value)} />
          </div>
        </div>
      </FormSection>

      <FormSection title="Media" description="A video takes priority over the image when both are set.">
        <div className="space-y-1.5">
          <Label>Image</Label>
          <p className="text-xs text-muted-foreground">JPG, PNG, WebP, GIF, or SVG · up to 5MB · recommended 1920×1080 (16:9), landscape</p>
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
          <p className="text-xs text-muted-foreground">
            MP4 or WebM · up to 5MB · recommended 16:9 landscape, shown on tablet and desktop
          </p>
          <UploadDropzone
            preview={<VideoPreview src={videoUrl ? (resolveAssetUrl(videoUrl) ?? undefined) : undefined} label="Video" />}
            title={uploadingVideo ? 'Uploading…' : videoUrl ? 'Replace video' : 'Upload video'}
            subtitle={videoUrl ? 'Click the thumbnail to preview, or here to replace' : 'Click to browse or drag and drop'}
            accept="video/*"
            onFile={handleVideo}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Mobile video (optional)</Label>
          <p className="text-xs text-muted-foreground">
            MP4 or WebM · up to 5MB · recommended 9:16 portrait, shown on phone screens instead of the video above.
            Falls back to the video above if left blank.
          </p>
          <UploadDropzone
            preview={
              <VideoPreview
                src={mobileVideoUrl ? (resolveAssetUrl(mobileVideoUrl) ?? undefined) : undefined}
                label="Mobile video"
              />
            }
            title={uploadingMobileVideo ? 'Uploading…' : mobileVideoUrl ? 'Replace mobile video' : 'Upload mobile video'}
            subtitle={mobileVideoUrl ? 'Click the thumbnail to preview, or here to replace' : 'Click to browse or drag and drop'}
            accept="video/*"
            onFile={handleMobileVideo}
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
