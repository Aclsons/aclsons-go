import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'

import { heroApi } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { ActiveBadge } from '@/components/badges'
import { OrderButtons } from '@/components/cms/OrderButtons'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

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

  function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= slides.length) return
    const a = slides[index]
    const b = slides[target]
    reorderMutation.mutate({ id: a.id, order: b.displayOrder })
    reorderMutation.mutate({ id: b.id, order: a.displayOrder })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Hero Slides</h1>
        <Button onClick={() => navigate({ to: '/cms/hero/new' })}>Add Slide</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Media</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Order</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {slides.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  No hero slides yet
                </TableCell>
              </TableRow>
            ) : (
              slides.map((s, i) => (
                <TableRow key={s.id}>
                  <TableCell>
                    {s.videoUrl ? (
                      <span className="text-xs text-purple-700">Video</span>
                    ) : s.imageUrl ? (
                      <img src={resolveAssetUrl(s.imageUrl) ?? undefined} alt="" className="h-10 w-16 rounded object-cover" />
                    ) : (
                      <span className="text-xs text-muted-foreground">None</span>
                    )}
                  </TableCell>
                  <TableCell>{s.title || <span className="italic text-muted-foreground">Untitled</span>}</TableCell>
                  <TableCell>
                    <ActiveBadge active={s.isActive} />
                  </TableCell>
                  <TableCell>
                    <OrderButtons onUp={() => move(i, -1)} onDown={() => move(i, 1)} upDisabled={i === 0} downDisabled={i === slides.length - 1} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Link to="/cms/hero/$heroId" params={{ heroId: String(s.id) }} className="text-sm text-primary hover:underline">
                      Edit
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
