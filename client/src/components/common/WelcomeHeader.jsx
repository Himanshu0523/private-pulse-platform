import { useState, useEffect, useRef } from 'react';

/** Returns a time-of-day greeting word */
function getGreetingWord() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
}

/** Returns the user's first name, falling back to a friendly default */
function getFirstName(user) {
  if (!user?.displayName) return 'there';
  return user.displayName.split(' ')[0];
}

export default function WelcomeHeader({ user }) {
  const greeting = getGreetingWord();
  const name = getFirstName(user);

  const [nameText, setNameText] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    let isCancelled = false;
    let idx = 0;

    const typeNext = () => {
      if (isCancelled) return;
      if (idx <= name.length) {
        setNameText(name.slice(0, idx));
        idx++;
        timerRef.current = setTimeout(typeNext, 70);
      }
    };

    // Start from blank via the first setTimeout frame — no synchronous setState
    timerRef.current = setTimeout(typeNext, 120);

    return () => {
      isCancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [name]);


  return (
    <span className="inline-flex items-center flex-wrap gap-x-2">
      <span>{greeting}</span>
      <span className="text-[var(--pulse-primary)] font-semibold">
        {nameText}
      </span>
    </span>
  );
}
