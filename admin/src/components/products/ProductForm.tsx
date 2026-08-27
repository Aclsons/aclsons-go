import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { listCategories } from '@/api/categories'
import type { ProductInput } from '@/api/products'
import { FormSection, ToggleRow } from '@/components/form-section'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { paiseToRupeesString, rupeesToPaise } from '@/lib/format'
import type { Product } from '@/types/api'

export function ProductForm({
  initial,
  onSubmit,
  submitLabel,
  submitting,
}: {
  initial?: Product
  onSubmit: (input: ProductInput) => void
  submitLabel: string
  submitting: boolean
}) {
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: listCategories })

  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [packetSize, setPacketSize] = useState(initial?.packetSize ?? '')
  const [price, setPrice] = useState(initial ? paiseToRupeesString(initial.price) : '')
  const [categoryId, setCategoryId] = useState<string>(initial?.categoryId ? String(initial.categoryId) : '')
  const [active, setActive] = useState(initial?.active ?? true)
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false)

  return (
    <form
      className="max-w-2xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({
          title,
          description,
          packetSize,
          price: rupeesToPaise(Number.parseFloat(price || '0')),
          categoryId: categoryId ? Number(categoryId) : 0,
          active,
          isFeatured,
        })
      }}
    >
      <FormSection title="Basic info">
        <div className="space-y-1.5">
          <Label htmlFor="title">
            Title <span className="text-destructive">*</span>
          </Label>
          <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </FormSection>

      <FormSection title="Pricing & category">
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              {categories?.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="packetSize">Packet size</Label>
            <Input id="packetSize" placeholder="e.g. 1kg" value={packetSize} onChange={(e) => setPacketSize(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="price">
              Price (₹) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>
        </div>
      </FormSection>

      <FormSection
        title="Visibility"
        footer={
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : submitLabel}
          </Button>
        }
      >
        <ToggleRow
          label="Active"
          description="Visible to customers on the storefront"
          checked={active}
          onCheckedChange={setActive}
        />
        <div className="border-t" />
        <ToggleRow
          label="Featured"
          description="Highlighted in the featured section on the homepage"
          checked={isFeatured}
          onCheckedChange={setIsFeatured}
        />
      </FormSection>
    </form>
  )
}
