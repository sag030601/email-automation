import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { useCampaigns, type Campaign } from '@/hooks/useCampaigns'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TableSkeleton } from '@/components/ui/skeleton'
import { CampaignBuilder } from '@/components/CampaignBuilder'
import { CampaignForm } from '@/components/CampaignForm'
import {
  Plus,
  Send,
  Edit,
  Trash2,
  Search,
  Copy,
  MoreHorizontal,
  Mail,
  Pause,
  Eye,
} from 'lucide-react'
import api from '@/lib/api'

interface MenuPosition {
  top: number
  left: number
}

function ActionMenu({
  campaign,
  position,
  onClose,
  onEdit,
  onSend,
  onPause,
  onDuplicate,
  onDelete,
}: {
  campaign: Campaign
  position: MenuPosition
  onClose: () => void
  onEdit: () => void
  onSend: () => void
  onPause: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  return createPortal(
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="fixed z-50 w-48 rounded-md border bg-popover p-1 shadow-lg"
        style={{
          top: position.top,
          left: position.left,
        }}
      >
        <button
          className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent cursor-pointer"
          onClick={onClose}
        >
          <Eye className="h-4 w-4" />
          View Details
        </button>
        {campaign.status === 'draft' && (
          <>
            <button
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent cursor-pointer"
              onClick={onEdit}
            >
              <Edit className="h-4 w-4" />
              Edit
            </button>
            <button
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent cursor-pointer"
              onClick={onSend}
            >
              <Send className="h-4 w-4" />
              Send Now
            </button>
          </>
        )}
        {campaign.status === 'sending' && (
          <button
            className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent cursor-pointer"
            onClick={onPause}
          >
            <Pause className="h-4 w-4" />
            Pause
          </button>
        )}
        <button
          className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent cursor-pointer"
          onClick={onDuplicate}
        >
          <Copy className="h-4 w-4" />
          Duplicate
        </button>
        <button
          className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-destructive hover:bg-accent cursor-pointer"
          onClick={onDelete}
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </button>
      </div>
    </>,
    document.body
  )
}

export function Campaigns() {
  const { campaigns, isLoading, fetchCampaigns, sendCampaign, deleteCampaign } = useCampaigns()
  const [showBuilder, setShowBuilder] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [actionMenuOpen, setActionMenuOpen] = useState<string | null>(null)
  const [menuPosition, setMenuPosition] = useState<MenuPosition>({ top: 0, left: 0 })
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map())

  useEffect(() => {
    fetchCampaigns()
  }, [fetchCampaigns])

  // Opens/clicks come from Resend webhooks; refetch so the table updates without a manual refresh
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') {
        fetchCampaigns()
      }
    }
    const id = window.setInterval(tick, 15000)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', tick)
    }
  }, [fetchCampaigns])

  const getStatusBadge = (status: Campaign['status']) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      draft: 'secondary',
      scheduled: 'outline',
      queued: 'outline',
      sending: 'default',
      sent: 'default',
      paused: 'destructive',
      cancelled: 'destructive',
      failed: 'destructive',
    }
    const colors: Record<string, string> = {
      draft: '',
      scheduled: 'border-blue-500 text-blue-500',
      queued: 'border-yellow-500 text-yellow-500',
      sending: 'bg-green-500',
      sent: 'bg-green-500',
      paused: '',
      cancelled: '',
      failed: '',
    }
    return (
      <Badge variant={variants[status] || 'secondary'} className={colors[status]}>
        {status}
      </Badge>
    )
  }

  const handleOpenMenu = (campaignId: string) => {
    const button = buttonRefs.current.get(campaignId)
    if (button) {
      const rect = button.getBoundingClientRect()
      setMenuPosition({
        top: rect.bottom + 4,
        left: rect.right - 192, // 192px = w-48 = 12rem
      })
    }
    setActionMenuOpen(campaignId)
  }

  const handleSend = async (id: string) => {
    if (window.confirm('Are you sure you want to send this campaign?')) {
      await sendCampaign(id)
      setActionMenuOpen(null)
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this campaign?')) {
      await deleteCampaign(id)
      setActionMenuOpen(null)
    }
  }

  const handleDuplicate = async (id: string) => {
    try {
      await api.post(`/campaigns/${id}/duplicate`)
      fetchCampaigns()
      setActionMenuOpen(null)
    } catch (error) {
      console.error('Failed to duplicate:', error)
    }
  }

  const handleEdit = (campaign: Campaign) => {
    setEditingCampaign(campaign)
    setShowForm(true)
    setActionMenuOpen(null)
  }

  const handlePause = async (id: string) => {
    try {
      await api.post(`/campaigns/${id}/pause`)
      fetchCampaigns()
      setActionMenuOpen(null)
    } catch (error) {
      console.error('Failed to pause:', error)
    }
  }

  const handleFormClose = () => {
    setShowForm(false)
    setShowBuilder(false)
    setEditingCampaign(null)
    fetchCampaigns()
  }

  const filteredCampaigns = campaigns.filter((campaign) => {
    const matchesSearch =
      campaign.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      campaign.subject.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const statusCounts = campaigns.reduce(
    (acc, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1
      acc.all = (acc.all || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  const activeCampaign = actionMenuOpen ? campaigns.find((c) => c._id === actionMenuOpen) : null

  if (showBuilder) {
    return <CampaignBuilder onClose={handleFormClose} />
  }

  if (showForm) {
    return <CampaignForm campaign={editingCampaign} onClose={handleFormClose} />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-muted-foreground">
            Create and manage your email campaigns
          </p>
        </div>
        <Button asChild>
          <Link to="/campaigns/new">
            <Plus className="mr-2 h-4 w-4" />
            New Campaign
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search campaigns..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
          {['all', 'draft', 'scheduled', 'sending', 'sent', 'failed', 'paused'].map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(status)}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
              {statusCounts[status] ? ` (${statusCounts[status]})` : ''}
            </Button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <TableSkeleton rows={5} columns={7} />
      ) : filteredCampaigns.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Mail className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">
              {campaigns.length === 0 ? 'No campaigns yet' : 'No campaigns found'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {campaigns.length === 0
                ? 'Create your first campaign to start reaching your audience'
                : 'Try adjusting your search or filters'}
            </p>
            {campaigns.length === 0 && (
              <Button asChild>
                <Link to="/campaigns/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Campaign
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Recipients</TableHead>
                <TableHead className="hidden lg:table-cell">Sent</TableHead>
                <TableHead className="hidden lg:table-cell">Opens</TableHead>
                <TableHead className="hidden lg:table-cell">Clicks</TableHead>
                <TableHead className="w-[70px] text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCampaigns.map((campaign) => (
                <TableRow key={campaign._id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{campaign.name}</div>
                      <div className="text-sm text-muted-foreground truncate max-w-[200px]">
                        {campaign.subject}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(campaign.status)}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    {campaign.recipientCount ?? campaign.recipients?.length ?? 0}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {campaign.stats?.sent || 0}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <div>
                      {campaign.stats?.opened || 0}
                      {campaign.stats?.sent > 0 && (
                        <span className="text-xs text-muted-foreground ml-1">
                          ({((campaign.stats.opened / campaign.stats.sent) * 100).toFixed(1)}%)
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <div>
                      {campaign.stats?.clicked || 0}
                      {campaign.stats?.sent > 0 && (
                        <span className="text-xs text-muted-foreground ml-1">
                          ({((campaign.stats.clicked / campaign.stats.sent) * 100).toFixed(1)}%)
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      ref={(el) => {
                        if (el) buttonRefs.current.set(campaign._id, el)
                      }}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleOpenMenu(campaign._id)}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Action Menu Portal */}
      {activeCampaign && (
        <ActionMenu
          campaign={activeCampaign}
          position={menuPosition}
          onClose={() => setActionMenuOpen(null)}
          onEdit={() => handleEdit(activeCampaign)}
          onSend={() => handleSend(activeCampaign._id)}
          onPause={() => handlePause(activeCampaign._id)}
          onDuplicate={() => handleDuplicate(activeCampaign._id)}
          onDelete={() => handleDelete(activeCampaign._id)}
        />
      )}
    </div>
  )
}
