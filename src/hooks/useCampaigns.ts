import { useState, useCallback } from 'react'
import api from '@/lib/api'

export interface Campaign {
  _id: string
  name: string
  subject: string
  content: string
  status: 'draft' | 'scheduled' | 'queued' | 'sending' | 'sent' | 'paused' | 'failed' | 'cancelled'
  /** Omitted in list API; use recipientCount instead */
  recipients?: Array<{ email: string; name?: string }>
  /** Set by API when recipients array is not returned */
  recipientCount?: number
  scheduledAt?: string
  sentAt?: string
  stats: {
    sent: number
    delivered: number
    opened: number
    clicked: number
    bounced: number
    complained: number
    unsubscribed: number
    failed: number
    delayed: number
    suppressed: number
  }
  createdAt: string
  updatedAt: string
}

export interface CreateCampaignData {
  name: string
  subject: string
  content: string
  recipients: string[]
  scheduledAt?: string
}

export function useCampaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCampaigns = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await api.get('/campaigns')
      setCampaigns(response.data.campaigns)
    } catch (err) {
      setError('Failed to fetch campaigns')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const createCampaign = async (data: CreateCampaignData) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await api.post('/campaigns', data)
      setCampaigns((prev) => [...prev, response.data.campaign])
      return response.data.campaign
    } catch (err) {
      setError('Failed to create campaign')
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const updateCampaign = async (id: string, data: Partial<CreateCampaignData>) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await api.put(`/campaigns/${id}`, data)
      setCampaigns((prev) =>
        prev.map((c) => (c._id === id ? response.data.campaign : c))
      )
      return response.data.campaign
    } catch (err) {
      setError('Failed to update campaign')
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const deleteCampaign = async (id: string) => {
    setIsLoading(true)
    setError(null)
    try {
      await api.delete(`/campaigns/${id}`)
      setCampaigns((prev) => prev.filter((c) => c._id !== id))
    } catch (err) {
      setError('Failed to delete campaign')
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  const sendCampaign = async (id: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await api.post(`/campaigns/${id}/send`)
      setCampaigns((prev) =>
        prev.map((c) => (c._id === id ? response.data.campaign : c))
      )
      return response.data.campaign
    } catch (err) {
      setError('Failed to send campaign')
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  return {
    campaigns,
    isLoading,
    error,
    fetchCampaigns,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    sendCampaign,
  }
}
