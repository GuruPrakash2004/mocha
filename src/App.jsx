import { lazy, Suspense, useEffect, useState } from 'react'
import { buildAssets } from './assets'
import { createMaterials } from './materials'
import { state, setLoader } from './state'
import { setupScroll } from './scroll'
import Loader from './ui/Loader'
import Overlay from './ui/Overlay'

const Experience = lazy(() => import('./scene/Experience'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch (e) {
    return false
  }
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [webgl] = useState(hasWebGL)

  useEffect(() => {
    if (!webgl) return
    let off
    ;(async () => {
      await buildAssets()
      createMaterials()
      setReady(true)
      setLoader({ label: 'Compiling shaders', progress: 0.78 })
      off = setupScroll()
    })()
    return () => off?.()
  }, [webgl])

  if (!webgl) {
    return (
      <div className="nogl">
        <h1>MOCHA</h1>
        <p>This experience needs WebGL. Please open it in a recent version of Chrome, Safari, Firefox or Edge.</p>
      </div>
    )
  }

  return (
    <>
      <div id="stage">
        {ready && (
          <Suspense fallback={null}>
            <Experience
              onFirstFrame={() => {
                state.ready = true
                setLoader({ progress: 1, label: 'Ready', done: true })
              }}
            />
          </Suspense>
        )}
      </div>
      <Overlay />
      <Loader />
    </>
  )
}
