import { useEffect, useRef, useCallback } from 'react'
import { useWhiteboardStore } from '../store/whiteboardStore'
import { useWhiteboard } from '../hooks/useWhiteboard'

export default function WhiteboardCanvas({ roomId }) {
  const canvasRef = useRef(null)
  const ctxRef = useRef(null)
  const { tool, color, brushSize, history } = useWhiteboardStore()
  const { sendDraw } = useWhiteboard(roomId)
  const isDrawing = useRef(false)
  const lastPoint = useRef({ x: 0, y: 0 })

  // drawAction MUST be declared before useEffect that references it
  const drawAction = useCallback((ctx, action) => {
    switch (action.type) {
      case 'pencil': {
        ctx.strokeStyle = action.color
        ctx.lineWidth = action.brushSize
        ctx.beginPath()
        ctx.moveTo(action.points[0].x, action.points[0].y)
        action.points.forEach((p) => ctx.lineTo(p.x, p.y))
        ctx.stroke()
        break
      }
      case 'rectangle': {
        ctx.strokeStyle = action.color
        ctx.lineWidth = action.brushSize
        ctx.beginPath()
        ctx.rect(action.start.x, action.start.y, action.end.x - action.start.x, action.end.y - action.start.y)
        ctx.stroke()
        break
      }
      case 'circle': {
        ctx.strokeStyle = action.color
        ctx.lineWidth = action.brushSize
        const radius = Math.sqrt((action.end.x - action.start.x) ** 2 + (action.end.y - action.start.y) ** 2)
        ctx.beginPath()
        ctx.arc(action.start.x, action.start.y, radius, 0, Math.PI * 2)
        ctx.stroke()
        break
      }
      case 'eraser': {
        ctx.globalCompositeOperation = 'destination-out'
        ctx.lineWidth = action.brushSize
        ctx.beginPath()
        ctx.moveTo(action.points[0].x, action.points[0].y)
        action.points.forEach((p) => ctx.lineTo(p.x, p.y))
        ctx.stroke()
        ctx.globalCompositeOperation = 'source-over'
        break
      }
      default:
        break
    }
  }, [])

  // Initialise canvas
  useEffect(() => {
    const canvas = canvasRef.current
    canvas.width = canvas.parentElement.clientWidth
    canvas.height = canvas.parentElement.clientHeight
    const ctx = canvas.getContext('2d')
    ctx.strokeStyle = color
    ctx.lineWidth = brushSize
    ctx.lineCap = 'round'
    ctxRef.current = ctx

    const handleResize = () => {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      canvas.width = canvas.parentElement.clientWidth
      canvas.height = canvas.parentElement.clientHeight
      ctx.putImageData(imgData, 0, 0)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [color, brushSize])

  // Redraw canvas whenever history changes (remote updates)
  useEffect(() => {
    const ctx = ctxRef.current
    if (!ctx) return
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.fillStyle = '#2d2d2d'  // dark background
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    // Replay all actions
    history.forEach((action) => drawAction(ctx, action))
  }, [history, drawAction])

  // Mouse events
  const startDrawing = (e) => {
    isDrawing.current = true
    const rect = canvasRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    lastPoint.current = { x, y }
    if (tool === 'pencil' || tool === 'eraser') {
      useWhiteboardStore.setState({
        currentAction: { type: tool, color, brushSize, points: [{ x, y }] },
      })
    } else if (tool === 'rectangle' || tool === 'circle') {
      useWhiteboardStore.setState({
        currentAction: { type: tool, color, brushSize, start: { x, y }, end: { x, y } },
      })
    }
  }

  const draw = (e) => {
    if (!isDrawing.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    const state = useWhiteboardStore.getState()
    if (tool === 'pencil' || tool === 'eraser') {
      const updatedAction = { ...state.currentAction, points: [...state.currentAction.points, { x, y }] }
      useWhiteboardStore.setState({ currentAction: updatedAction })
      // Draw locally as we move (for performance, could be done in animation frame)
      const ctx = ctxRef.current
      ctx.beginPath()
      ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
      ctx.lineTo(x, y)
      ctx.strokeStyle = tool === 'eraser' ? '#2d2d2d' : color
      ctx.lineWidth = brushSize
      ctx.stroke()
      lastPoint.current = { x, y }
    } else if (tool === 'rectangle' || tool === 'circle') {
      const updatedAction = { ...state.currentAction, end: { x, y } }
      useWhiteboardStore.setState({ currentAction: updatedAction })

      const ctx = ctxRef.current
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.fillStyle = '#2d2d2d'
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      const { history: hist } = useWhiteboardStore.getState()
      hist.forEach((action) => drawAction(ctx, action))
      drawAction(ctx, updatedAction)
    }
  }

  const stopDrawing = () => {
    if (!isDrawing.current) return
    isDrawing.current = false
    const state = useWhiteboardStore.getState()
    if (state.currentAction) {
      const action = state.currentAction
      sendDraw(action)
      useWhiteboardStore.setState({ currentAction: null })
    }
  }

  return (
    <canvas
      ref={canvasRef}
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={stopDrawing}
      onMouseLeave={stopDrawing}
      className="w-full h-full cursor-crosshair"
      style={{ background: '#2d2d2d' }}
    />
  )
}