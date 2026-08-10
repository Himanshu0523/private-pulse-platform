import { useState } from 'react';

export default function ScheduleTimePicker({ value, onChange }) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  // Convert value to local date/time string for input fields
  const dateValue = value ? new Date(value).toISOString().split('T')[0] : '';
  const timeValue = value
    ? new Date(value).toTimeString().split(' ')[0].substring(0, 5)
    : '';

  const handleChange = (newDate, newTime) => {
    if (newDate && newTime) {
      const local = new Date(`${newDate}T${newTime}:00`);
      onChange(local); // will be sent as UTC ISO later
    }
  };

  return (
    <div className="flex gap-2">
      <input
        type="date"
        className="flex-1 px-3 py-2 border rounded-md text-sm dark:bg-gray-800 dark:border-gray-600"
        value={dateValue || date}
        onChange={(e) => {
          setDate(e.target.value);
          handleChange(e.target.value, timeValue || time);
        }}
      />
      <input
        type="time"
        className="w-28 px-3 py-2 border rounded-md text-sm dark:bg-gray-800 dark:border-gray-600"
        value={timeValue || time}
        onChange={(e) => {
          setTime(e.target.value);
          handleChange(dateValue || date, e.target.value);
        }}
      />
    </div>
  );
}