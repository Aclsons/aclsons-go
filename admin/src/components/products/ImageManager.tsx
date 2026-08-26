import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Trash2, Upload } from 'lucide-react'
import type { ChangeEvent, ReactNode } from 'react'
import { useRef, useState } from 'react'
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
import { Button } from '@/components/ui/button'
import type { Product } from '@/types/api'

export function ImageManager({ product }: { product: Product }) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['product', product.id] })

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

  async function handleFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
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
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <div key={img.id} className="group relative overflow-hidden rounded-md border">
            <img
              src={resolveAssetUrl(img.imageUrl) ?? undefined}
              alt=""
              className="h-28 w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/60 p-1">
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
          </div>
        ))}
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelected} />
      <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
        <Upload className="mr-1.5 h-4 w-4" />
        {uploading ? 'Uploading…' : 'Upload image'}
      </Button>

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
