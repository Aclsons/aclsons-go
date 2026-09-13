import { Download } from 'lucide-react'
import { useState } from 'react'

import { API_BASE_URL } from '@/api/client'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { triggerDownload } from '@/lib/download'

const PRESETS = [
  { value: '10', label: 'Last 10 days' },
  { value: '30', label: 'Last 1 month' },
  { value: '90', label: 'Last 3 months' },
  { value: 'custom', label: 'Custom number of days' },
] as const

/** Export button + date-range dialog for the orders list — backend takes a plain day count. */
export function ExportOrdersDialog() {
  const [open, setOpen] = useState(false)
  const [preset, setPreset] = useState<string>('30')
  const [customDays, setCustomDays] = useState('30')

  const days = preset === 'custom' ? Math.max(1, Number(customDays) || 30) : Number(preset)

  function handleExport() {
    triggerDownload(`${API_BASE_URL}/orders/export?days=${days}`)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" className="sm:h-9 sm:w-auto sm:px-4" aria-label="Export">
          <Download className="h-4 w-4 sm:mr-1.5" />
          <span className="hidden sm:inline">Export</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Export orders</DialogTitle>
          <DialogDescription>Choose how far back to include, as an .xlsx spreadsheet.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Range</Label>
            <Select value={preset} onValueChange={setPreset}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRESETS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {preset === 'custom' && (
            <div className="space-y-1.5">
              <Label htmlFor="customDays">Number of days</Label>
              <Input
                id="customDays"
                type="number"
                min={1}
                value={customDays}
                onChange={(e) => setCustomDays(e.target.value)}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleExport}>
            <Download className="mr-1.5 h-4 w-4" />
            Download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
