import React from 'react';
import { useApp } from '../../context/AppContext';
import { AstrologerRoute } from '../../types';

// Portal Views
import { AstrologerPortalLayout } from './AstrologerPortalLayout';
import { AstrologerLoginView } from './AstrologerLoginView';
import { AstrologerApplyView } from './AstrologerApplyView';
import { AstrologerPendingView } from './AstrologerPendingView';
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

export const AstrologerPortalApp: React.FC = () => {
  const {
    astrologerRoute,
    isAstrologerAuthenticated,
    currentAstrologer
  } = useApp();

  // 1. Explicit Public Portal Routes
  if (astrologerRoute === '/astrologer/login') {
    return <AstrologerLoginView />;
  }

  if (astrologerRoute === '/astrologer/apply') {
    return <AstrologerApplyView />;
  }

  // 2. Protected Route Guard: If not authenticated, force login view
  if (!isAstrologerAuthenticated) {
    return <AstrologerLoginView />;
  }

  // 3. Pending Application Guard: If authenticated but status is pending_review
  if (currentAstrologer.status === 'pending_review') {
    return <AstrologerPendingView />;
  }

  // 4. Approved Astrologer: Render dedicated portal layout and routes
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
