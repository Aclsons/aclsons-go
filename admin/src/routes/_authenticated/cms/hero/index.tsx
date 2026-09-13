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

import { heroApi } from '@/api/cms'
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
import type { HeroSlide } from '@/types/api'

export const Route = createFileRoute('/_authenticated/cms/hero/')({
  component: HeroListPage,
})

function HeroListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['hero-slides'], queryFn: heroApi.list })

  const reorderMutation = useMutation({
    mutationFn: ({ id, order }: { id: number; order: number }) => heroApi.reorder(id, order),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['hero-slides'] }),
  })

  const slides = [...(data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder)
  const { page, setPage, limit, setLimit, pageItems, total, totalPages } = usePagination(slides)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = slides.findIndex((s) => s.id === active.id)
    const newIndex = slides.findIndex((s) => s.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(slides, oldIndex, newIndex)
    queryClient.setQueryData<HeroSlide[]>(
      ['hero-slides'],
      reordered.map((s, i) => ({ ...s, displayOrder: i })),
    )
    reordered.forEach((s, i) => {
      if (s.displayOrder !== i) reorderMutation.mutate({ id: s.id, order: i })
    })
  }

  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader
        title="Hero Slides"
        action={
          <div className="flex gap-2">
            <HistoryButton to="/cms/hero/history" />
            <Button onClick={() => navigate({ to: '/cms/hero/new' })}>Add Slide</Button>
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
                  <TableHead>Media</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.length === 0 ? (
                  <EmptyTableRow colSpan={5}>No hero slides yet</EmptyTableRow>
                ) : (
                  <SortableContext items={pageItems.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                    {pageItems.map((s) => (
                      <SortableRow key={s.id} id={s.id}>
                        <TableCell>
                          {s.videoUrl ? (
                            <span className="text-xs text-purple-700">Video</span>
                          ) : s.imageUrl ? (
                            <img
                              src={resolveAssetUrl(s.imageUrl) ?? undefined}
                              alt=""
                              className="h-10 w-16 rounded object-cover"
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground">None</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {s.title || <span className="italic text-muted-foreground">Untitled</span>}
                        </TableCell>
                        <TableCell>
                          <ActiveBadge active={s.isActive} />
                        </TableCell>
                        <TableCell className="text-right">
                          <EditLink to="/cms/hero/$heroId" params={{ heroId: String(s.id) }} />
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
