import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { ApiError } from '@/api/client'
import { deleteProduct, getProduct, updateProduct } from '@/api/products'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { FormSection } from '@/components/form-section'
import { ImageManager } from '@/components/products/ImageManager'
import { ProductForm } from '@/components/products/ProductForm'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const Route = createFileRoute('/_authenticated/products/$productId')({
  component: EditProductPage,
})

function EditProductPage() {
  const { productId } = Route.useParams()
  const id = Number(productId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => getProduct(id),
  })

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof updateProduct>[1]) => updateProduct(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product', id] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'product'] })
      toast.success('Product updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update product'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'product'] })
      toast.success('Product deleted')
      navigate({ to: '/products' })
    },
    onError: () => toast.error('Failed to delete product'),
  })

  if (isLoading || !product) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  return (
    <div className="space-y-6">
      <BackButton />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Edit Product</h1>
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete "{product.title}"?</AlertDialogTitle>
              <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => deleteMutation.mutate()}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-6">
          <ProductForm
            initial={product}
            submitLabel="Save Changes"
            submitting={updateMutation.isPending}
            onSubmit={(input) => updateMutation.mutate(input)}
          />

          <div className="max-w-2xl">
            <FormSection title="Images" description="The first image is used as the primary product photo.">
              <ImageManager product={product} />
            </FormSection>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <AuditHistory entityType="product" entityId={id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
