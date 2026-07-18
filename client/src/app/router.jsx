import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute, GuestRoute } from '@/routes'
import MainLayout from '@/layouts/MainLayout'
import AuthLayout from '@/layouts/AuthLayout'
import DashboardLayout from '@/layouts/DashboardLayout'
import MeetingLayout from '@/layouts/MeetingLayout'
import Spinner from '@/components/ui/Spinner'


// Lazy imports for all pages
const HomePage = lazy(() => import('@/pages/Home'))
const LoginPage = lazy(() => import('@/pages/Login'))
const RegisterPage = lazy(() => import('@/pages/Register'))
const NotFoundPage = lazy(() => import('@/pages/NotFound'))
const ComingSoon = lazy(() => import('@/pages/ComingSoon'))

const DashboardPage = lazy(() => import('@/pages/Dashboard'))

// Profile
const MyProfilePage = lazy(() => import('@/pages/Profile/MyProfile'))
const EditProfilePage = lazy(() => import('@/pages/Profile/EditProfile'))
const UserProfilePage = lazy(() => import('@/pages/Profile/UserProfile'))
const SettingsPage = lazy(() => import('@/pages/Settings'))

// Friends
const FriendsHubPage = lazy(() => import('@/pages/Friends/FriendsHub'))
const FriendsListPage = lazy(() => import('@/pages/Friends/FriendsList'))
const FriendRequestsPage = lazy(() => import('@/pages/Friends/FriendRequests'))
const SearchUsersPage = lazy(() => import('@/pages/Friends/SearchUsers'))
const BlockedUsersPage = lazy(() => import('@/pages/Friends/BlockedUsers'))

// Chat
const ConversationsListPage = lazy(() => import('@/pages/Chat/ConversationsList'))
const DirectChatPage = lazy(() => import('@/pages/Chat/DirectChat'))
const GroupChatPage = lazy(() => import('@/pages/Chat/GroupChat'))
const GroupInfoPage = lazy(() => import('@/pages/Chat/GroupInfo'))
const GroupEditPage = lazy(() => import('@/pages/Chat/GroupEdit'))
const AddMembersPage = lazy(() => import('@/pages/Chat/AddMembers'))
const MemberListPage = lazy(() => import('@/pages/Chat/MemberList'))

// Files
const FilesListPage = lazy(() => import('@/pages/Files/FilesList'))
const FilePreviewPage = lazy(() => import('@/pages/Files/FilePreview'))

// Calls
const CallsHub = lazy(() => import('@/pages/Calls/CallsHub'));
const CallScreenPage = lazy(() => import('@/pages/Calls/CallScreen'))
const IncomingCallPage = lazy(() => import('@/pages/Calls/IncomingCall'))
const CallHistoryPage = lazy(() => import('@/pages/Calls/CallHistory'))
const ScheduledCalls = lazy(() => import('@/pages/Calls/ScheduledCalls'))
const CallSettingsPage = lazy(() => import('@/pages/Settings/CallSettings'))

// Whiteboard
const WhiteboardPage = lazy(() => import('@/pages/Whiteboard'))

// Notifications
const NotificationsPage = lazy(() => import('@/pages/Notifications'))

// Rooms 
const RoomsLobby = lazy(() => import('@/pages/Rooms/RoomsLobby'));
const ActiveRoom = lazy(() => import('@/pages/Rooms/ActiveRoom'));


const Loading = () => (
  <div className="flex h-screen items-center justify-center">
    <Spinner size="lg" />
  </div>
)

export function AppRouter() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        {/* Public */}
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
        </Route>

        {/* Guest only */}
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ComingSoon />} />
            <Route path="/reset-password" element={<ComingSoon />} />
          </Route>
        </Route>

        {/* Protected - dashboard shell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            {/* Profile & Settings */}
            <Route path="/profile" element={<MyProfilePage />} />
            <Route path="/profile/edit" element={<EditProfilePage />} />
            <Route path="/users/:userId" element={<UserProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />

            {/* Friends */}
            <Route path="/friends" element={<FriendsHubPage />} />
            <Route path="/friends/requests" element={<FriendRequestsPage />} />
            <Route path="/friends/search" element={<SearchUsersPage />} />
            <Route path="/friends/blocked" element={<BlockedUsersPage />} />
            <Route path="/friends/:friendId" element={<UserProfilePage />} />
            <Route path='/friends/list' element={<FriendsListPage />} />

            {/* Chat */}
            <Route path="/chat" element={<ConversationsListPage />} />
            <Route path="/chat/:conversationId" element={<DirectChatPage />} />
            <Route path="/chat/group/:conversationId" element={<GroupChatPage />} />
            <Route path="/chat/group/:conversationId/info" element={<GroupInfoPage />} />
            <Route path="/chat/group/:conversationId/edit" element={<GroupEditPage />} />
            {/* Chat Files */}
            <Route path="/chat/:conversationId/files" element={<FilesListPage />} />
            <Route path="/chat/group/:conversationId/members" element={<MemberListPage />} />
            <Route path="/chat/group/:conversationId/add-members" element={<AddMembersPage />} />

            {/* Files */}
            <Route path="/files" element={<FilesListPage />} />
            <Route path="/files/:fileId/preview" element={<FilePreviewPage />} />

            {/* Calls */}
            <Route path="/calls" element={<CallsHub />} />
            {/* <Route path='/calls/incoming' element={<IncomingCallPage />} /> */}
            {/* <Route path='/calls/missed' element={<MissedCalls />} /> */}
            {/* <Route path='/calls/outgoing' element={<OutgoingCalls />} /> */}
            <Route path='/calls/scheduled' element={<ScheduledCalls />} />
            <Route path="/calls/history" element={<CallHistoryPage />} />
            <Route path="/settings/calls" element={<CallSettingsPage />} />

            {/* Notifications */}
            <Route path="/notifications" element={<NotificationsPage />} />

            {/* Rooms */}
            <Route path="/rooms" element={<RoomsLobby />} />
            <Route path="/room">
              <Route index element={<Navigate to="/rooms" replace />} />
              <Route path=":roomCode" element={<ActiveRoom />} />
            </Route>

            {/* 404 inside dashboard */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Full-screen meeting/call layout */}
          <Route element={<MeetingLayout />}>
            <Route path="/calls/:callId" element={<CallScreenPage />} />
            <Route path="/calls/incoming" element={<IncomingCallPage />} />
            <Route path="/whiteboard/:whiteboardId" element={<WhiteboardPage />} />
          </Route>
        </Route>

        {/* Global fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}