import React from 'react';
import { X } from 'lucide-react';
import { SafeCircleProvider, useSafeCircle } from './context/SafeCircleContext';
import { LandingPage } from './pages/LandingPage';
import { AuthOnboardingPage } from './pages/AuthOnboardingPage';
import { TalkerDashboardPage } from './pages/TalkerDashboardPage';
import { MoodCheckRequestPage } from './pages/MoodCheckRequestPage';
import { PrivateChatPage } from './pages/PrivateChatPage';
import { ListenerTrainingPage } from './pages/ListenerTrainingPage';
import { ListenerAvailabilityPage } from './pages/ListenerAvailabilityPage';
import { AdminSafetyQueuePage } from './pages/AdminSafetyQueuePage';
import { AdminOperationsPage } from './pages/AdminOperationsPage';

const SafeCircleRouter: React.FC = () => {
  const { route, toasts, dismissToast } = useSafeCircle();

  const renderPage = () => {
    switch (route) {
      case 'landing':
        return <LandingPage />;
      case 'auth':
        return <AuthOnboardingPage />;
      case 'talker-dashboard':
        return <TalkerDashboardPage />;
      case 'mood-request':
        return <MoodCheckRequestPage />;
      case 'private-chat':
        return <PrivateChatPage />;
      case 'listener-training':
        return <ListenerTrainingPage />;
      case 'listener-availability':
        return <ListenerAvailabilityPage />;
      case 'admin-safety':
        return <AdminSafetyQueuePage />;
      case 'admin-operations':
        return <AdminOperationsPage />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <>
      {renderPage()}

      {/* Live Toast Feedback Region */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-lg px-4 py-3 shadow-md border flex items-start justify-between gap-3 ${
                toast.tone === 'error'
                  ? 'bg-light-error-container text-light-on-error-container border-light-error/30'
                  : toast.tone === 'success'
                  ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary/30'
                  : 'bg-light-primary text-light-on-primary border-light-primary-container'
              }`}
            >
              <p className="font-body text-body-md">{toast.text}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 opacity-80 hover:opacity-100 mt-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <SafeCircleProvider>
      <SafeCircleRouter />
    </SafeCircleProvider>
  );
}
