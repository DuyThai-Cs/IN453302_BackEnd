import { useEffect, useState } from 'react'
import { api, run } from './store'
export function useLoad(path, key) {
  const [data, set] = useState(null)
  const load = () => run(async () => set(await api(path)))
  useEffect(() => { load() }, [path, key])
  return [data, load]
}
