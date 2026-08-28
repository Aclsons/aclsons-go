import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { createCategory } from '@/api/categories'
import { ApiError } from '@/api/client'
import { BackButton } from '@/components/back-button'
import { CategoryForm } from '@/components/categories/CategoryForm'

export const Route = createFileRoute('/_authenticated/categories/new')({
  component: NewCategoryPage,
})

function NewCategoryPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'category'] })
      toast.success('Category created')
      navigate({ to: '/categories' })
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create category'),
  })

  return (
    <div className="space-y-4">
      <BackButton />
      <h1 className="text-2xl font-semibold">New Category</h1>
      <CategoryForm submitLabel="Create Category" submitting={mutation.isPending} onSubmit={(input) => mutation.mutate(input)} />
    </div>
  )
}
