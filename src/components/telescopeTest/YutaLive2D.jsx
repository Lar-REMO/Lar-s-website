import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { createResourceGate } from '../../lib/asyncReadiness'
import { createYuta } from './yutaRuntime'
import { createSegmentMotionDispatcher } from './dialogue/motionDispatch'

export default forwardRef(function YutaLive2D({ onTalk, onPrepared, presented, dialogueMotion = null, dialogueKey = 0, dialogueActive = false, interactionKey = 0 }, ref) {
  const canvas = useRef(null), runtime = useRef(null)
  const dispatchMotion = useRef(createSegmentMotionDispatcher()), appliedInteraction = useRef(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const filterId = `yuta-outline-${useId().replaceAll(':', '')}`
  useImperativeHandle(ref, () => ({
    play: name => runtime.current?.play(name),
    startDialogue: name => runtime.current?.startDialogue(name),
    endDialogue: () => runtime.current?.endDialogue(),
  }), [])
  useEffect(() => {
    const controller = new AbortController()
    const gate = createResourceGate({
      timeoutMs: 20000, pauseOnHidden: true,
      abort: () => controller.abort(),
      onReady: () => setReady(true),
      onError: reason => {
        console.error('Yuta Live2D:', reason)
        setError('可以繼續閱讀對話，或稍後重新進入。')
      },
    })
    createYuta(canvas.current, controller.signal, undefined, { autoOpening: false }).then(value => {
      if (!gate.pending) { value.dispose(); return }
      runtime.current = value
      gate.complete()
    }).catch(gate.fail)
    return () => { gate.dispose(); runtime.current?.dispose(); runtime.current = null }
  }, [])
  useEffect(() => {
    if (ready || error) onPrepared(true)
  }, [ready, error, onPrepared])
  useEffect(() => {
    if (!presented || !ready || !runtime.current) return
    runtime.current.activate()
    dispatchMotion.current(runtime.current, dialogueKey, dialogueMotion)
    runtime.current.setActivity({ active: dialogueActive, resetIdle: appliedInteraction.current !== interactionKey })
    appliedInteraction.current = interactionKey
  }, [dialogueMotion, dialogueKey, dialogueActive, interactionKey, ready, presented])
  return <button className="tt-character tt-yuta" onClick={onTalk} aria-label="Talk to the student guide" data-yuta-status={error ? 'error' : ready ? 'ready' : 'loading'}>
    <svg className="tt-yuta-filters" aria-hidden="true"><defs><filter id={filterId} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="4" result="outline"/><feFlood floodColor="white"/><feComposite in2="outline" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>
    <canvas ref={canvas} width="768" height="768" className="tt-yuta-canvas" style={{ filter: `url(#${filterId})` }} aria-label="尤塔 Live2D"/>
    {!ready && <span className="tt-yuta-status" role="status">{error ? `尤塔模型載入失敗：${error}` : 'Live2D…'}</span>}
  </button>
})
