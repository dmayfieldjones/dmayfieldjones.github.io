import { lazy, Suspense, useEffect, useState } from 'react'

// Leaflet needs `window` at import time, so the map can't render on the server.
// This wrapper renders a placeholder there and pulls in the map (and Leaflet) only
// once it hydrates; use it with client:visible so that happens near the viewport.
const DiveMap = lazy(() => import('./DiveMap'))

const placeholder = (
  <div
    style={{
      height: '500px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#666',
      fontSize: '14px',
    }}
  >
    Loading dive site map...
  </div>
)

export default function LazyDiveMap() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return placeholder
  return (
    <Suspense fallback={placeholder}>
      <DiveMap />
    </Suspense>
  )
}
