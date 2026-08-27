import { useState } from 'react'

import type { FAQInput } from '@/api/cms'
import { FormSection, ToggleRow } from '@/components/form-section'
import { Button } from '@/components/ui/button'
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
      className="max-w-2xl space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ question, answer, isActive })
      }}
    >
      <FormSection title="Details">
        <div className="space-y-1.5">
          <Label htmlFor="question">
            Question <span className="text-destructive">*</span>
          </Label>
          <Input id="question" required value={question} onChange={(e) => setQuestion(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="answer">
            Answer <span className="text-destructive">*</span>
          </Label>
          <Textarea id="answer" required rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} />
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
          description="Shown in the storefront FAQ list"
          checked={isActive}
          onCheckedChange={setIsActive}
        />
      </FormSection>
    </form>
  )
}
