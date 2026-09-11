import { useState, useEffect, useRef } from 'react';

export default function WelcomeHeader({ user }) {
  const prefix = 'Welcome back,';
  const name = user?.displayName ? user.displayName : 'Dear User';

  const [prefixText, setPrefixText] = useState('');
  const [nameText, setNameText] = useState('');

  const timerRef = useRef(null);

  useEffect(() => {
    let isCancelled = false;

    const clearTimer = () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    // Phase 1: Type prefix ONCE
    let pIndex = 0;
    const typePrefix = () => {
      if (isCancelled) return;
      if (pIndex === 0) {
        setPrefixText('');
        setNameText('');
      }
      if (pIndex <= prefix.length) {
        setPrefixText(prefix.slice(0, pIndex));
        pIndex++;
        timerRef.current = setTimeout(typePrefix, 60);
      } else {
        startNameLoop();
      }
    };

    // Phase 2: Infinite loop typing and deleting the name
    let nIndex = 0;
    let isDeleting = false;

    const startNameLoop = () => {
      if (isCancelled) return;

      if (!isDeleting) {
        if (nIndex <= name.length) {
          setNameText(name.slice(0, nIndex));
          nIndex++;
          timerRef.current = setTimeout(startNameLoop, 85);
        } else {
          // Pause when full name is shown
          timerRef.current = setTimeout(() => {
            isDeleting = true;
            startNameLoop();
          }, 1500);
        }
      } else {
        if (nIndex > 0) {
          nIndex--;
          setNameText(name.slice(0, nIndex));
          timerRef.current = setTimeout(startNameLoop, 45); // Snappy backspace
        } else {
          // Pause before retyping
          timerRef.current = setTimeout(() => {
            isDeleting = false;
            nIndex = 0;
            startNameLoop();
          }, 450);
        }
      }
    };

    timerRef.current = setTimeout(typePrefix, 60);

    return () => {
      isCancelled = true;
      clearTimer();
    };
  }, [name]);

  return (
    <span className="inline-flex items-center flex-wrap">
      <span>{prefixText}</span>
      {/* Dedicated explicit space gap so words never collide */}
      <span className="inline-block w-2 sm:w-2.5" aria-hidden="true" />
      <span className="text-emerald-400 font-semibold">{nameText}</span>
    </span>
  );
}
