import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'
import {
  ArrowLeft,
  ArrowRight,
  Upload,
  X,
  Check,
  Mail,
  Users,
  Calendar,
  Send,
  FileText,
} from 'lucide-react'

const steps = [
  { id: 'details', title: 'Campaign Details', icon: FileText },
  { id: 'recipients', title: 'Recipients', icon: Users },
  { id: 'content', title: 'Email Content', icon: Mail },
  { id: 'schedule', title: 'Schedule & Send', icon: Calendar },
]

const detailsSchema = z.object({
  name: z.string().min(1, 'Campaign name is required'),
  subject: z.string().min(1, 'Subject line is required'),
  previewText: z.string().optional(),
  fromName: z.string().optional(),
  replyTo: z.string().email('Invalid email').optional().or(z.literal('')),
})

const contentSchema = z.object({
  content: z.string().min(1, 'Email content is required'),
})

type DetailsFormData = z.infer<typeof detailsSchema>
type ContentFormData = z.infer<typeof contentSchema>

interface Recipient {
  email: string
  name?: string
}

interface CampaignBuilderProps {
  onClose: () => void
}

export function CampaignBuilder({ onClose }: CampaignBuilderProps) {
  const navigate = useNavigate()
  const [currentStep, setCurrentStep] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [campaignDetails, setCampaignDetails] = useState<DetailsFormData | null>(null)
  const [recipients, setRecipients] = useState<Recipient[]>([])
  const [emailContent, setEmailContent] = useState('')
  const [scheduledAt, setScheduledAt] = useState<string>('')

  const detailsForm = useForm<DetailsFormData>({
    resolver: zodResolver(detailsSchema),
    defaultValues: campaignDetails || {},
  })

  const contentForm = useForm<ContentFormData>({
    resolver: zodResolver(contentSchema),
    defaultValues: { content: emailContent },
  })

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      const lines = text.split('\n').filter((line) => line.trim())
      const hasHeader = lines[0]?.toLowerCase().includes('email')
      const dataLines = hasHeader ? lines.slice(1) : lines

      const parsed: Recipient[] = dataLines.map((line) => {
        const parts = line.split(',').map((p) => p.trim().replace(/"/g, ''))
        return {
          email: parts[0] || '',
          name: parts[1] || undefined,
        }
      }).filter((r) => r.email && r.email.includes('@'))

      setRecipients((prev) => {
        const existing = new Set(prev.map((r) => r.email))
        const newRecipients = parsed.filter((r) => !existing.has(r.email))
        return [...prev, ...newRecipients]
      })
    }
    reader.readAsText(file)
    e.target.value = ''
  }, [])

  const addManualRecipient = (email: string) => {
    if (!email.includes('@')) return
    if (recipients.some((r) => r.email === email)) return
    setRecipients((prev) => [...prev, { email }])
  }

  const removeRecipient = (email: string) => {
    setRecipients((prev) => prev.filter((r) => r.email !== email))
  }

  const handleNext = async () => {
    if (currentStep === 0) {
      const valid = await detailsForm.trigger()
      if (valid) {
        setCampaignDetails(detailsForm.getValues())
        setCurrentStep(1)
      }
    } else if (currentStep === 1) {
      if (recipients.length === 0) {
        setError('Please add at least one recipient')
        return
      }
      setError(null)
      setCurrentStep(2)
    } else if (currentStep === 2) {
      const valid = await contentForm.trigger()
      if (valid) {
        setEmailContent(contentForm.getValues().content)
        setCurrentStep(3)
      }
    }
  }

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(0, prev - 1))
  }

  const handleSaveDraft = async () => {
    if (!campaignDetails) return

    setIsLoading(true)
    setError(null)

    try {
      await api.post('/campaigns', {
        ...campaignDetails,
        content: emailContent || contentForm.getValues().content,
        recipients: recipients.map((r) => ({ email: r.email, name: r.name })),
        status: 'draft',
      })
      navigate('/campaigns')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } }
      setError(error.response?.data?.error || 'Failed to save campaign')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSchedule = async () => {
    if (!campaignDetails || recipients.length === 0) return

    setIsLoading(true)
    setError(null)

    try {
      await api.post('/campaigns', {
        ...campaignDetails,
        content: emailContent,
        recipients: recipients.map((r) => ({ email: r.email, name: r.name })),
        scheduledAt: scheduledAt || undefined,
      })
      navigate('/campaigns')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } }
      setError(error.response?.data?.error || 'Failed to create campaign')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendNow = async () => {
    if (!campaignDetails || recipients.length === 0) return

    setIsLoading(true)
    setError(null)

    try {
      const response = await api.post('/campaigns', {
        ...campaignDetails,
        content: emailContent,
        recipients: recipients.map((r) => ({ email: r.email, name: r.name })),
      })
      
      await api.post(`/campaigns/${response.data.campaign._id}/send`)
      navigate('/campaigns')
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } }
      setError(error.response?.data?.error || 'Failed to send campaign')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onClose}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create Campaign</h1>
          <p className="text-muted-foreground">
            Step {currentStep + 1} of {steps.length}: {steps[currentStep].title}
          </p>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div
              className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors ${
                index < currentStep
                  ? 'bg-primary border-primary text-primary-foreground'
                  : index === currentStep
                  ? 'border-primary text-primary'
                  : 'border-muted text-muted-foreground'
              }`}
            >
              {index < currentStep ? (
                <Check className="h-5 w-5" />
              ) : (
                <step.icon className="h-5 w-5" />
              )}
            </div>
            {index < steps.length - 1 && (
              <div
                className={`w-full h-0.5 mx-2 hidden sm:block ${
                  index < currentStep ? 'bg-primary' : 'bg-muted'
                }`}
                style={{ width: '60px' }}
              />
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 text-destructive rounded-md border border-destructive/20">
          {error}
        </div>
      )}

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle>{steps[currentStep].title}</CardTitle>
          <CardDescription>
            {currentStep === 0 && 'Set up the basic information for your campaign'}
            {currentStep === 1 && 'Add recipients via CSV upload or manually'}
            {currentStep === 2 && 'Write your email content'}
            {currentStep === 3 && 'Review and send your campaign'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Step 1: Details */}
          {currentStep === 0 && (
            <form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Campaign Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Welcome Series - Day 1"
                  {...detailsForm.register('name')}
                />
                {detailsForm.formState.errors.name && (
                  <p className="text-sm text-destructive">
                    {detailsForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject Line *</Label>
                <Input
                  id="subject"
                  placeholder="e.g., Welcome to our platform!"
                  {...detailsForm.register('subject')}
                />
                {detailsForm.formState.errors.subject && (
                  <p className="text-sm text-destructive">
                    {detailsForm.formState.errors.subject.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="previewText">Preview Text</Label>
                <Input
                  id="previewText"
                  placeholder="Brief preview shown in inbox..."
                  {...detailsForm.register('previewText')}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fromName">From Name</Label>
                  <Input
                    id="fromName"
                    placeholder="Your Company"
                    {...detailsForm.register('fromName')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="replyTo">Reply-To Email</Label>
                  <Input
                    id="replyTo"
                    type="email"
                    placeholder="reply@example.com"
                    {...detailsForm.register('replyTo')}
                  />
                </div>
              </div>
            </form>
          )}

          {/* Step 2: Recipients */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <Upload className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
                <p className="text-sm text-muted-foreground mb-2">
                  Upload a CSV file with email addresses
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  Format: email,name (name is optional)
                </p>
                <label htmlFor="csv-upload">
                  <Button variant="outline" asChild>
                    <span>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload CSV
                    </span>
                  </Button>
                  <input
                    id="csv-upload"
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Add email manually"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addManualRecipient((e.target as HTMLInputElement).value)
                      ;(e.target as HTMLInputElement).value = ''
                    }
                  }}
                />
                <Button
                  variant="outline"
                  onClick={(e) => {
                    const input = (e.target as HTMLElement).previousElementSibling as HTMLInputElement
                    addManualRecipient(input.value)
                    input.value = ''
                  }}
                >
                  Add
                </Button>
              </div>

              {recipients.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">
                      Recipients ({recipients.length})
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRecipients([])}
                    >
                      Clear All
                    </Button>
                  </div>
                  <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-1">
                    {recipients.slice(0, 50).map((recipient) => (
                      <div
                        key={recipient.email}
                        className="flex items-center justify-between p-2 hover:bg-muted rounded"
                      >
                        <div>
                          <span className="text-sm">{recipient.email}</span>
                          {recipient.name && (
                            <span className="text-xs text-muted-foreground ml-2">
                              ({recipient.name})
                            </span>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => removeRecipient(recipient.email)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    {recipients.length > 50 && (
                      <p className="text-sm text-muted-foreground text-center py-2">
                        And {recipients.length - 50} more...
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Content */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="content">Email Content (HTML)</Label>
                <Textarea
                  id="content"
                  className="min-h-[300px] font-mono text-sm"
                  placeholder="<h1>Hello {{name}}</h1><p>Your email content here...</p>"
                  {...contentForm.register('content')}
                />
                {contentForm.formState.errors.content && (
                  <p className="text-sm text-destructive">
                    {contentForm.formState.errors.content.message}
                  </p>
                )}
              </div>
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">
                  <strong>Tip:</strong> Use {"{{name}}"} to personalize with recipient names
                </p>
              </div>
            </div>
          )}

          {/* Step 4: Schedule & Send */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <Mail className="h-8 w-8 text-primary mx-auto mb-2" />
                      <div className="text-2xl font-bold">{recipients.length}</div>
                      <div className="text-sm text-muted-foreground">Recipients</div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <FileText className="h-8 w-8 text-primary mx-auto mb-2" />
                      <div className="text-2xl font-bold truncate">
                        {campaignDetails?.name}
                      </div>
                      <div className="text-sm text-muted-foreground">Campaign</div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <Badge variant="secondary" className="mb-2">
                        {campaignDetails?.subject}
                      </Badge>
                      <div className="text-sm text-muted-foreground">Subject Line</div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-2">
                <Label htmlFor="schedule">Schedule for later (optional)</Label>
                <Input
                  id="schedule"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={handleSaveDraft}
                  disabled={isLoading}
                >
                  Save as Draft
                </Button>
                {scheduledAt ? (
                  <Button
                    className="flex-1"
                    onClick={handleSchedule}
                    disabled={isLoading}
                  >
                    <Calendar className="mr-2 h-4 w-4" />
                    Schedule Campaign
                  </Button>
                ) : (
                  <Button
                    className="flex-1"
                    onClick={handleSendNow}
                    disabled={isLoading}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Send Now
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      {currentStep < 3 && (
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button onClick={handleNext}>
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
