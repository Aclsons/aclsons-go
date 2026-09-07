import { Film, Image as ImageIcon, Play } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/** Click-or-drag file target used everywhere a form uploads a single image or video. */
export function UploadDropzone({
  preview,
  title,
  subtitle,
  accept,
  onFile,
  className,
}: {
  preview: ReactNode
  title: string
  subtitle: string
  accept: string
  onFile: (file: File) => void
  className?: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
      }}
      onDragOver={(e) => {
        e.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        const file = e.dataTransfer.files?.[0]
        if (file) onFile(file)
      }}
      className={cn(
        'flex cursor-pointer items-center gap-4 rounded-lg border border-dashed bg-background/60 p-4 text-left transition-colors hover:border-primary/50 hover:bg-accent/30',
        dragOver && 'border-primary bg-accent/40',
        className,
      )}
    >
      {preview}
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-foreground">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onFile(file)
        }}
      />
    </div>
  )
}

/** Standard image preview thumbnail for an UploadDropzone, with an empty placeholder state. */
export function ImagePreview({ src, shape = 'wide' }: { src?: string; shape?: 'wide' | 'square' | 'circle' }) {
  const shapeClass =
    shape === 'circle' ? 'h-16 w-16 rounded-full' : shape === 'square' ? 'h-20 w-20 rounded-lg' : 'h-16 w-24 rounded-lg'

  if (!src) {
    return (
      <div className={cn(shapeClass, 'flex shrink-0 items-center justify-center bg-muted text-muted-foreground')}>
        <ImageIcon className="h-5 w-5" />
      </div>
    )
  }

  return <img src={src} alt="" className={cn(shapeClass, 'shrink-0 object-cover')} />
}

/**
 * Video preview thumbnail for an UploadDropzone. When a video is set,
 * clicking the thumbnail opens it in a popup player instead of triggering
 * the dropzone's own upload click — `stopPropagation` is what separates the
 * two, since this sits inside the dropzone's own clickable area.
 */
export function VideoPreview({ src, label }: { src?: string; label: string }) {
  const [open, setOpen] = useState(false)

  if (!src) {
    return (
      <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Film className="h-5 w-5" />
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        aria-label={`Preview ${label}`}
        className="group relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black"
      >
        <video src={src} className="h-full w-full object-cover opacity-80" muted preload="metadata" />
        <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/40">
          <Play className="h-6 w-6 fill-white text-white" />
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogTitle className="sr-only">{label}</DialogTitle>
          <video src={src} controls autoPlay className="max-h-[70vh] w-full rounded-md bg-black" />
        </DialogContent>
      </Dialog>
    </>
  )
}
