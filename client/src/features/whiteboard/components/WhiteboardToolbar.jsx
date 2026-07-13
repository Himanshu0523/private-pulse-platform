import { useWhiteboardStore } from '../store/whiteboardStore'
import { useWhiteboard } from '../hooks/useWhiteboard'
import { Pencil, Square, Circle, Eraser, Trash2, Undo, Redo } from 'lucide-react'

export default function WhiteboardToolbar({ roomId }) {
  const { tool, setTool, color, setColor, brushSize, setBrushSize } = useWhiteboardStore()
  const { sendUndo, sendRedo, sendClear } = useWhiteboard(roomId)

  const tools = [
    { name: 'pencil', icon: Pencil },
    { name: 'rectangle', icon: Square },
    { name: 'circle', icon: Circle },
    { name: 'eraser', icon: Eraser },
  ]

  return (
    <div className="absolute top-4 left-4 flex items-center gap-2 bg-gray-800 rounded-lg p-2 shadow-lg">
      {tools.map(({ name, icon: Icon }) => (
        <button
          key={name}
          onClick={() => setTool(name)}
          className={`p-2 rounded ${tool === name ? 'bg-gray-600' : 'hover:bg-gray-700'}`}
          title={name}
        >
          <Icon className="w-5 h-5 text-white" />
        </button>
      ))}
      <div className="w-px h-8 bg-gray-600 mx-1" />
      <input
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer"
        title="Color"
      />
      <select
        value={brushSize}
        onChange={(e) => setBrushSize(Number(e.target.value))}
        className="bg-gray-700 text-white text-sm rounded px-2 py-1"
      >
        <option value="2">2px</option>
        <option value="5">5px</option>
        <option value="10">10px</option>
      </select>
      <div className="w-px h-8 bg-gray-600 mx-1" />
      <button onClick={sendUndo} className="p-2 rounded hover:bg-gray-700" title="Undo">
        <Undo className="w-5 h-5 text-white" />
      </button>
      <button onClick={sendRedo} className="p-2 rounded hover:bg-gray-700" title="Redo">
        <Redo className="w-5 h-5 text-white" />
      </button>
      <button onClick={sendClear} className="p-2 rounded hover:bg-gray-700 text-red-400" title="Clear">
        <Trash2 className="w-5 h-5" />
      </button>
    </div>
  )
}