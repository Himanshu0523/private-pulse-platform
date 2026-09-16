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
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPassword'))
const ResetPasswordPage = lazy(() => import('@/pages/ResetPassword'))
const VerifyEmailPage = lazy(() => import('@/pages/VerifyEmail'))
const NotFoundPage = lazy(() => import('@/pages/NotFound'))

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
const ChatHubPage = lazy(() => import('@/pages/Chat/ChatHub'))
const CreateGroupPage = lazy(() => import('@/pages/Chat/CreateGroup'))
const DirectChatPage = lazy(() => import('@/pages/Chat/DirectChat'))
const GroupChatPage = lazy(() => import('@/pages/Chat/GroupChat'))
const GroupInfoPage = lazy(() => import('@/pages/Chat/GroupInfo'))
const GroupEditPage = lazy(() => import('@/pages/Chat/GroupEdit'))
const AddMembersPage = lazy(() => import('@/pages/Chat/AddMembers'))
const MemberListPage = lazy(() => import('@/pages/Chat/MemberList'))

// Files
const FilesListPage = lazy(() => import('@/pages/Files/FilesList'))
const FileHubPage = lazy(() => import('@/pages/Files/FileHub'))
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
const NotificationHubPage = lazy(() => import('@/pages/Notifications/NotificationHub'))

// Rooms 
const RoomsHub = lazy(() => import('@/pages/Rooms/RoomsHub'));
const ActiveRoom = lazy(() => import('@/pages/Rooms/ActiveRoom'));

// Knowledge Base
const KnowledgeHubPage = lazy(() => import('@/pages/Knowledge/KnowledgeHub'));

// Workspaces
const WorkspaceLayout = lazy(() => import('@/layouts/WorkspaceLayout'))
const WorkspaceDashboard = lazy(() => import('@/pages/Workspaces/Dashboard')) // or reuse DashboardPage
const CreateWorkspace = lazy(() => import('@/pages/Workspaces/Create')) // optional
const WorkspaceSettings = lazy(() => import('@/pages/Workspaces/Settings'));
const InviteMembers = lazy(() => import('@/pages/Workspaces/Invite'));
const NotificationPreferences = lazy(() => import('@/features/notifications/components/NotificationPreferences'));
const IntegrationsPage = lazy(() => import('@/pages/Integrations'));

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
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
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
            <Route path="/integrations" element={<IntegrationsPage />} />

            {/* Friends */}
            <Route path="/friends" element={<FriendsHubPage />} />
            <Route path="/friends/requests" element={<FriendRequestsPage />} />
            <Route path="/friends/search" element={<SearchUsersPage />} />
            <Route path="/friends/blocked" element={<BlockedUsersPage />} />
            <Route path="/friends/:friendId" element={<UserProfilePage />} />
            <Route path='/friends/list' element={<FriendsListPage />} />

            {/* CHAT ROUTES - UPDATED TO NEST INSIDE CHAT_HUB LAYOUT */}
            <Route path="/chat" element={<ChatHubPage />}>
              <Route index element={<div className="flex-1 flex flex-col items-center justify-center text-muted bg-background p-12 text-center"><h3 className="text-lg font-semibold">Select a conversation</h3><p className="text-sm mt-2 max-w-sm">Choose a chat from the left to start messaging, or start a new conversation.</p></div>} />
              <Route path=":conversationId" element={<DirectChatPage />} />
              <Route path="group/:conversationId" element={<GroupChatPage />} />
            </Route>
            
            {/* Standalone Chat Setup Pages (Outside the split-screen layout) */}
            <Route path="/chat/group/new" element={<CreateGroupPage />} />
            <Route path="/chat/group/:conversationId/info" element={<GroupInfoPage />} />
            <Route path="/chat/group/:conversationId/edit" element={<GroupEditPage />} />
            <Route path="/chat/group/:conversationId/members" element={<MemberListPage />} />
            <Route path="/chat/group/:conversationId/add-members" element={<AddMembersPage />} />
            
            {/* Chat Files (these are child pages of the chat, but I suggest keeping them outside the layout or as overlays, but here is how they'd nest if you want them inside the sidebar) */}
            <Route path="/chat/:conversationId/files" element={<FilesListPage />} />

            {/* Files */}
            <Route path="/files" element={<FileHubPage />} />
            <Route path="/files/:fileId/preview" element={<FilePreviewPage />} />

            {/* Calls */}
            <Route path="/calls" element={<CallsHub />} />
            <Route path='/calls/scheduled' element={<ScheduledCalls />} />
            <Route path="/calls/history" element={<CallHistoryPage />} />
            <Route path="/settings/calls" element={<CallSettingsPage />} />

            {/* Notifications */}
            <Route path="/notifications" element={<NotificationHubPage />} />
            <Route path="/settings/notifications" element={<NotificationPreferences />} />
            
            {/* Rooms */}
            <Route path="/rooms" element={<RoomsHub />} />
            <Route path="/room">
              <Route index element={<Navigate to="/rooms" replace />} />
              <Route path=":roomCode" element={<ActiveRoom />} />
            </Route>

            {/* Knowledge Base */}
            <Route path="/knowledge" element={<KnowledgeHubPage />} />

            {/* 404 inside dashboard */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Full-screen meeting/call layout */}
          <Route element={<MeetingLayout />}>
            <Route path="/calls/incoming" element={<IncomingCallPage />} />
            <Route path="/calls/:callId" element={<CallScreenPage />} />
            <Route path="/whiteboard" element={<WhiteboardPage />} />
            <Route path="/whiteboard/:whiteboardId" element={<WhiteboardPage />} />
          </Route>

          <Route element={<WorkspaceLayout />}>
            <Route path="/w/:slug/dashboard" element={<WorkspaceDashboard />} />
            <Route path="/w/:slug/create" element={<CreateWorkspace />} />
            <Route path="/w/:slug/settings" element={<WorkspaceSettings />} />
            <Route path="/w/:slug/invite" element={<InviteMembers />} />
          </Route>
        </Route>

        {/* Global fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}