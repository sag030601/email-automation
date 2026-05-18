import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import api from '@/lib/api'
import { Check } from 'lucide-react'

interface Plan {
  id: string
  name: string
  price: number
  features: string[]
  emailsPerMonth: number
}

interface Subscription {
  planId: string
  status: string
  currentPeriodEnd: string
  emailsUsed: number
  emailsLimit: number
}

const plans: Plan[] = [
  {
    id: 'basic',
    name: 'Basic',
    price: 29,
    emailsPerMonth: 10000,
    features: [
      'Up to 10,000 emails/month',
      'Basic analytics',
      'Email templates',
      'API access',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 79,
    emailsPerMonth: 50000,
    features: [
      'Up to 50,000 emails/month',
      'Advanced analytics',
      'Custom templates',
      'Priority support',
      'A/B testing',
      'Webhooks',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 199,
    emailsPerMonth: 200000,
    features: [
      'Up to 200,000 emails/month',
      'Everything in Pro',
      'Dedicated IP',
      'Custom integrations',
      'SLA guarantee',
      'Account manager',
    ],
  },
]

export function Billing() {
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const response = await api.get('/billing/subscription')
        setSubscription(response.data.subscription)
      } catch (error) {
        console.error('Failed to fetch subscription:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchSubscription()
  }, [])

  const handleSubscribe = async (planId: string) => {
    try {
      const response = await api.post('/billing/create-checkout-session', { planId })
      window.location.href = response.data.url
    } catch (error) {
      console.error('Failed to create checkout session:', error)
    }
  }

  const handleManageBilling = async () => {
    try {
      const response = await api.post('/billing/create-portal-session')
      window.location.href = response.data.url
    } catch (error) {
      console.error('Failed to create portal session:', error)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Billing</h1>
        <p className="text-muted-foreground">
          Manage your subscription and billing
        </p>
      </div>

      {subscription && (
        <Card>
          <CardHeader>
            <CardTitle>Current Subscription</CardTitle>
            <CardDescription>
              Your current plan and usage
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">Plan</span>
              <Badge>{subscription.planId}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">Status</span>
              <Badge variant={subscription.status === 'active' ? 'default' : 'secondary'}>
                {subscription.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">Emails Used</span>
              <span>{subscription.emailsUsed.toLocaleString()} / {subscription.emailsLimit.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-medium">Renewal Date</span>
              <span>{new Date(subscription.currentPeriodEnd).toLocaleDateString()}</span>
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleManageBilling}>Manage Billing</Button>
          </CardFooter>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.id} className={subscription?.planId === plan.id ? 'border-primary' : ''}>
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
              <CardDescription>
                <span className="text-3xl font-bold">${plan.price}</span>
                <span className="text-muted-foreground">/month</span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                variant={subscription?.planId === plan.id ? 'outline' : 'default'}
                onClick={() => handleSubscribe(plan.id)}
                disabled={subscription?.planId === plan.id}
              >
                {subscription?.planId === plan.id ? 'Current Plan' : 'Subscribe'}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  )
}
