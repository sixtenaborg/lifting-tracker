import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { PieChart, Pie, Cell, Legend } from 'recharts'

interface SetRow {
  weight_kg: number
  reps: number
  rpe: number
  sessions: { date: string }
  exercises: { name: string}
}

interface WeeklyTonnage {
  week: string
  tonnage: number
}

interface IntensityZone {
  name: string
  value: number
}

interface VolumeEntry {
  exercise: string
  sets: number
  target: number
}


export default function Dashboard() {
  const [tonnageData, setTonnageData] = useState<WeeklyTonnage[]>([])
  const [intensityData, setIntensityData] = useState<IntensityZone[]>([])
  const [volumeData, setVolumeData] = useState<VolumeEntry[]>([])

  useEffect(() => {
    const fetchSets = async () => {
      const { data, error } = await supabase
        .from('sets')
        .select('weight_kg, reps, rpe, sessions(date), exercises(name)')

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

      const zones = { Easy: 0, Moderate: 0, Hard: 0 }
      data.forEach((set: SetRow) => {
        if (set.rpe <= 6) zones.Easy++
        else if (set.rpe > 6 && set.rpe < 8) zones.Moderate++
        else zones.Hard++
      })
      setIntensityData([
        { name: 'Easy (≤6)', value: zones.Easy },
        { name: 'Moderate (6-8)', value: zones.Moderate },
        { name: 'Hard (8+)', value: zones.Hard },
      ])
      const targets: Record<string, number> = {
        'Squat': 8,
        'Bench Press': 10,
        'Deadlift': 4,
        'Bicep Curl': 3,
      }

      const setMap: Record<string, number> = {}
      const currentWeek = getWeekLabel(new Date())

      data.forEach((set: SetRow) => {
        const week = getWeekLabel(new Date(set.sessions.date))
        if (week !== currentWeek) return
        const name = set.exercises.name
        setMap[name] = (setMap[name] || 0) + 1
      })

      const volumeEntries = Object.entries(targets).map(([exercise, target]) => ({
        exercise,
        sets: setMap[exercise] || 0,
        target,
      }))

      setVolumeData(volumeEntries)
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

      <div className="bg-white rounded-xl shadow p-4 mb-6">
        <h3 className="text-lg font-semibold mb-4">Intensity Distribution</h3>
        <ResponsiveContainer width="100%" height={350}>
          <PieChart>
            <Pie
              data={intensityData}
              cx="50%"
              cy="50%"
              innerRadius={80}
              outerRadius={120}
              dataKey="value"
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
            >
              <Cell fill="#22c55e" />
              <Cell fill="#eab308" />
              <Cell fill="#ef4444" />
            </Pie>
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-x1 shadow p-4 mb-6">
        <h3 className="text-lg font-semibold mb-4">Weekly Volume Landmarks</h3>
        <div className="space-y-4">
          {volumeData.map((entry) => {
            const percent = Math.min((entry.sets / entry.target) * 100, 100)
            const color = percent < 50 ? '#ef4444' : percent < 85 ? '#eab308': "#22c55e"
            return (
              <div key={entry.exercise}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{entry.exercise}</span>
                  <span className="text-gray-500">{entry.sets} / {entry.target} sets</span>
                  </div>
                  <div className='w-full bg-gray-100 rounded-full h-4'>
                    <div className='h-4 rounded-full transition-all duration-500'
                    style={{width: `${percent}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

    </div>
  )
}