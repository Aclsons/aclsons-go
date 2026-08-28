import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

import { heroApi } from '@/api/cms'
import { ApiError } from '@/api/client'
import { BackButton } from '@/components/back-button'
import { HeroSlideForm } from '@/components/cms/HeroSlideForm'

export const Route = createFileRoute('/_authenticated/cms/hero/new')({
  component: NewHeroSlidePage,
})

function NewHeroSlidePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: heroApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hero-slides'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'hero_slide'] })
      toast.success('Hero slide created')
      navigate({ to: '/cms/hero' })
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create slide'),
  })

  return (
    <div className="space-y-4">
      <BackButton />
      <h1 className="text-2xl font-semibold">New Hero Slide</h1>
      <HeroSlideForm submitLabel="Create Slide" submitting={mutation.isPending} onSubmit={(input) => mutation.mutate(input)} />
    </div>
  )
}
