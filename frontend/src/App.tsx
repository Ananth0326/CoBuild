import { BrowserRouter, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import DashboardPage from './pages/DashboardPage'
import ProjectsPage from './pages/ProjectsPage'
import CandidatesPage from './pages/CandidatesPage'
import ProfilePage from './pages/ProfilePage'
import MyApplicationsPage from './pages/MyApplicationsPage'
import ProjectWorkspacePage from './pages/ProjectWorkspacePage'
import AuthCallback from './pages/AuthCallback'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path='/' element={<LandingPage />} />
        <Route path='/auth/callback' element={<AuthCallback />} />
        <Route
          path='/dashboard'
          element={<ProtectedRoute><DashboardPage /></ProtectedRoute>}
        />
        <Route
          path='/projects'
          element={<ProtectedRoute><ProjectsPage /></ProtectedRoute>}
        />
        <Route
          path='/candidates'
          element={<ProtectedRoute><CandidatesPage /></ProtectedRoute>}
        />
        <Route
          path='/applications'
          element={<ProtectedRoute><MyApplicationsPage /></ProtectedRoute>}
        />
        <Route
          path='/profile'
          element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}
        />
        <Route
          path='/workspace/:projectId'
          element={<ProtectedRoute><ProjectWorkspacePage /></ProtectedRoute>}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
