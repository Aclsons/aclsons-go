import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Star } from 'lucide-react'

import { testimonialApi } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { ActiveBadge } from '@/components/badges'
import { HistoryButton } from '@/components/audit/HistoryButton'
import { EditLink } from '@/components/edit-link'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { SortableRow } from '@/components/cms/SortableRow'
import { Button } from '@/components/ui/button'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePagination } from '@/lib/pagination'
import type { Testimonial } from '@/types/api'

export const Route = createFileRoute('/_authenticated/cms/testimonials/')({
  component: TestimonialsListPage,
})

function TestimonialsListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['testimonials'], queryFn: testimonialApi.list })

  const reorderMutation = useMutation({
    mutationFn: ({ id, order }: { id: number; order: number }) => testimonialApi.reorder(id, order),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['testimonials'] }),
  })

  const testimonials = [...(data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder)
  const { page, setPage, limit, setLimit, pageItems, total, totalPages } = usePagination(testimonials)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = testimonials.findIndex((t) => t.id === active.id)
    const newIndex = testimonials.findIndex((t) => t.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(testimonials, oldIndex, newIndex)
    queryClient.setQueryData<Testimonial[]>(
      ['testimonials'],
      reordered.map((t, i) => ({ ...t, displayOrder: i })),
    )
    reordered.forEach((t, i) => {
      if (t.displayOrder !== i) reorderMutation.mutate({ id: t.id, order: i })
    })
  }

  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader
        title="Testimonials"
        action={
          <div className="flex gap-2">
            <HistoryButton to="/cms/testimonials/history" />
            <Button onClick={() => navigate({ to: '/cms/testimonials/new' })}>Add Testimonial</Button>
          </div>
        }
      />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ListShell page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} onLimitChange={setLimit}>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd} autoScroll={false}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8" />
                  <TableHead>Name</TableHead>
                  <TableHead>Content</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.length === 0 ? (
                  <EmptyTableRow colSpan={6}>No testimonials yet</EmptyTableRow>
                ) : (
                  <SortableContext items={pageItems.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                    {pageItems.map((t) => (
                      <SortableRow key={t.id} id={t.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {t.avatarUrl ? (
                              <img
                                src={resolveAssetUrl(t.avatarUrl) ?? undefined}
                                alt=""
                                className="h-7 w-7 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs">
                                {t.name.charAt(0)}
                              </div>
                            )}
                            {t.name}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-muted-foreground">
                          {t.content || <span className="italic">Star only, no review text</span>}
                        </TableCell>
                        <TableCell>
                          <div className="flex">
                            {Array.from({ length: 5 }, (_, i2) => (
                              <Star
                                key={i2}
                                className={`h-3.5 w-3.5 ${i2 < t.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`}
                              />
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <ActiveBadge active={t.isActive} />
                        </TableCell>
                        <TableCell className="text-right">
                          <EditLink to="/cms/testimonials/$testimonialId" params={{ testimonialId: String(t.id) }} />
                        </TableCell>
                      </SortableRow>
                    ))}
                  </SortableContext>
                )}
              </TableBody>
            </Table>
          </DndContext>
        </ListShell>
      )}
    </div>
  )
}
