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
          "rounded-xl object-contain transition-all duration-300",
          imageSize
        )}
      />
    </div>
  );
};

export default Logo;