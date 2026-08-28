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

import { resolveAssetUrl } from '@/api/client'
import { listCategories, updateCategoryOrder } from '@/api/categories'
import { ActiveBadge } from '@/components/badges'
import { HistoryButton } from '@/components/audit/HistoryButton'
import { SortableRow } from '@/components/cms/SortableRow'
import { EditLink } from '@/components/edit-link'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { Button } from '@/components/ui/button'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePagination } from '@/lib/pagination'
import type { Category } from '@/types/api'

export const Route = createFileRoute('/_authenticated/categories/')({
  component: CategoriesListPage,
})

function CategoriesListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['categories'], queryFn: listCategories })

  const reorderMutation = useMutation({
    mutationFn: ({ id, order }: { id: number; order: number }) => updateCategoryOrder(id, order),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })

  const categories = [...(data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder)
  const { page, setPage, limit, setLimit, pageItems, total, totalPages } = usePagination(categories)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = categories.findIndex((c) => c.id === active.id)
    const newIndex = categories.findIndex((c) => c.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const reordered = arrayMove(categories, oldIndex, newIndex)
    queryClient.setQueryData<Category[]>(
      ['categories'],
      reordered.map((c, i) => ({ ...c, displayOrder: i })),
    )
    reordered.forEach((c, i) => {
      if (c.displayOrder !== i) reorderMutation.mutate({ id: c.id, order: i })
    })
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <ListPageHeader
        title="Categories"
        action={
          <div className="flex gap-2">
            <HistoryButton to="/categories/history" />
            <Button onClick={() => navigate({ to: '/categories/new' })}>Add Category</Button>
          </div>
        }
      />

      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ListShell page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} onLimitChange={setLimit}>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd} autoScroll={false}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8" />
                  <TableHead>Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.length === 0 ? (
                  <EmptyTableRow colSpan={5}>No categories yet</EmptyTableRow>
                ) : (
                  <SortableContext items={pageItems.map((c) => c.id)} strategy={verticalListSortingStrategy}>
                    {pageItems.map((c) => (
                      <SortableRow key={c.id} id={c.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {c.imageUrl ? (
                              <img
                                src={resolveAssetUrl(c.imageUrl) ?? undefined}
                                alt=""
                                className="h-8 w-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs">
                                {c.name.charAt(0)}
                              </div>
                            )}
                            {c.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{c.slug}</TableCell>
                        <TableCell>
                          <ActiveBadge active={c.isActive} />
                        </TableCell>
                        <TableCell className="text-right">
                          <EditLink to="/categories/$categoryId" params={{ categoryId: String(c.id) }} />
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
