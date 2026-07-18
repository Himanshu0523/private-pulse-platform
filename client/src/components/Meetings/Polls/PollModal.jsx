import { useState } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { useAuth } from '@/hooks/useAuth';

export function PollCreateModal({ roomCode, onClose }) {
  const socket = useSocket();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);

  const addOption = () => setOptions([...options, '']);
  const updateOption = (index, value) => {
    const newOpts = [...options];
    newOpts[index] = value;
    setOptions(newOpts);
  };
  const removeOption = (index) => setOptions(options.filter((_, i) => i !== index));

  const launch = () => {
    if (!question.trim() || options.some((o) => !o.trim())) return;
    socket.emit('launch-poll', {
      roomCode,
      poll: { question, options: options.filter((o) => o.trim()), multiple },
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-96 max-h-[80vh] overflow-y-auto">
        <h2 className="text-lg font-semibold mb-4">Create Poll</h2>
        <input
          type="text"
          placeholder="Ask a question..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 mb-3"
        />
        {options.map((opt, idx) => (
          <div key={idx} className="flex gap-2 mb-2">
            <input
              type="text"
              placeholder={`Option ${idx + 1}`}
              value={opt}
              onChange={(e) => updateOption(idx, e.target.value)}
              className="flex-1 border rounded-lg px-2 py-1"
            />
            {options.length > 2 && (
              <button onClick={() => removeOption(idx)} className="text-red-500">
                ✕
              </button>
            )}
          </div>
        ))}
        <button onClick={addOption} className="text-blue-600 text-sm hover:underline">
          + Add option
        </button>
        <label className="flex items-center gap-2 mt-3 text-sm">
          <input type="checkbox" checked={multiple} onChange={() => setMultiple(!multiple)} />
          Allow multiple answers
        </label>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">
            Cancel
          </button>
          <button onClick={launch} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
            Launch
          </button>
        </div>
      </div>
    </div>
  );
}

export function PollVoteWidget({ poll, roomCode, onClose }) {
  const [selected, setSelected] = useState(poll.multiple ? [] : null);
  const socket = useSocket();
  const { user } = useAuth();

  const toggleOption = (idx) => {
    if (poll.multiple) {
      setSelected((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
    } else {
      setSelected(idx);
    }
  };

  const submitVote = () => {
    socket.emit('submit-vote', {
      roomCode,
      pollId: poll._id,
      selected: Array.isArray(selected) ? selected : [selected],
      userId: user.id,
    });
    onClose();
  };

  return (
    <div className="fixed bottom-4 right-4 bg-white rounded-xl shadow-xl p-4 w-80 z-50">
      <h3 className="font-semibold mb-2">{poll.question}</h3>
      {poll.options.map((opt, idx) => (
        <div key={idx} className="flex items-center gap-2 py-1">
          <input
            type={poll.multiple ? 'checkbox' : 'radio'}
            checked={poll.multiple ? selected.includes(idx) : selected === idx}
            onChange={() => toggleOption(idx)}
          />
          <span className="text-sm">{opt}</span>
        </div>
      ))}
      <button onClick={submitVote} className="mt-3 w-full bg-blue-600 text-white py-1 rounded">
        Submit
      </button>
    </div>
  );
}