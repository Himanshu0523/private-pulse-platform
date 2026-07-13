import { Outlet } from 'react-router-dom'

export default function MeetingLayout() {
  return (
    <div className="h-screen bg-black text-white">
      <Outlet />
    </div>
  )
}