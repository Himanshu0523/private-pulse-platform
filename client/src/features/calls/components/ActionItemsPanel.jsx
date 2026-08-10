// ActionItemsPanel.jsx

export const ActionItemsPanel = ({ actionItems = [] }) => {
  const priorityColors = {
    High: 'bg-red-950/80 text-red-400 border-red-800/50',
    Medium: 'bg-amber-950/80 text-amber-400 border-amber-800/50',
    Low: 'bg-emerald-950/80 text-emerald-400 border-emerald-800/50',
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-md">
      <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
          <span>⚡ AI Action Items</span>
          {actionItems.length > 0 && (
            <span className="bg-indigo-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
              {actionItems.length}
            </span>
          )}
        </h3>
        <span className="text-[10px] text-slate-500 font-mono">Groq Llama 3.1</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-slate-700">
        {actionItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 text-xs italic py-8">
            <p>No action items detected yet...</p>
            <p className="text-[11px] text-slate-600 mt-1">AI automatically extracts tasks every 5 spoken lines.</p>
          </div>
        ) : (
          actionItems.map((item, idx) => {
            const assigneeName =
              item.assignedTo?.displayName ||
              item.assignedTo?.username ||
              item.assigneeUsername ||
              'Unassigned';

            const badgeStyle = priorityColors[item.priority] || priorityColors.Medium;

            return (
              <div
                key={item._id || idx}
                className="bg-slate-800/60 p-3 rounded-lg border border-slate-700/50 hover:border-indigo-500/40 transition-all shadow-sm"
              >
                <p className="text-xs font-semibold text-slate-100 leading-snug">{item.task}</p>

                <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">Assignee:</span>
                    <span className="font-medium text-indigo-300 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/40">
                      👤 {assigneeName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      Due: {item.deadline || 'Unspecified'}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${badgeStyle}`}>
                      {item.priority}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};