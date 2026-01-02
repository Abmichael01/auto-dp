"use client"

import { Area, AreaChart, ResponsiveContainer } from "recharts"

const data = [
  { value: 10 },
  { value: 45 },
  { value: 30 },
  { value: 70 },
  { value: 50 },
  { value: 85 },
  { value: 60 },
]

export function ActivityChart() {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity={0.2} />
            <stop offset="100%" stopColor="#fff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="value"
          stroke="#fff"
          strokeWidth={2}
          fill="url(#chartGradient)"
          isAnimationActive={true}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
