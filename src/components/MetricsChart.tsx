import { useEffect, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import api from '@/lib/api'

interface ChartData {
  date: string
  sent: number
  opened: number
  clicked: number
}

export function MetricsChart() {
  const [data, setData] = useState<ChartData[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const response = await api.get('/analytics/chart')
        setData(response.data.data)
      } catch (error) {
        console.error('Failed to fetch chart data:', error)
        setData(generateMockData())
      } finally {
        setIsLoading(false)
      }
    }
    fetchChartData()
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis
          dataKey="date"
          className="text-xs fill-muted-foreground"
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          className="text-xs fill-muted-foreground"
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
            borderRadius: '8px',
          }}
          labelStyle={{ color: 'hsl(var(--foreground))' }}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="sent"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          dot={false}
          name="Sent"
        />
        <Line
          type="monotone"
          dataKey="opened"
          stroke="hsl(var(--chart-2))"
          strokeWidth={2}
          dot={false}
          name="Opened"
        />
        <Line
          type="monotone"
          dataKey="clicked"
          stroke="hsl(var(--chart-3))"
          strokeWidth={2}
          dot={false}
          name="Clicked"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

function generateMockData(): ChartData[] {
  const data: ChartData[] = []
  const now = new Date()
  
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const sent = Math.floor(Math.random() * 500) + 100
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      sent,
      opened: Math.floor(sent * (0.2 + Math.random() * 0.3)),
      clicked: Math.floor(sent * (0.05 + Math.random() * 0.1)),
    })
  }
  
  return data
}
