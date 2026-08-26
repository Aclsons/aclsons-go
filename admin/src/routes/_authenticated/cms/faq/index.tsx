import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'

import { faqApi } from '@/api/cms'
import { ActiveBadge } from '@/components/badges'
import { OrderButtons } from '@/components/cms/OrderButtons'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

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

  function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= faqs.length) return
    reorderMutation.mutate({ id: faqs[index].id, order: faqs[target].displayOrder })
    reorderMutation.mutate({ id: faqs[target].id, order: faqs[index].displayOrder })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">FAQ</h1>
        <Button onClick={() => navigate({ to: '/cms/faq/new' })}>Add FAQ</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Question</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Order</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {faqs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">No FAQs yet</TableCell>
              </TableRow>
            ) : (
              faqs.map((f, i) => (
                <TableRow key={f.id}>
                  <TableCell className="max-w-md truncate">{f.question}</TableCell>
                  <TableCell>
                    <ActiveBadge active={f.isActive} />
                  </TableCell>
                  <TableCell>
                    <OrderButtons onUp={() => move(i, -1)} onDown={() => move(i, 1)} upDisabled={i === 0} downDisabled={i === faqs.length - 1} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Link to="/cms/faq/$faqId" params={{ faqId: String(f.id) }} className="text-sm text-primary hover:underline">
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
