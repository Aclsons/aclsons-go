import { useState } from 'react'

import type { FAQInput } from '@/api/cms'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { FAQ } from '@/types/api'

export function FAQForm({
  initial,
  onSubmit,
  submitLabel,
  submitting,
}: {
  initial?: FAQ
  onSubmit: (input: FAQInput) => void
  submitLabel: string
  submitting: boolean
}) {
  const [question, setQuestion] = useState(initial?.question ?? '')
  const [answer, setAnswer] = useState(initial?.answer ?? '')
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)

  return (
    <form
      className="max-w-xl space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ question, answer, isActive })
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="question">Question *</Label>
        <Input id="question" required value={question} onChange={(e) => setQuestion(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="answer">Answer *</Label>
        <Textarea id="answer" required rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={isActive} onCheckedChange={(v) => setIsActive(v === true)} />
        Active
      </label>
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
