import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { testimonialApi } from '@/api/cms'
import { ApiError } from '@/api/client'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { TestimonialForm } from '@/components/cms/TestimonialForm'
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

export const Route = createFileRoute('/_authenticated/cms/testimonials/$testimonialId')({
  component: EditTestimonialPage,
})

function EditTestimonialPage() {
  const { testimonialId } = Route.useParams()
  const id = Number(testimonialId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data: testimonial, isLoading } = useQuery({
    queryKey: ['testimonial', id],
    queryFn: () => testimonialApi.get(id),
  })

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof testimonialApi.update>[1]) => testimonialApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['testimonials'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'testimonial'] })
      toast.success('Testimonial updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update testimonial'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => testimonialApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['testimonials'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'testimonial'] })
      toast.success('Testimonial deleted')
      navigate({ to: '/cms/testimonials' })
    },
  })

  if (isLoading || !testimonial) return <p className="text-sm text-muted-foreground">Loading…</p>

  return (
    <div className="space-y-4">
      <BackButton />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Edit Testimonial</h1>
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">Delete</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this testimonial?</AlertDialogTitle>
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
          <TestimonialForm
            initial={testimonial}
            submitLabel="Save Changes"
            submitting={updateMutation.isPending}
            onSubmit={(input) => updateMutation.mutate(input)}
          />
        </TabsContent>

        <TabsContent value="history">
          <AuditHistory entityType="testimonial" entityId={id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
