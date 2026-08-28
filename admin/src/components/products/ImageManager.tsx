import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { toast } from 'sonner'

import { resolveAssetUrl } from '@/api/client'
import { addProductImage, deleteProductImage, reorderProductImages } from '@/api/products'
import { uploadFile } from '@/api/uploads'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { UploadDropzone } from '@/components/ui/upload-dropzone'
import type { Product } from '@/types/api'

export function ImageManager({ product }: { product: Product }) {
  const queryClient = useQueryClient()
  const [uploading, setUploading] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['product', product.id] })
    queryClient.invalidateQueries({ queryKey: ['audit', 'product'] })
  }

  const addMutation = useMutation({
    mutationFn: (imageUrl: string) => addProductImage(product.id, imageUrl),
    onSuccess: () => {
      invalidate()
      toast.success('Image added')
    },
    onError: () => toast.error('Failed to add image'),
  })

  const deleteMutation = useMutation({
    mutationFn: (imageId: number) => deleteProductImage(product.id, imageId),
    onSuccess: () => {
      invalidate()
      toast.success('Image removed')
    },
    onError: () => toast.error('Failed to remove image'),
  })

  const reorderMutation = useMutation({
    mutationFn: (order: { id: number; displayOrder: number }[]) => reorderProductImages(product.id, order),
    onSuccess: () => invalidate(),
    onError: () => toast.error('Failed to reorder images'),
  })

  async function handleFileSelected(file: File) {
    setUploading(true)
    try {
      const url = await uploadFile(file, 'products')
      addMutation.mutate(url)
    } catch {
      toast.error('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  function move(index: number, dir: -1 | 1) {
    const images = [...product.images].sort((a, b) => a.displayOrder - b.displayOrder)
    const target = index + dir
    if (target < 0 || target >= images.length) return
    const a = images[index]
    const b = images[target]
    reorderMutation.mutate([
      { id: a.id, displayOrder: b.displayOrder },
      { id: b.id, displayOrder: a.displayOrder },
    ])
  }

  const images = [...product.images].sort((a, b) => a.displayOrder - b.displayOrder)

  return (
    <div className="space-y-4">
      {images.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed py-10 text-center">
          <ImagePlus className="h-6 w-6 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">No images yet</p>
          <p className="text-xs text-muted-foreground">Upload one below to show it on the storefront</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((img, i) => (
            <div key={img.id} className="group relative overflow-hidden rounded-lg border">
              <img
                src={resolveAssetUrl(img.imageUrl) ?? undefined}
                alt=""
                className="h-28 w-full object-cover transition-transform duration-200 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                <div className="flex gap-1">
                  <IconButton onClick={() => move(i, -1)} disabled={i === 0} title="Move left">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton onClick={() => move(i, 1)} disabled={i === images.length - 1} title="Move right">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
                <IconButton onClick={() => setPendingDeleteId(img.id)} title="Delete">
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
              {i === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Primary
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      <UploadDropzone
        preview={<ImagePlus className="h-5 w-5 shrink-0 text-muted-foreground" />}
        title={uploading ? 'Uploading…' : 'Upload image'}
        subtitle="Click to browse or drag and drop"
        accept="image/*"
        onFile={handleFileSelected}
      />

      <AlertDialog open={pendingDeleteId !== null} onOpenChange={(open) => !open && setPendingDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this image?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDeleteId !== null) deleteMutation.mutate(pendingDeleteId)
                setPendingDeleteId(null)
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function IconButton({
  children,
  onClick,
  disabled,
  title,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  title: string
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="rounded bg-white/20 p-1 text-white hover:bg-white/30 disabled:opacity-30"
    >
      {children}
    </button>
  )
}
