import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { faqApi } from '@/api/cms'
import { ApiError } from '@/api/client'
import { BackButton } from '@/components/back-button'
import { FAQForm } from '@/components/cms/FAQForm'

export const Route = createFileRoute('/_authenticated/cms/faq/new')({
  component: NewFAQPage,
})

function NewFAQPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: faqApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faqs'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'faq'] })
      toast.success('FAQ created')
      navigate({ to: '/cms/faq' })
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create FAQ'),
  })

  return (
    <div className="space-y-4">
      <BackButton />
      <h1 className="text-2xl font-semibold">New FAQ</h1>
      <FAQForm submitLabel="Create FAQ" submitting={mutation.isPending} onSubmit={(input) => mutation.mutate(input)} />
    </div>
  )
}
