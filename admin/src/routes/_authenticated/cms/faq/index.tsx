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

import { faqApi } from '@/api/cms'
import { ActiveBadge } from '@/components/badges'
import { HistoryButton } from '@/components/audit/HistoryButton'
import { EditLink } from '@/components/edit-link'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { SortableRow } from '@/components/cms/SortableRow'
import { Button } from '@/components/ui/button'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePagination } from '@/lib/pagination'
import type { FAQ } from '@/types/api'

export const Route = createFileRoute('/_authenticated/cms/faq/')({
  component: FAQListPage,
})

function FAQListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['faqs'], queryFn: faqApi.list })

  const reorderMutation = useMutation({
    mutationFn: ({ id, order }: { id: number; order: number }) => faqApi.reorder(id, order),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['faqs'] }),
  })

  const faqs = [...(data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder)
  const { page, setPage, limit, setLimit, pageItems, total, totalPages } = usePagination(faqs)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = faqs.findIndex((f) => f.id === active.id)
    const newIndex = faqs.findIndex((f) => f.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(faqs, oldIndex, newIndex)
    queryClient.setQueryData<FAQ[]>(['faqs'], reordered.map((f, i) => ({ ...f, displayOrder: i })))
    reordered.forEach((f, i) => {
      if (f.displayOrder !== i) reorderMutation.mutate({ id: f.id, order: i })
    })
  }

  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader
        title="FAQ"
        action={
          <div className="flex gap-2">
            <HistoryButton to="/cms/faq/history" />
            <Button onClick={() => navigate({ to: '/cms/faq/new' })}>Add FAQ</Button>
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
                  <TableHead>Question</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.length === 0 ? (
                  <EmptyTableRow colSpan={4}>No FAQs yet</EmptyTableRow>
                ) : (
                  <SortableContext items={pageItems.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                    {pageItems.map((f) => (
                      <SortableRow key={f.id} id={f.id}>
                        <TableCell className="max-w-md truncate">{f.question}</TableCell>
                        <TableCell>
                          <ActiveBadge active={f.isActive} />
                        </TableCell>
                        <TableCell className="text-right">
                          <EditLink to="/cms/faq/$faqId" params={{ faqId: String(f.id) }} />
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
