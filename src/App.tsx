import React from 'react';
import { X } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';
import { DashboardLayout } from './components/DashboardLayout';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { AssessmentPage } from './pages/AssessmentPage';
import {
  AboutPage,
  TrainersPage,
  ExamInfoPage,
  ContactPage,
  VerifyCertificatePage,
} from './pages/InfoPages';
import { LoginPage, RegisterPage, OnboardingPage } from './pages/AuthPages';
import {
  DashboardHomeTab,
  MyCoursesTab,
  LessonPlayerTab,
  DailyPlannerTab,
  ProfileTab,
} from './pages/DashboardCore';
import { PracticeLabTab } from './pages/PracticeLabTab';
import { MockExamTab } from './pages/MockExamTab';
import { CertificatesTab } from './pages/CertificatesTab';
import { TrainerWorkspacePage } from './pages/TrainerWorkspacePage';
import { AdminWorkspacePage } from './pages/AdminWorkspacePage';
import { AchievementCelebration } from './components/AchievementCelebration';

const RouterView: React.FC = () => {
  const {
    route,
    toast,
    dismissToast,
    achievement,
    dismissAchievement,
    authReady,
    firebaseUser,
  } = useApp();

  const renderContent = () => {
    if (route.view === 'trainer-workspace') return <TrainerWorkspacePage />;
    if (route.view === 'admin-workspace') return <AdminWorkspacePage />;

    if (route.view === 'dashboard') {
      if (authReady && !firebaseUser && route.tab !== 'player') {
        return (
          <PublicLayout>
            <LoginPage />
          </PublicLayout>
        );
      }
      return (
        <DashboardLayout activeTab={route.tab}>
          {route.tab === 'home' && <DashboardHomeTab />}
          {route.tab === 'courses' && <MyCoursesTab />}
          {route.tab === 'player' && (
            <LessonPlayerTab courseId={route.courseId} lessonId={route.lessonId} />
          )}
          {route.tab === 'planner' && <DailyPlannerTab />}
          {route.tab === 'practice' && <PracticeLabTab initialModule={route.practiceModule} />}
          {route.tab === 'exams' && <MockExamTab />}
          {route.tab === 'certificates' && <CertificatesTab />}
          {route.tab === 'profile' && <ProfileTab />}
        </DashboardLayout>
      );
    }

    return (
      <PublicLayout>
        {route.view === 'home' && <HomePage />}
        {route.view === 'about' && <AboutPage />}
        {route.view === 'courses' && <CoursesPage />}
        {route.view === 'course-detail' && <CourseDetailPage courseId={route.courseId} />}
        {route.view === 'trainers' && <TrainersPage />}
        {route.view === 'assessment' && <AssessmentPage />}
        {route.view === 'ielts-info' && <ExamInfoPage exam="IELTS" />}
        {route.view === 'pte-info' && <ExamInfoPage exam="PTE" />}
        {route.view === 'contact' && <ContactPage />}
        {route.view === 'login' && <LoginPage />}
        {route.view === 'register' && <RegisterPage />}
        {route.view === 'onboarding' && <OnboardingPage />}
        {route.view === 'verify-cert' && <VerifyCertificatePage initialCertId={route.certId} />}
      </PublicLayout>
    );
  };

  return (
    <>
      {renderContent()}
      <AchievementCelebration achievement={achievement} onClose={dismissAchievement} />
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 max-w-sm rounded-xl border border-[#E7E3EC] bg-white shadow-lg px-4 py-3 flex items-start gap-3">
          <span
            className={`mt-1 h-2 w-2 rounded-full shrink-0 ${
              toast.tone === 'success'
                ? 'bg-emerald-600'
                : toast.tone === 'error'
                ? 'bg-red-600'
                : 'bg-[#520380]'
            }`}
          />
          <p className="text-sm text-[#1C1524] flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={dismissToast}
            className="text-[#5C5366] hover:text-[#1C1524]"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <RouterView />
      </AppProvider>
    </ErrorBoundary>
  );
}
