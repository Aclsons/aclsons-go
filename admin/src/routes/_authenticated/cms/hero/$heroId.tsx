import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { heroApi } from '@/api/cms'
import { ApiError } from '@/api/client'
import { AuditHistory } from '@/components/audit/AuditHistory'
import { BackButton } from '@/components/back-button'
import { HeroSlideForm } from '@/components/cms/HeroSlideForm'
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

export const Route = createFileRoute('/_authenticated/cms/hero/$heroId')({
  component: EditHeroSlidePage,
})

function EditHeroSlidePage() {
  const { heroId } = Route.useParams()
  const id = Number(heroId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data: slide, isLoading } = useQuery({ queryKey: ['hero-slide', id], queryFn: () => heroApi.get(id) })

  const updateMutation = useMutation({
    mutationFn: (input: Parameters<typeof heroApi.update>[1]) => heroApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hero-slides'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'hero_slide'] })
      toast.success('Hero slide updated')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to update slide'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => heroApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hero-slides'] })
      queryClient.invalidateQueries({ queryKey: ['audit', 'hero_slide'] })
      toast.success('Hero slide deleted')
      navigate({ to: '/cms/hero' })
    },
  })

  if (isLoading || !slide) return <p className="text-sm text-muted-foreground">Loading…</p>

  return (
    <div className="space-y-4">
      <BackButton />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Edit Hero Slide</h1>
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">Delete</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this slide?</AlertDialogTitle>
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
          <HeroSlideForm
            initial={slide}
            submitLabel="Save Changes"
            submitting={updateMutation.isPending}
            onSubmit={(input) => updateMutation.mutate(input)}
          />
        </TabsContent>

        <TabsContent value="history">
          <AuditHistory entityType="hero_slide" entityId={id} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
