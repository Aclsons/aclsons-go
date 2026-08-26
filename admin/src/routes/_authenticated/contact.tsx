import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'

import { listContactSubmissions, markContactRead } from '@/api/contact'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatDate } from '@/lib/format'

export const Route = createFileRoute('/_authenticated/contact')({
  component: ContactInboxPage,
})

function ContactInboxPage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['contact-submissions'], queryFn: listContactSubmissions })

  const markReadMutation = useMutation({
    mutationFn: markContactRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['contact-submissions'] }),
  })

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Contact Submissions</h1>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !data || data.length === 0 ? (
        <p className="text-sm text-muted-foreground">No messages yet</p>
      ) : (
        <div className="space-y-3">
          {data.map((c) => (
            <Card key={c.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">
                      {c.name} {!c.isRead && <Badge variant="blue" className="ml-2">New</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[c.email, c.phone].filter(Boolean).join(' · ')} · {formatDate(c.createdAt)}
                    </p>
                  </div>
                  {!c.isRead && (
                    <Button size="sm" variant="outline" onClick={() => markReadMutation.mutate(c.id)}>
                      Mark as read
                    </Button>
                  )}
                </div>
                <p className="text-sm">{c.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
