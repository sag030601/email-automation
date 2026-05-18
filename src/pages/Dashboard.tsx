import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MetricsChart } from '@/components/MetricsChart'
import { DashboardSkeleton } from '@/components/ui/skeleton'
import api from '@/lib/api'
import { Mail, Users, MousePointer, TrendingUp, Plus, ArrowRight, Zap } from 'lucide-react'

interface DashboardStats {
  totalCampaigns: number
  totalSent: number
  totalOpened: number
  totalClicked: number
  openRate: number
  clickRate: number
}

interface RecentCampaign {
  _id: string
  name: string
  status: string
  recipientCount: number
  stats: {
    sent: number
    opened: number
  }
  createdAt: string
}

export function Dashboard() {
  const { user, tenant } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentCampaigns, setRecentCampaigns] = useState<RecentCampaign[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, campaignsRes] = await Promise.all([
          api.get('/analytics/dashboard'),
          api.get('/campaigns?limit=5'),
        ])
        setStats(statsRes.data)
        setRecentCampaigns(campaignsRes.data.campaigns || [])
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const statCards = [
    {
      title: 'Total Campaigns',
      value: stats?.totalCampaigns ?? 0,
      icon: Mail,
      description: 'All time campaigns',
      color: 'text-blue-500',
    },
    {
      title: 'Emails Sent',
      value: (stats?.totalSent ?? 0).toLocaleString(),
      icon: Users,
      description: 'Total emails delivered',
      color: 'text-green-500',
    },
    {
      title: 'Open Rate',
      value: `${(stats?.openRate ?? 0).toFixed(1)}%`,
      icon: TrendingUp,
      description: 'Average open rate',
      color: 'text-purple-500',
    },
    {
      title: 'Click Rate',
      value: `${(stats?.clickRate ?? 0).toFixed(1)}%`,
      icon: MousePointer,
      description: 'Average click rate',
      color: 'text-orange-500',
    },
  ]

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      draft: 'secondary',
      scheduled: 'outline',
      sending: 'default',
      sent: 'default',
      paused: 'destructive',
    }
    return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>
  }

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-muted-foreground">
            Here's what's happening with your campaigns
          </p>
        </div>
        <Link to="/campaigns">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Campaign
          </Button>
        </Link>
      </div>

      {/* Usage alert */}
      {tenant && tenant.emailsUsed / tenant.emailsLimit > 0.8 && (
        <Card className="border-orange-500/50 bg-orange-500/5">
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-orange-500" />
              <div>
                <p className="font-medium">You're running low on email credits</p>
                <p className="text-sm text-muted-foreground">
                  {tenant.emailsUsed.toLocaleString()} of {tenant.emailsLimit.toLocaleString()} emails used
                </p>
              </div>
            </div>
            <Link to="/billing">
              <Button variant="outline" size="sm">
                Upgrade Plan
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Card key={stat.title} className="relative overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
            <CardDescription>
              Email metrics over the last 30 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MetricsChart />
          </CardContent>
        </Card>

        {/* Recent campaigns */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Campaigns</CardTitle>
              <CardDescription>Your latest email campaigns</CardDescription>
            </div>
            <Link to="/campaigns">
              <Button variant="ghost" size="sm">
                View all
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentCampaigns.length === 0 ? (
              <div className="text-center py-8">
                <Mail className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No campaigns yet</p>
                <Link to="/campaigns">
                  <Button variant="link" size="sm">
                    Create your first campaign
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {recentCampaigns.map((campaign) => (
                  <div
                    key={campaign._id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{campaign.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {getStatusBadge(campaign.status)}
                        <span className="text-xs text-muted-foreground">
                          {campaign.recipientCount || 0} recipients
                        </span>
                      </div>
                    </div>
                    {campaign.status === 'sent' && (
                      <div className="text-right text-sm">
                        <div className="font-medium">
                          {campaign.stats?.opened || 0} opens
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {campaign.stats?.sent ? 
                            ((campaign.stats.opened / campaign.stats.sent) * 100).toFixed(1) : 0
                          }% rate
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
