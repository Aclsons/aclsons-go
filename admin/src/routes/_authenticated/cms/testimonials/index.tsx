import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Star } from 'lucide-react'

import { testimonialApi } from '@/api/cms'
import { resolveAssetUrl } from '@/api/client'
import { ActiveBadge } from '@/components/badges'
import { OrderButtons } from '@/components/cms/OrderButtons'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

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

  function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= testimonials.length) return
    reorderMutation.mutate({ id: testimonials[index].id, order: testimonials[target].displayOrder })
    reorderMutation.mutate({ id: testimonials[target].id, order: testimonials[index].displayOrder })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Testimonials</h1>
        <Button onClick={() => navigate({ to: '/cms/testimonials/new' })}>Add Testimonial</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Content</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Order</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {testimonials.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">No testimonials yet</TableCell>
              </TableRow>
            ) : (
              testimonials.map((t, i) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {t.avatarUrl ? (
                        <img src={resolveAssetUrl(t.avatarUrl) ?? undefined} alt="" className="h-7 w-7 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs">{t.name.charAt(0)}</div>
                      )}
                      {t.name}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">{t.content}</TableCell>
                  <TableCell>
                    <div className="flex">
                      {Array.from({ length: 5 }, (_, i2) => (
                        <Star key={i2} className={`h-3.5 w-3.5 ${i2 < t.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} />
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <ActiveBadge active={t.isActive} />
                  </TableCell>
                  <TableCell>
                    <OrderButtons onUp={() => move(i, -1)} onDown={() => move(i, 1)} upDisabled={i === 0} downDisabled={i === testimonials.length - 1} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Link to="/cms/testimonials/$testimonialId" params={{ testimonialId: String(t.id) }} className="text-sm text-primary hover:underline">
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
