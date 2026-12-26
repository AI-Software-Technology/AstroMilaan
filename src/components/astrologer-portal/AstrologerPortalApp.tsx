import React from 'react';
import { useApp } from '../../context/AppContext';
import { AstrologerRoute } from '../../types';

// Portal Views
import { AstrologerLiveProvider, useAstrologerLive } from './AstrologerLiveContext';
import { AstrologerPortalLayout } from './AstrologerPortalLayout';
import { AstrologerLoginView } from './AstrologerLoginView';
import { AstrologerApplyView } from './AstrologerApplyView';
import { AstrologerDashboardView } from './AstrologerDashboardView';
import { AstrologerRequestsView } from './AstrologerRequestsView';
import { AstrologerConsultationsView } from './AstrologerConsultationsView';
import { AstrologerChatsView } from './AstrologerChatsView';
import { AstrologerLiveSessionsView } from './AstrologerLiveSessionsView';
import { AstrologerScheduleView } from './AstrologerScheduleView';
import { AstrologerProfileView } from './AstrologerProfileView';
import { AstrologerEarningsView } from './AstrologerEarningsView';
import { AstrologerNotificationsView } from './AstrologerNotificationsView';
import { AstrologerSettingsView } from './AstrologerSettingsView';

const AstrologerPortalRouter: React.FC = () => {
  const { astrologerRoute } = useApp();
  const { isCheckingSession, isAuthenticated, mustChangePassword } = useAstrologerLive();

  // 1. Public Onboarding Application Route
  if (astrologerRoute === '/astrologer/apply') {
    return <AstrologerApplyView />;
  }

  // 2. Public Login Route
  if (astrologerRoute === '/astrologer/login') {
    return <AstrologerLoginView />;
  }

  // 3. Session Restoration Loading State
  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#FAF3E3] flex items-center justify-center p-6">
        <div className="text-center space-y-2 text-xs text-[#6B4A35]">
          <div className="w-7 h-7 mx-auto border-2 border-[#85420E] border-t-transparent rounded-full animate-spin" />
          <p>Verifying Astrologer Portal session...</p>
        </div>
      </div>
    );
  }

  // 4. Protected Route Guard: unauthenticated OR mandatory first-login password change
  if (!isAuthenticated || mustChangePassword) {
    return <AstrologerLoginView />;
  }

  // 5. Authenticated & Approved Astrologer Portal
  const activeRoute: AstrologerRoute = astrologerRoute || '/astrologer/dashboard';

  return (
    <AstrologerPortalLayout activeRoute={activeRoute}>
      {activeRoute === '/astrologer/dashboard' && <AstrologerDashboardView />}
      {activeRoute === '/astrologer/requests' && <AstrologerRequestsView />}
      {activeRoute === '/astrologer/consultations' && <AstrologerConsultationsView />}
      {activeRoute === '/astrologer/chats' && <AstrologerChatsView />}
      {activeRoute === '/astrologer/live-sessions' && <AstrologerLiveSessionsView />}
      {activeRoute === '/astrologer/schedule' && <AstrologerScheduleView />}
      {activeRoute === '/astrologer/profile' && <AstrologerProfileView />}
      {activeRoute === '/astrologer/earnings' && <AstrologerEarningsView />}
      {activeRoute === '/astrologer/notifications' && <AstrologerNotificationsView />}
      {activeRoute === '/astrologer/settings' && <AstrologerSettingsView />}
    </AstrologerPortalLayout>
  );
};

export const AstrologerPortalApp: React.FC = () => (
  <AstrologerLiveProvider>
    <AstrologerPortalRouter />
  </AstrologerLiveProvider>
);
