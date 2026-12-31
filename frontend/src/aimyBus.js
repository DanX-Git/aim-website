// Lets any page tell Aimy what is happening and which data is on screen.
import { useSyncExternalStore } from 'react'
let snapshot = { state: 'idle', say: '', context: null, open: false }
const listeners = new Set()
export const aimy = patch => { snapshot = { ...snapshot, ...patch }; listeners.forEach(f => f()) }
export const useAimy = () => useSyncExternalStore(f => (listeners.add(f), () => listeners.delete(f)), () => snapshot)
