import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { listCustomers } from '@/api/customers'
import type { CustomerSort } from '@/types/api'
import { Avatar } from '@/components/avatar'
import { CustomerStatusBadge } from '@/components/badges'
import { DetailLink } from '@/components/detail-link'
import { ListPageHeader } from '@/components/list-page-header'
import { ListShell } from '@/components/list-shell'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyTableRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DEFAULT_PAGE_SIZE, type PageSize } from '@/lib/pagination'
import { formatDate, formatRupees } from '@/lib/format'

const SORT_OPTIONS: { value: CustomerSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name-asc', label: 'Name (A-Z)' },
  { value: 'name-desc', label: 'Name (Z-A)' },
  { value: 'orders-desc', label: 'Most orders' },
  { value: 'spent-desc', label: 'Highest spend' },
]

export const Route = createFileRoute('/_authenticated/customers/')({
  component: CustomersListPage,
})

function CustomersListPage() {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<CustomerSort>('newest')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<PageSize>(DEFAULT_PAGE_SIZE)

  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(handle)
  }, [searchInput])

  const { data, isLoading } = useQuery({
    queryKey: ['customers', { search, sort, page, limit }],
    queryFn: () => listCustomers({ search, sort, page, limit }),
  })

  return (
    <div className="flex h-full min-w-0 flex-col gap-4">
      <ListPageHeader title="Customers" description="Everyone who's checked out or signed up on the storefront." />

      <div className="flex shrink-0 flex-wrap gap-2">
        <Input
          placeholder="Search by name, email, or phone…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="max-w-sm"
        />
        <Select value={sort} onValueChange={(v) => setSort(v as CustomerSort)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ListShell
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(n) => {
            setLimit(n)
            setPage(1)
          }}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Member Since</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Spent</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 ? (
                <EmptyTableRow colSpan={8}>No customers found</EmptyTableRow>
              ) : (
                data.items.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <Link
                        to="/customers/$customerId"
                        params={{ customerId: String(customer.id) }}
                        className="flex items-center gap-2.5 hover:underline"
                      >
                        <Avatar name={customer.name} email={customer.email} size="sm" />
                        {customer.name ?? <span className="text-muted-foreground">—</span>}
                      </Link>
                    </TableCell>
                    <TableCell>{customer.email}</TableCell>
                    <TableCell>{customer.phone ?? <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell>
                      <CustomerStatusBadge status={customer.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(customer.memberSince)}</TableCell>
                    <TableCell className="text-right">{customer.orderCount}</TableCell>
                    <TableCell className="text-right">{formatRupees(customer.totalSpent)}</TableCell>
                    <TableCell className="text-right">
                      <DetailLink to="/customers/$customerId" params={{ customerId: String(customer.id) }} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ListShell>
      )}
    </div>
  )
}
