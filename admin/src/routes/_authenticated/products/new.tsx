import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { createProduct } from '@/api/products'
import { ApiError } from '@/api/client'
import { BackButton } from '@/components/back-button'
import { ProductForm } from '@/components/products/ProductForm'

export const Route = createFileRoute('/_authenticated/products/new')({
  component: NewProductPage,
})

function NewProductPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'product'] })
      toast.success('Product created')
      navigate({ to: '/products' })
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create product')
    },
  })

  return (
    <div className="space-y-4">
      <BackButton />
      <h1 className="text-2xl font-semibold">New Product</h1>
      <ProductForm submitLabel="Create Product" submitting={mutation.isPending} onSubmit={(input) => mutation.mutate(input)} />
    </div>
  )
}
