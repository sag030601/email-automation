import { useEffect, useState } from 'react'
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

export function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/contacts')
      setContacts(data.contacts)
    } catch {
      setError('Failed to load contacts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.post('/contacts', { name, email, notes: notes || undefined })
      setName('')
      setEmail('')
      setNotes('')
      load()
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Failed to add contact'
      setError(msg)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this contact?')) return
    await api.delete(`/contacts/${id}`)
    load()
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Contacts</h1>

      <form onSubmit={handleAdd} className="space-y-3 border p-4 rounded-md">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="sm">
          Add contact
        </Button>
      </form>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : contacts.length === 0 ? (
        <p className="text-sm text-muted-foreground">No contacts yet.</p>
      ) : (
        <ul className="divide-y border rounded-md">
          {contacts.map((c) => (
            <li key={c._id} className="flex items-start justify-between gap-4 p-3 text-sm">
              <div>
                <div className="font-medium">{c.name}</div>
                <div className="text-muted-foreground">{c.email}</div>
                {c.notes && <div className="mt-1 text-muted-foreground">{c.notes}</div>}
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(c._id)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
