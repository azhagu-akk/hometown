import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PublicLayout from '../components/layout/PublicLayout.jsx';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import { PageLoader } from '../components/common/UI.jsx';

// Lazy-loaded routes for optimal initial bundle size
const LandingPage = lazy(() => import('../pages/public/LandingPage.jsx'));
const AboutPage = lazy(() => import('../pages/public/InfoPages.jsx').then((m) => ({ default: m.AboutPage })));
const HowItWorksPage = lazy(() => import('../pages/public/InfoPages.jsx').then((m) => ({ default: m.HowItWorksPage })));
const PrivacyPage = lazy(() => import('../pages/public/InfoPages.jsx').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('../pages/public/InfoPages.jsx').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = lazy(() => import('../pages/public/InfoPages.jsx').then((m) => ({ default: m.NotFoundPage })));

const LoginPage = lazy(() => import('../pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage.jsx'));
const VerifyEmailPage = lazy(() => import('../pages/auth/VerifyEmailPage.jsx'));

const DashboardOverview = lazy(() => import('../pages/user/DashboardOverview.jsx'));
const HomeFeedPage = lazy(() => import('../pages/user/HomeFeedPage.jsx'));
const SavedPostsPage = lazy(() => import('../pages/user/SavedPostsPage.jsx'));
const NotificationsPage = lazy(() => import('../pages/user/NotificationsPage.jsx'));
const ProfilePage = lazy(() => import('../pages/user/ProfilePage.jsx'));
const SettingsPage = lazy(() => import('../pages/user/SettingsPage.jsx'));
const MyEventsPage = lazy(() => import('../pages/user/MyEventsPage.jsx'));

const DiscoverCommunitiesPage = lazy(() => import('../pages/community/DiscoverCommunitiesPage.jsx'));
const MyCommunitiesPage = lazy(() => import('../pages/community/MyCommunitiesPage.jsx'));
const CreateCommunityPage = lazy(() => import('../pages/community/CreateCommunityPage.jsx'));
const CommunityDetailsPage = lazy(() => import('../pages/community/CommunityDetailsPage.jsx'));
const CommunityAdminDashboard = lazy(() => import('../pages/community/CommunityAdminDashboard.jsx'));
const ExploreEventsPage = lazy(() => import('../pages/community/ExploreEventsPage.jsx'));
const EventDetailsPage = lazy(() => import('../pages/community/EventDetailsPage.jsx'));
const CreateEventPage = lazy(() => import('../pages/community/CreateEventPage.jsx'));
const GlobalSearchPage = lazy(() => import('../pages/community/GlobalSearchPage.jsx'));

const ModeratorDashboard = lazy(() => import('../pages/moderator/ModeratorDashboard.jsx'));
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard.jsx'));

function ProtectedRoute({ children }) {
  const { isAuthenticated, initialized } = useSelector((state) => state.auth);
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function RoleRoute({ roles, children }) {
  const { user, isAuthenticated, initialized } = useSelector((state) => state.auth);
  if (!initialized) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!roles.includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function AdaptiveLayout() {
  const { isAuthenticated } = useSelector((state) => state.auth);
  return isAuthenticated ? <DashboardLayout /> : <PublicLayout />;
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search]);
  return null;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ScrollToTop />
      <Routes>
        {/* Auth pages */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Public pages */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
        </Route>

        {/* Hybrid public/auth discovery pages */}
        <Route element={<AdaptiveLayout />}>
          <Route path="/discover" element={<DiscoverCommunitiesPage />} />
          <Route path="/communities/:slug" element={<CommunityDetailsPage />} />
          <Route path="/events" element={<ExploreEventsPage />} />
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/search" element={<GlobalSearchPage />} />
        </Route>

        {/* Authenticated user routes */}
        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardOverview />} />
          <Route path="/feed" element={<HomeFeedPage />} />
          <Route path="/my-communities" element={<MyCommunitiesPage />} />
          <Route path="/communities/new" element={<CreateCommunityPage />} />
          <Route path="/communities/:slug/manage" element={<CommunityAdminDashboard />} />
          <Route path="/events/new" element={<CreateEventPage />} />
          <Route path="/my-events" element={<MyEventsPage />} />
          <Route path="/saved" element={<SavedPostsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />

          <Route
            path="/moderator"
            element={
              <RoleRoute roles={['MODERATOR', 'COMMUNITY_ADMIN', 'SUPER_ADMIN']}>
                <ModeratorDashboard />
              </RoleRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <RoleRoute roles={['SUPER_ADMIN']}>
                <AdminDashboard />
              </RoleRoute>
            }
          />
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
