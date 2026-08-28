import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { testimonialApi } from '@/api/cms'
import { ApiError } from '@/api/client'
import { BackButton } from '@/components/back-button'
import { TestimonialForm } from '@/components/cms/TestimonialForm'

export const Route = createFileRoute('/_authenticated/cms/testimonials/new')({
  component: NewTestimonialPage,
})

function NewTestimonialPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: testimonialApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['testimonials'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'testimonial'] })
      toast.success('Testimonial created')
      navigate({ to: '/cms/testimonials' })
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create testimonial'),
  })

  return (
    <div className="space-y-4">
      <BackButton />
      <h1 className="text-2xl font-semibold">New Testimonial</h1>
      <TestimonialForm submitLabel="Create Testimonial" submitting={mutation.isPending} onSubmit={(input) => mutation.mutate(input)} />
    </div>
  )
}
