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
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'

import { resolveAssetUrl } from '@/api/client'
import { listCategories, updateCategoryOrder } from '@/api/categories'
import { ActiveBadge } from '@/components/badges'
import { HistoryButton } from '@/components/audit/HistoryButton'
import { SortableRow } from '@/components/cms/SortableRow'
import { EditLink } from '@/components/edit-link'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { ViewToggle } from '@/components/view-toggle'
import { Button } from '@/components/ui/button'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePagination } from '@/lib/pagination'
import { useViewMode } from '@/lib/view-mode'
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
  const [view, setView] = useViewMode('categories')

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
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader
        title="Categories"
        action={
          <div className="flex gap-2">
            <ViewToggle value={view} onChange={setView} />
            <HistoryButton to="/categories/history" />
            <Button onClick={() => navigate({ to: '/categories/new' })}>Add Category</Button>
          </div>
        }
      />

      {view === 'grid' && (
        <p className="-mt-2 shrink-0 text-xs text-muted-foreground">
          Switch to list view to drag-reorder categories.
        </p>
      )}

      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ListShell page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} onLimitChange={setLimit}>
          {view === 'grid' ? (
            pageItems.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">No categories yet</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {pageItems.map((c) => (
                  <Link
                    key={c.id}
                    to="/categories/$categoryId"
                    params={{ categoryId: String(c.id) }}
                    className="group rounded-lg border bg-card p-3 text-center transition-shadow hover:shadow-md"
                  >
                    <div className="aspect-square overflow-hidden rounded-md bg-muted">
                      {c.imageUrl ? (
                        <img
                          src={resolveAssetUrl(c.imageUrl) ?? undefined}
                          alt=""
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-2xl font-medium text-muted-foreground">
                          {c.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <p className="mt-2 truncate text-sm font-medium">{c.name}</p>
                    <div className="mt-1 flex justify-center">
                      <ActiveBadge active={c.isActive} />
                    </div>
                  </Link>
                ))}
              </div>
            )
          ) : (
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
          )}
        </ListShell>
      )}
    </div>
  )
}
