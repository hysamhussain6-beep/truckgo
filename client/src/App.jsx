import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import Spinner from './components/Spinner';

import Landing from './pages/Landing';
import Login from './pages/Login';

const SignupCustomer = lazy(() => import('./pages/SignupCustomer'));
const SignupDriver = lazy(() => import('./pages/SignupDriver'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const NewBooking = lazy(() => import('./pages/NewBooking'));
const BookingDetail = lazy(() => import('./pages/BookingDetail'));
const DriverDashboard = lazy(() => import('./pages/DriverDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignupCustomer />} />
              <Route path="/drive" element={<SignupDriver />} />

              <Route
                path="/app"
                element={
                  <ProtectedRoute role="customer">
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/app/new"
                element={
                  <ProtectedRoute role="customer">
                    <NewBooking />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings/:id"
                element={
                  <ProtectedRoute>
                    <BookingDetail />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/driver"
                element={
                  <ProtectedRoute role="driver">
                    <DriverDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <footer className="border-t border-ink-100 py-6 text-center text-xs text-ink-400">
        TruckGo demo &middot; not a real hauling service &middot; built for demonstration purposes
      </footer>
    </div>
  );
}
