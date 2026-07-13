import { Zap } from 'lucide-react'; // Example using Lucide icons

const Logo = () => {
  return (
    <div className="flex items-center gap-2">
      {/* Icon with a subtle glow */}
      <div className="bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-500/30">
        <Zap className="w-5 h-5 text-white fill-white" />
      </div>
      
      {/* Logo Name */}
      <div className="flex flex-col">
        <span className="text-2xl font-black tracking-tighter text-slate-900 dark:text-white leading-none">
          PULSE
        </span>
        <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-medium">
          Messenger
        </span>
      </div>
    </div>
  );
};

export default Logo;