import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCampaigns, type Campaign } from '@/hooks/useCampaigns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft } from 'lucide-react'

const campaignSchema = z.object({
  name: z.string().min(1, 'Campaign name is required'),
  subject: z.string().min(1, 'Subject line is required'),
  content: z.string().min(1, 'Email content is required'),
  recipients: z.string().min(1, 'At least one recipient is required'),
  scheduledAt: z.string().optional(),
})

type CampaignFormData = z.infer<typeof campaignSchema>

interface CampaignFormProps {
  campaign?: Campaign | null
  onClose: () => void
}

export function CampaignForm({ campaign, onClose }: CampaignFormProps) {
  const { createCampaign, updateCampaign } = useCampaigns()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: campaign
      ? {
          name: campaign.name,
          subject: campaign.subject,
          content: campaign.content,
          recipients: campaign.recipients?.join('\n') ?? '',
          scheduledAt: campaign.scheduledAt
            ? new Date(campaign.scheduledAt).toISOString().slice(0, 16)
            : '',
        }
      : undefined,
  })

  const onSubmit = async (data: CampaignFormData) => {
    setIsLoading(true)
    setError(null)
    try {
      const recipients = data.recipients
        .split(/[\n,]/)
        .map((email) => email.trim())
        .filter((email) => email.length > 0)

      const campaignData = {
        name: data.name,
        subject: data.subject,
        content: data.content,
        recipients,
        scheduledAt: data.scheduledAt || undefined,
      }

      if (campaign) {
        await updateCampaign(campaign._id, campaignData)
      } else {
        await createCampaign(campaignData)
      }
      onClose()
    } catch {
      setError('Failed to save campaign')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onClose}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {campaign ? 'Edit Campaign' : 'New Campaign'}
          </h1>
          <p className="text-muted-foreground">
            {campaign ? 'Update your campaign details' : 'Create a new email campaign'}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campaign Details</CardTitle>
          <CardDescription>
            Fill in the details for your email campaign
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Campaign Name</Label>
              <Input
                id="name"
                placeholder="My awesome campaign"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Subject Line</Label>
              <Input
                id="subject"
                placeholder="Your email subject"
                {...register('subject')}
              />
              {errors.subject && (
                <p className="text-sm text-destructive">{errors.subject.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="content">Email Content</Label>
              <Textarea
                id="content"
                placeholder="Write your email content here..."
                className="min-h-[200px]"
                {...register('content')}
              />
              {errors.content && (
                <p className="text-sm text-destructive">{errors.content.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="recipients">Recipients</Label>
              <Textarea
                id="recipients"
                placeholder="Enter email addresses (one per line or comma-separated)"
                className="min-h-[100px]"
                {...register('recipients')}
              />
              {errors.recipients && (
                <p className="text-sm text-destructive">{errors.recipients.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="scheduledAt">Schedule (Optional)</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                {...register('scheduledAt')}
              />
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Saving...' : campaign ? 'Update Campaign' : 'Create Campaign'}
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
