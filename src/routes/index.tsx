import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import RecruiterDashboard from '../pages/recruiter/Dashboard';
import CandidateDashboard from '../pages/candidate/Dashboard';
import CreateJob from '../pages/recruiter/CreateJob';
import CreateAssessment from '../pages/recruiter/CreateAssessment';
import AssessmentDetails from '../pages/recruiter/AssessmentDetails';
import TakeAssessment from '../pages/candidate/TakeAssessment';
import AssessmentResult from '../pages/candidate/AssessmentResult';
import ResultsView from '../pages/recruiter/ResultsView';
import Analytics from '../pages/recruiter/Analytics';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
import Profile from '../pages/Profile';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPassword />,
  },
  {
    path: '/reset-password',
    element: <ResetPassword />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Navigate to="/dashboard" replace />
      </ProtectedRoute>
    ),
  },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <Navigate to="/dashboard/recruiter" replace />
      </ProtectedRoute>
    ),
  },
  {
    path: '/dashboard/recruiter',
    element: (
      <ProtectedRoute allowedRoles={['recruiter']}>
        <RecruiterDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/dashboard/candidate',
    element: (
      <ProtectedRoute allowedRoles={['candidate']}>
        <CandidateDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: '/jobs/create',
    element: (
      <ProtectedRoute allowedRoles={['recruiter']}>
        <CreateJob />
      </ProtectedRoute>
    ),
  },
  {
    path: '/assessments/create',
    element: (
      <ProtectedRoute allowedRoles={['recruiter']}>
        <CreateAssessment />
      </ProtectedRoute>
    ),
  },
  {
    path: '/assessments/:id',
    element: (
      <ProtectedRoute allowedRoles={['recruiter']}>
        <AssessmentDetails />
      </ProtectedRoute>
    ),
  },
  {
    path: '/assessments/:id/results',
    element: (
      <ProtectedRoute allowedRoles={['recruiter']}>
        <ResultsView />
      </ProtectedRoute>
    ),
  },
  {
    path: '/analytics/assessment/:id',
    element: (
      <ProtectedRoute allowedRoles={['recruiter']}>
        <Analytics />
      </ProtectedRoute>
    ),
  },
  {
    path: '/profile',
    element: (
      <ProtectedRoute>
        <Profile />
      </ProtectedRoute>
    ),
  },
  {
    path: '/assessment/:token',
    element: (
      <ProtectedRoute allowedRoles={['candidate']}>
        <TakeAssessment />
      </ProtectedRoute>
    ),
  },
  {
    path: '/submissions/:id/result',
    element: (
      <ProtectedRoute allowedRoles={['candidate']}>
        <AssessmentResult />
      </ProtectedRoute>
    ),
  },
]);
