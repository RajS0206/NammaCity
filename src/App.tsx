import { useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CivicProvider, useCivic } from './context/CivicContext'
import { CivicFeedPage } from './pages/CivicFeedPage'
import { CreateProposalPage } from './pages/CreateProposalPage'
import { LoginPage } from './pages/LoginPage'
import { MessagesPage } from './pages/MessagesPage'
import { NGOPortalPage } from './pages/NGOPortalPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { PostsPage } from './pages/PostsPage'
import { ProfilePage } from './pages/ProfilePage'
import { ProposalDetailsPage } from './pages/ProposalDetailsPage'

function ScrollToTop() {
  const { pathname, state } = useLocation()
  const navigationType = useNavigationType()
  useEffect(() => {
    const navState = state as { restoreFeedPosition?: boolean } | null
    if (
      pathname === '/feed' &&
      (navigationType === 'POP' || navState?.restoreFeedPosition)
    ) {
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, navigationType, state])
  return null
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { state } = useCivic()
  if (!state.isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function AppRoutes() {
  const { state } = useCivic()
  const homePath = state.currentRole === 'ngo' ? '/ngo' : '/feed'

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={state.isAuthenticated ? homePath : '/login'} replace />}
      />
      <Route
        path="/login"
        element={state.isAuthenticated ? <Navigate to={homePath} replace /> : <LoginPage />}
      />
      <Route
        path="/feed"
        element={
          <RequireAuth>
            <CivicFeedPage />
          </RequireAuth>
        }
      />
      <Route
        path="/posts"
        element={
          <RequireAuth>
            <PostsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/add-post"
        element={
          <RequireAuth>
            <Navigate to="/posts?tab=add" replace />
          </RequireAuth>
        }
      />
      <Route
        path="/create"
        element={
          <RequireAuth>
            <CreateProposalPage />
          </RequireAuth>
        }
      />
      <Route
        path="/proposals/:id"
        element={
          <RequireAuth>
            <ProposalDetailsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/ngo"
        element={
          <RequireAuth>
            <NGOPortalPage />
          </RequireAuth>
        }
      />
      <Route
        path="/messages"
        element={
          <RequireAuth>
            <MessagesPage />
          </RequireAuth>
        }
      />
      <Route
        path="/notifications"
        element={
          <RequireAuth>
            <NotificationsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/profile"
        element={
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        }
      />
      <Route
        path="/profile/:userId"
        element={
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export function App() {
  return (
    <CivicProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Layout>
          <AppRoutes />
        </Layout>
      </BrowserRouter>
    </CivicProvider>
  )
}

export default App
