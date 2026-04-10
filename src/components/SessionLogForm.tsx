import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

interface Exercise {
  id: number
  name: string
}

interface SetEntry {
  exercise_id: number
  weight_kg: number
  reps: number
  rpe: number
}

export default function SessionLogForm() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [sets, setSets] = useState<SetEntry[]>([
    { exercise_id: 0, weight_kg: 0, reps: 0, rpe: 0 }
  ])

  useEffect(() => {
    const fetchExercises = async () => {
      const { data } = await supabase.from('exercises').select('*')
      if (data) setExercises(data)
    }
    fetchExercises()
  }, [])

  const addSet = () => {
    setSets([...sets, { exercise_id: 0, weight_kg: 0, reps: 0, rpe: 0 }])
  }

  const updateSet = (index: number, field: keyof SetEntry, value: number) => {
    const updated = [...sets]
    updated[index][field] = value
    setSets(updated)
  }

  const handleSubmit = async () => {
    const { data: session, error } = await supabase
      .from('sessions')
      .insert({ date, notes })
      .select()
      .single()

    if (error || !session) return console.error(error)

    const setsToInsert = sets.map(s => ({ ...s, session_id: session.id }))
    await supabase.from('sets').insert(setsToInsert)

    alert('Session logged!')
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Log Session</h2>

      <input
        type="date"
        value={date}
        onChange={e => setDate(e.target.value)}
        className="border p-2 rounded w-full mb-4"
      />

      <textarea
        placeholder="Notes (optional)"
        value={notes}
        onChange={e => setNotes(e.target.value)}
        className="border p-2 rounded w-full mb-4"
      />

      {sets.map((set, i) => (
        <div key={i} className="flex gap-2 mb-2">
          <select
            value={set.exercise_id}
            onChange={e => updateSet(i, 'exercise_id', Number(e.target.value))}
            className="border p-2 rounded flex-1"
          >
            <option value={0}>Select exercise</option>
            {exercises.map(ex => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </select>
          <input type="number" placeholder="kg" onChange={e => updateSet(i, 'weight_kg', Number(e.target.value))} className="border p-2 rounded w-20" />
          <input type="number" placeholder="reps" onChange={e => updateSet(i, 'reps', Number(e.target.value))} className="border p-2 rounded w-20" />
          <input type="number" placeholder="RPE" onChange={e => updateSet(i, 'rpe', Number(e.target.value))} className="border p-2 rounded w-20" />
        </div>
      ))}

      <button onClick={addSet} className="text-blue-500 mb-4">+ Add set</button>

      <button onClick={handleSubmit} className="bg-blue-600 text-white px-4 py-2 rounded w-full">
        Save Session
      </button>
    </div>
  )
}