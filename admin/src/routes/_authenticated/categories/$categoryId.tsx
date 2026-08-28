import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { deleteCategory, getCategory, updateCategory } from '@/api/categories'
import { ApiError } from '@/api/client'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { CategoryForm } from '@/components/categories/CategoryForm'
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

export const Route = createFileRoute('/_authenticated/categories/$categoryId')({
  component: EditCategoryPage,
})

function EditCategoryPage() {
  const { categoryId } = Route.useParams()
  const id = Number(categoryId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data: category, isLoading } = useQuery({
    queryKey: ['category', id],
    queryFn: () => getCategory(id),
  })

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof updateCategory>[1]) => updateCategory(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'category'] })
      toast.success('Category updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update category'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'category'] })
      toast.success('Category deleted')
      navigate({ to: '/categories' })
    },
    onError: () => toast.error('Failed to delete category'),
  })

  if (isLoading || !category) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  return (
    <div className="space-y-4">
      <BackButton />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Edit Category</h1>
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete "{category.name}"?</AlertDialogTitle>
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

        <TabsContent value="details">
          <CategoryForm
            initial={category}
            submitLabel="Save Changes"
            submitting={updateMutation.isPending}
            onSubmit={(input) => updateMutation.mutate(input)}
          />
        </TabsContent>

        <TabsContent value="history">
          <AuditHistory entityType="category" entityId={id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
