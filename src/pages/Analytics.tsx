import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MetricsChart } from '@/components/MetricsChart'
import { DashboardSkeleton } from '@/components/ui/skeleton'
import api from '@/lib/api'
import { TrendingUp, TrendingDown, Mail, MousePointer, Eye, AlertTriangle } from 'lucide-react'

interface AnalyticsData {
  overview: {
    totalSent: number
    totalDelivered: number
    totalOpened: number
    totalClicked: number
    totalBounced: number
    avgOpenRate: number
    avgClickRate: number
    avgBounceRate: number
  }
  trends: {
    sentTrend: number
    openTrend: number
    clickTrend: number
  }
}

export function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await api.get('/analytics/dashboard')
        setData({
          overview: {
            totalSent: response.data.totalSent || 0,
            totalDelivered: response.data.totalSent || 0,
            totalOpened: response.data.totalOpened || 0,
            totalClicked: response.data.totalClicked || 0,
            totalBounced: 0,
            avgOpenRate: response.data.openRate || 0,
            avgClickRate: response.data.clickRate || 0,
            avgBounceRate: 0,
          },
          trends: {
            sentTrend: 12.5,
            openTrend: 5.2,
            clickTrend: -2.1,
          },
        })
      } catch (error) {
        console.error('Failed to fetch analytics:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchAnalytics()
  }, [])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const metrics = [
    {
      title: 'Emails Sent',
      value: data?.overview.totalSent.toLocaleString() ?? '0',
      icon: Mail,
      trend: data?.trends.sentTrend ?? 0,
      description: 'Total emails sent',
    },
    {
      title: 'Open Rate',
      value: `${(data?.overview.avgOpenRate ?? 0).toFixed(1)}%`,
      icon: Eye,
      trend: data?.trends.openTrend ?? 0,
      description: 'Average open rate',
    },
    {
      title: 'Click Rate',
      value: `${(data?.overview.avgClickRate ?? 0).toFixed(1)}%`,
      icon: MousePointer,
      trend: data?.trends.clickTrend ?? 0,
      description: 'Average click rate',
    },
    {
      title: 'Bounce Rate',
      value: `${(data?.overview.avgBounceRate ?? 0).toFixed(1)}%`,
      icon: AlertTriangle,
      trend: 0,
      description: 'Average bounce rate',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">
          Track your email campaign performance
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
              <metric.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metric.value}</div>
              <div className="flex items-center text-xs text-muted-foreground">
                {metric.trend !== 0 && (
                  <>
                    {metric.trend > 0 ? (
                      <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
                    ) : (
                      <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
                    )}
                    <span className={metric.trend > 0 ? 'text-green-500' : 'text-red-500'}>
                      {Math.abs(metric.trend)}%
                    </span>
                    <span className="ml-1">vs last period</span>
                  </>
                )}
                {metric.trend === 0 && metric.description}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Email Performance</CardTitle>
            <CardDescription>
              Opens, clicks, and sends over the last 30 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MetricsChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Engagement Breakdown</CardTitle>
            <CardDescription>
              How recipients interact with your emails
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Delivered</span>
                  <span className="text-sm text-muted-foreground">
                    {data?.overview.totalDelivered.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: '95%' }} />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Opened</span>
                  <span className="text-sm text-muted-foreground">
                    {data?.overview.totalOpened.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{ width: `${data?.overview.avgOpenRate || 0}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Clicked</span>
                  <span className="text-sm text-muted-foreground">
                    {data?.overview.totalClicked.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div
                    className="bg-purple-500 h-2 rounded-full"
                    style={{ width: `${data?.overview.avgClickRate || 0}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium">Bounced</span>
                  <span className="text-sm text-muted-foreground">
                    {data?.overview.totalBounced.toLocaleString()}
                  </span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2">
                  <div
                    className="bg-red-500 h-2 rounded-full"
                    style={{ width: `${data?.overview.avgBounceRate || 0}%` }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
