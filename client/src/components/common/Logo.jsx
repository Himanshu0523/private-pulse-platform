import { useTheme } from "@/context/ThemeContext";
import { clsx } from "clsx";

import logoDark from "@/asserts/logos/blackbg.png";
import logoLight from "@/asserts/logos/whitebg.png";

const Logo = ({ imageSize = "h-10 w-10", className }) => {
  const { darkMode } = useTheme();

  return (
    <div className={clsx("flex items-center gap-3 select-none", className)}>
      <img
        src={darkMode ? logoDark : logoLight}
        alt="Pulse Messenger"
        className={clsx(
          "rounded-xl object-contain transition-transform duration-500 hover:scale-110 hover:-rotate-2 hover:shadow-lg animate-[pulse_3s_ease-in-out_infinite]",
          imageSize,
        )}
      />
    </div>
  );
};

export default Logo;
