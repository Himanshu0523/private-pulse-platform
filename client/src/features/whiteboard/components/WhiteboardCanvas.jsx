import { useEffect, useRef, useCallback, useState } from 'react';
import { useWhiteboardStore } from '../store/whiteboardStore';
import { useWhiteboard } from '../hooks/useWhiteboard';

export default function WhiteboardCanvas({ roomId }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const isDrawing = useRef(false);
  const lastPoint = useRef({ x: 0, y: 0 });
  const lastCursorSent = useRef(0);

  // Text tool inline input state
  const [textInput, setTextInput] = useState(null); // { x, y, text }
  const textInputRef = useRef(null);

  const { tool, color, brushSize, history, addAction, remoteCursors } = useWhiteboardStore();
  const { sendDraw, sendCursor, sendUndo, sendRedo } = useWhiteboard(roomId);

  // Draw an individual action onto any context
  const drawAction = useCallback((ctx, action) => {
    if (!action) return;
    ctx.save();

    switch (action.type) {
      case 'pencil': {
        if (!action.points || action.points.length === 0) break;
        ctx.strokeStyle = action.color || '#ffffff';
        ctx.lineWidth = action.brushSize || 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(action.points[0].x, action.points[0].y);
        for (let i = 1; i < action.points.length; i++) {
          ctx.lineTo(action.points[i].x, action.points[i].y);
        }
        ctx.stroke();
        break;
      }

      case 'line': {
        if (!action.start || !action.end) break;
        ctx.strokeStyle = action.color || '#ffffff';
        ctx.lineWidth = action.brushSize || 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(action.start.x, action.start.y);
        ctx.lineTo(action.end.x, action.end.y);
        ctx.stroke();
        break;
      }

      case 'arrow': {
        if (!action.start || !action.end) break;
        ctx.strokeStyle = action.color || '#ffffff';
        ctx.fillStyle = action.color || '#ffffff';
        ctx.lineWidth = action.brushSize || 2;
        ctx.lineCap = 'round';

        const fromX = action.start.x;
        const fromY = action.start.y;
        const toX = action.end.x;
        const toY = action.end.y;
        const headlen = Math.max(12, (action.brushSize || 2) * 3.5);
        const angle = Math.atan2(toY - fromY, toX - fromX);

        // Draw line
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.stroke();

        // Draw arrowhead
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'rectangle': {
        if (!action.start || !action.end) break;
        ctx.strokeStyle = action.color || '#ffffff';
        ctx.lineWidth = action.brushSize || 2;
        ctx.lineJoin = 'round';
        const x = Math.min(action.start.x, action.end.x);
        const y = Math.min(action.start.y, action.end.y);
        const w = Math.abs(action.end.x - action.start.x);
        const h = Math.abs(action.end.y - action.start.y);
        ctx.beginPath();
        ctx.strokeRect(x, y, w, h);
        break;
      }

      case 'circle': {
        if (!action.start || !action.end) break;
        ctx.strokeStyle = action.color || '#ffffff';
        ctx.lineWidth = action.brushSize || 2;
        const rx = Math.abs(action.end.x - action.start.x) / 2;
        const ry = Math.abs(action.end.y - action.start.y) / 2;
        const cx = Math.min(action.start.x, action.end.x) + rx;
        const cy = Math.min(action.start.y, action.end.y) + ry;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'eraser': {
        if (!action.points || action.points.length === 0) break;
        ctx.strokeStyle = '#0f172a'; // dark canvas background color
        ctx.lineWidth = (action.brushSize || 2) * 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(action.points[0].x, action.points[0].y);
        for (let i = 1; i < action.points.length; i++) {
          ctx.lineTo(action.points[i].x, action.points[i].y);
        }
        ctx.stroke();
        break;
      }

      case 'text': {
        if (!action.text || !action.point) break;
        ctx.fillStyle = action.color || '#ffffff';
        const fontSize = Math.max(16, (action.brushSize || 2) * 5);
        ctx.font = `600 ${fontSize}px 'Inter', sans-serif`;
        ctx.textBaseline = 'top';
        ctx.fillText(action.text, action.point.x, action.point.y);
        break;
      }

      default:
        break;
    }

    ctx.restore();
  }, []);

  // Draw background dot grid
  const drawGrid = useCallback((ctx, width, height) => {
    ctx.fillStyle = '#0f172a'; // Slate-900 canvas bg
    ctx.fillRect(0, 0, width, height);

    // Subtle modern dot grid
    ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
    const dotSpacing = 28;
    const dotRadius = 1;
    for (let x = dotSpacing / 2; x < width; x += dotSpacing) {
      for (let y = dotSpacing / 2; y < height; y += dotSpacing) {
        ctx.beginPath();
        ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, []);

  // Full redraw of canvas whenever history or active stroke changes
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawGrid(ctx, canvas.width, canvas.height);

    // Render historical actions
    history.forEach((act) => drawAction(ctx, act));

    // Render current active drawing action (preview)
    const currentAction = useWhiteboardStore.getState().currentAction;
    if (currentAction) {
      drawAction(ctx, currentAction);
    }
  }, [history, drawAction, drawGrid]);

  // Handle Canvas Resize and resolution setup
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resizeCanvas = () => {
      const { clientWidth, clientHeight } = container;
      if (clientWidth === 0 || clientHeight === 0) return;
      canvas.width = clientWidth;
      canvas.height = clientHeight;
      redraw();
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);

    return () => observer.disconnect();
  }, [redraw]);

  // Redraw whenever history changes
  useEffect(() => {
    redraw();
  }, [history, redraw]);

  // Keyboard shortcuts (Ctrl+Z = Undo, Ctrl+Y = Redo)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          sendRedo();
        } else {
          sendUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        sendRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sendUndo, sendRedo]);

  // Helper to extract canvas coordinates from Mouse or Touch event
  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if (e.touches && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  // Broadcast cursor movement (throttled to ~40ms / 25fps)
  const handleMouseMoveThrottled = (point) => {
    const now = Date.now();
    if (now - lastCursorSent.current > 40) {
      lastCursorSent.current = now;
      sendCursor(point);
    }
  };

  // ─── MOUSE / TOUCH START ───
  const startDrawing = (e) => {
    const point = getCoordinates(e);

    // Text tool handling: click to position text input
    if (tool === 'text') {
      setTextInput({ x: point.x, y: point.y, text: '' });
      setTimeout(() => textInputRef.current?.focus(), 50);
      return;
    }

    isDrawing.current = true;
    lastPoint.current = point;

    let initialAction = null;
    if (tool === 'pencil' || tool === 'eraser') {
      initialAction = {
        type: tool,
        color,
        brushSize,
        points: [point],
      };
    } else if (['rectangle', 'circle', 'line', 'arrow'].includes(tool)) {
      initialAction = {
        type: tool,
        color,
        brushSize,
        start: point,
        end: point,
      };
    }

    useWhiteboardStore.setState({ currentAction: initialAction });
  };

  // ─── MOUSE / TOUCH MOVE ───
  const draw = (e) => {
    const point = getCoordinates(e);
    handleMouseMoveThrottled(point);

    if (!isDrawing.current) return;

    const current = useWhiteboardStore.getState().currentAction;
    if (!current) return;

    if (tool === 'pencil' || tool === 'eraser') {
      const updatedAction = {
        ...current,
        points: [...current.points, point],
      };
      useWhiteboardStore.setState({ currentAction: updatedAction });

      // Immediate incremental stroke on canvas for 60fps smoothness
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.strokeStyle = tool === 'eraser' ? '#0f172a' : color;
        ctx.lineWidth = tool === 'eraser' ? brushSize * 5 : brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
        ctx.restore();
      }
      lastPoint.current = point;
    } else if (['rectangle', 'circle', 'line', 'arrow'].includes(tool)) {
      const updatedAction = {
        ...current,
        end: point,
      };
      useWhiteboardStore.setState({ currentAction: updatedAction });
      redraw();
    }
  };

  // ─── MOUSE / TOUCH END ───
  const stopDrawing = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;

    const current = useWhiteboardStore.getState().currentAction;
    if (current) {
      // ✅ CRITICAL FIX: Add to local store history so stroke never vanishes!
      addAction(current);
      // Send drawing action to other peers in room
      sendDraw(current);
      useWhiteboardStore.setState({ currentAction: null });
      redraw();
    }
  };

  // ─── SUBMIT TEXT ACTION ───
  const handleTextSubmit = (e) => {
    e?.preventDefault();
    if (textInput && textInput.text.trim()) {
      const action = {
        type: 'text',
        color,
        brushSize,
        point: { x: textInput.x, y: textInput.y },
        text: textInput.text.trim(),
      };
      addAction(action);
      sendDraw(action);
    }
    setTextInput(null);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full select-none overflow-hidden bg-slate-900">
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        className={`w-full h-full touch-none ${
          tool === 'text' ? 'cursor-text' : tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'
        }`}
      />

      {/* Inline text entry overlay when text tool is used */}
      {textInput && (
        <form
          onSubmit={handleTextSubmit}
          style={{ left: `${textInput.x}px`, top: `${textInput.y}px` }}
          className="absolute z-30 -translate-y-1"
        >
          <input
            ref={textInputRef}
            type="text"
            value={textInput.text}
            onChange={(e) => setTextInput({ ...textInput, text: e.target.value })}
            onBlur={handleTextSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setTextInput(null);
            }}
            placeholder="Type text and press Enter..."
            className="px-3 py-1.5 rounded-lg border border-indigo-500 bg-slate-800/95 text-white font-semibold text-base shadow-2xl backdrop-blur-md outline-none focus:ring-2 focus:ring-indigo-400 min-w-[200px]"
            style={{ color }}
          />
        </form>
      )}

      {/* Live Remote Collaborator Cursors */}
      {Object.entries(remoteCursors).map(([userId, c]) => (
        <div
          key={userId}
          style={{
            transform: `translate(${c.x}px, ${c.y}px)`,
            transition: 'transform 0.08s ease-out',
          }}
          className="pointer-events-none absolute left-0 top-0 z-20 flex items-center gap-1.5"
        >
          <svg
            className="w-5 h-5 -ml-1 -mt-1 drop-shadow-md"
            viewBox="0 0 24 24"
            fill={c.color}
            stroke="#ffffff"
            strokeWidth="1.5"
          >
            <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87a.5.5 0 0 0 .35-.85L6.35 2.86a.5.5 0 0 0-.85.35z" />
          </svg>
          <span
            style={{ backgroundColor: c.color }}
            className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white shadow-lg whitespace-nowrap"
          >
            {c.userName}
          </span>
        </div>
      ))}
    </div>
  );
}