import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface Contact {
  _id: string
  name: string
  email: string
  notes?: string
}

interface GeneratedEmail {
  contactId: string
  email: string
  name: string
  subject: string
  body: string
  html: string
  error?: string
}

interface NewCampaignProps {
  onClose?: () => void
}

export function NewCampaign({ onClose }: NewCampaignProps) {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [tone, setTone] = useState('professional, friendly')
  const [campaignId, setCampaignId] = useState<string | null>(null)
  const [generated, setGenerated] = useState<GeneratedEmail[]>([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  useEffect(() => {
    api.get('/contacts').then(({ data }) => setContacts(data.contacts))
  }, [])

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (selected.size === contacts.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(contacts.map((c) => c._id)))
    }
  }

  const handleGenerate = async () => {
    setError(null)
    setStatus(null)
    if (!goal.trim() || !tone.trim()) {
      setError('Goal and tone are required')
      return
    }
    if (selected.size === 0) {
      setError('Select at least one contact')
      return
    }

    setLoading(true)
    try {
      const { data } = await api.post('/campaigns/ai/generate', {
        name: name.trim() || undefined,
        goal: goal.trim(),
        tone: tone.trim(),
        contactIds: Array.from(selected),
      })
      setCampaignId(data.campaign._id)
      setGenerated(data.generated)
      setStatus(`Generated ${data.generated.filter((g: GeneratedEmail) => !g.error).length} emails`)
    } catch (err: unknown) {
      const res = (err as { response?: { data?: { error?: string; generated?: GeneratedEmail[] } } })
        ?.response?.data
      setError(res?.error || 'Generation failed')
      if (res?.generated) setGenerated(res.generated)
    } finally {
      setLoading(false)
    }
  }

  const handleBulkSend = async () => {
    if (!campaignId) return
    setError(null)
    setSending(true)
    try {
      const { data } = await api.post(`/campaigns/${campaignId}/bulk-send`)
      setStatus(data.message)
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
          'Bulk send failed'
      )
    } finally {
      setSending(false)
    }
  }

  const okCount = generated.filter((g) => !g.error).length

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">New Campaign</h1>
        {onClose ? (
          <Button variant="outline" size="sm" onClick={onClose}>
            Back
          </Button>
        ) : (
          <Link to="/campaigns" className="text-sm text-muted-foreground hover:underline">
            ← Campaigns
          </Link>
        )}
      </div>

      <section className="space-y-3 border p-4 rounded-md">
        <h2 className="text-sm font-medium">Campaign details</h2>
        <div>
          <Label htmlFor="camp-name">Name (optional)</Label>
          <Input
            id="camp-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Q1 outreach"
          />
        </div>
        <div>
          <Label htmlFor="goal">Goal</Label>
          <Textarea
            id="goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={2}
            placeholder="Book a 15-min demo call"
            required
          />
        </div>
        <div>
          <Label htmlFor="tone">Tone</Label>
          <Input
            id="tone"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            placeholder="professional, concise"
            required
          />
        </div>
      </section>

      <section className="space-y-2 border p-4 rounded-md">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium">Contacts</h2>
          <div className="flex gap-2 text-sm">
            <button type="button" className="underline" onClick={toggleAll}>
              {selected.size === contacts.length ? 'Clear' : 'Select all'}
            </button>
            <Link to="/contacts" className="text-muted-foreground hover:underline">
              Manage
            </Link>
          </div>
        </div>
        {contacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No contacts. <Link to="/contacts" className="underline">Add contacts</Link> first.
          </p>
        ) : (
          <ul className="max-h-48 overflow-y-auto divide-y text-sm">
            {contacts.map((c) => (
              <li key={c._id} className="flex gap-2 py-2">
                <input
                  type="checkbox"
                  checked={selected.has(c._id)}
                  onChange={() => toggle(c._id)}
                  className="mt-1"
                />
                <div>
                  <span className="font-medium">{c.name}</span>
                  <span className="text-muted-foreground"> — {c.email}</span>
                  {c.notes && (
                    <div className="text-muted-foreground text-xs mt-0.5">{c.notes}</div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">{selected.size} selected</p>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleGenerate} disabled={loading || selected.size === 0}>
          {loading ? 'Generating via Ollama…' : 'Generate emails'}
        </Button>
        {campaignId && okCount > 0 && (
          <Button variant="default" onClick={handleBulkSend} disabled={sending}>
            {sending ? 'Sending…' : `Bulk send (${okCount})`}
          </Button>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {status && <p className="text-sm text-muted-foreground">{status}</p>}

      {generated.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Generated emails</h2>
          {generated.map((g) => (
            <div
              key={g.contactId}
              className={`border rounded-md p-3 text-sm ${g.error ? 'border-destructive/50' : ''}`}
            >
              <div className="font-medium">
                {g.name} &lt;{g.email}&gt;
              </div>
              {g.error ? (
                <p className="text-destructive mt-1">{g.error}</p>
              ) : (
                <>
                  <div className="mt-2 font-medium">Subject: {g.subject}</div>
                  <pre className="mt-2 whitespace-pre-wrap text-muted-foreground font-sans text-xs">
                    {g.body}
                  </pre>
                </>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
