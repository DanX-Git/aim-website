import { forwardRef, lazy, Suspense, useEffect, useImperativeHandle, useState } from 'react'

const FrogMascot = lazy(() => import('./FrogMascot'))

/** Aimy. The 3D library loads only when a page shows him. ref.jump() makes him hop. */
const Aimy = forwardRef(function Aimy({ state = 'idle', size = 240 }, ref) {
  const [hop, setHop] = useState(0)
  const [still, setStill] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useImperativeHandle(ref, () => ({ jump: () => setHop(n => n + 1) }), [])
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)'), sync = () => setStill(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return <Suspense fallback={<div style={{ width: size, height: size }}/>}>
    <FrogMascot state={state} size={size} hop={hop} animate={!still} followPointer={!still} statusLabels={{ done: 'Done!', limit: 'Something went wrong' }}/>
  </Suspense>
})
export default Aimy
