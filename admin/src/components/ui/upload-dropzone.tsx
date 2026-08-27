import { Image as ImageIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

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
