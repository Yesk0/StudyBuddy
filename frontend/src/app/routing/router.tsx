import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { ROUTES } from '@/shared/config'
import { PageLoader } from '@/shared/ui'
import { AppLayout } from './AppLayout'
import { GuestOnly, RequireAuth, RequireProfile, RequireVerified, UnverifiedOnly } from './guards'

/**
 * Loads a page in its own chunk the first time its route is opened, so the first visit downloads
 * only the shell and the page in view instead of the whole app.
 */
function page<M>(load: () => Promise<M>, pick: (module: M) => ComponentType) {
  return async () => ({ Component: pick(await load()) })
}

const auth = () => import('@/pages/auth')
const forum = () => import('@/pages/forum')
const groups = () => import('@/pages/groups')
const profileSetup = () => import('@/pages/profile-setup')

export const router = createBrowserRouter([
  {
    // Shown while the chunk of the first page loads.
    hydrateFallbackElement: <PageLoader />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: ROUTES.login, lazy: page(auth, (m) => m.LoginPage) },
          { path: ROUTES.register, lazy: page(auth, (m) => m.RegisterPage) },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <UnverifiedOnly />,
            children: [
              {
                path: ROUTES.verify,
                lazy: page(() => import('@/pages/verify-email'), (m) => m.VerifyEmailPage),
              },
            ],
          },
          {
            element: <RequireVerified />,
            children: [
              { path: ROUTES.onboarding, lazy: page(profileSetup, (m) => m.ProfileSetupPage) },
              {
                element: <RequireProfile />,
                children: [
                  { path: ROUTES.profileEdit, lazy: page(profileSetup, (m) => m.ProfileEditPage) },
                  {
                    element: <AppLayout />,
                    children: [
                      {
                        index: true,
                        lazy: page(() => import('@/pages/dashboard'), (m) => m.DashboardPage),
                      },
                      {
                        path: ROUTES.matches,
                        lazy: page(() => import('@/pages/matches'), (m) => m.MatchesPage),
                      },
                      {
                        path: ROUTES.requests,
                        lazy: page(() => import('@/pages/requests'), (m) => m.RequestsPage),
                      },
                      {
                        path: `${ROUTES.chats}/:connectionId?`,
                        lazy: page(() => import('@/pages/chats'), (m) => m.ChatsPage),
                      },
                      { path: ROUTES.groups, lazy: page(groups, (m) => m.GroupsPage) },
                      { path: `${ROUTES.groups}/:groupId`, lazy: page(groups, (m) => m.GroupPage) },
                      { path: ROUTES.forum, lazy: page(forum, (m) => m.ForumPage) },
                      { path: `${ROUTES.forum}/:postId`, lazy: page(forum, (m) => m.ForumPostPage) },
                      {
                        path: ROUTES.sessions,
                        lazy: page(() => import('@/pages/sessions'), (m) => m.SessionsPage),
                      },
                      {
                        path: ROUTES.profile,
                        lazy: page(() => import('@/pages/profile'), (m) => m.ProfilePage),
                      },
                      {
                        path: ROUTES.student(':userId'),
                        lazy: page(() => import('@/pages/student'), (m) => m.StudentPage),
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to={ROUTES.dashboard} replace /> },
    ],
  },
])
