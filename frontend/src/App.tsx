import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { RefreshProvider } from './context/RefreshContext';
import ProtectedRoute from './components/ProtectedRoute';
import ConditionalBackgroundLayout from './components/ConditionalBackgroundLayout';

// Pages
import AuthPage from './components/ui/animated-characters-login-page';
import Dashboard from './pages/Dashboard';
import BookResource from './pages/BookResource';
import EquipmentLending from './pages/EquipmentLending';
import MyRequests from './pages/MyRequests';
import AdminPanel from './pages/AdminPanel';
import Analytics from './pages/Analytics';
import MyRatings from './pages/MyRatings';
import NotificationSettings from './pages/NotificationSettings';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RefreshProvider>
        <Router>
        <Toaster 
          position="bottom-right" 
          toastOptions={{
            style: {
              background: '#0f172a',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              fontSize: '14px',
            },
          }}
        />
        <Routes>
          {/* Public auth page at root */}
          <Route path="/" element={<AuthPage />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          
          {/* Protected App Routes with ConditionalBackgroundLayout */}
          <Route element={<ConditionalBackgroundLayout />}>
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/book-resource" element={
              <ProtectedRoute>
                <BookResource />
              </ProtectedRoute>
            } />
            <Route path="/equipment-lending" element={
              <ProtectedRoute>
                <EquipmentLending />
              </ProtectedRoute>
            } />
            <Route path="/my-requests" element={
              <ProtectedRoute>
                <MyRequests />
              </ProtectedRoute>
            } />
            <Route path="/my-ratings" element={
              <ProtectedRoute>
                <MyRatings />
              </ProtectedRoute>
            } />
            <Route path="/notifications" element={
              <ProtectedRoute>
                <NotificationSettings />
              </ProtectedRoute>
            } />
            
            {/* Admin Only Routes */}
            <Route path="/admin" element={
              <ProtectedRoute adminOnly>
                <AdminPanel />
              </ProtectedRoute>
            } />
            <Route path="/analytics" element={
              <ProtectedRoute adminOnly>
                <Analytics />
              </ProtectedRoute>
            } />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Router>
        </RefreshProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
