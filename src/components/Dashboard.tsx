import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface SetRow {
  weight_kg: number
  reps: number
  sessions: { date: string }
}

interface WeeklyTonnage {
  week: string
  tonnage: number
}

export default function Dashboard() {
  const [tonnageData, setTonnageData] = useState<WeeklyTonnage[]>([])

  useEffect(() => {
    const fetchSets = async () => {
      const { data, error } = await supabase
        .from('sets')
        .select('weight_kg, reps, sessions(date)')

      if (error || !data) return console.error(error)

      const weekMap: Record<string, number> = {}

      data.forEach((set: SetRow) => {
        const date = new Date(set.sessions.date)
        const week = getWeekLabel(date)
        const tonnage = set.weight_kg * set.reps
        weekMap[week] = (weekMap[week] || 0) + tonnage
      })

      const formatted = Object.entries(weekMap)
        .map(([week, tonnage]) => ({ week, tonnage: Math.round(tonnage) }))
        .sort((a, b) => a.week.localeCompare(b.week))

      setTonnageData(formatted)
    }

    fetchSets()
  }, [])

  const getWeekLabel = (date: Date) => {
    const d = new Date(date)
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - d.getDay() + 1)
    return d.toISOString().split('T')[0]
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-6">Dashboard</h2>

      <div className="bg-white rounded-xl shadow p-4 mb-6">
        <h3 className="text-lg font-semibold mb-4">Weekly Tonnage</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={tonnageData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="week" />
            <YAxis unit=" kg" />
            <Tooltip formatter={(value) => [`${value} kg`, 'Tonnage']} />
            <Bar dataKey="tonnage" fill="#2563eb" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}