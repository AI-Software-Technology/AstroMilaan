import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AstrologyAuthProvider, useAstrologyAuth } from './context/AstrologyAuthContext';
import { BirthProfilesProvider } from './context/BirthProfilesContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { ToastContainer } from './components/common/ToastContainer';

// Opening Section Selector
import { OpeningExperience } from './components/landing/OpeningExperience';

// Matrimonial Views & Modals
import { MatrimonialHome } from './components/matrimonial/MatrimonialHome';
import { MatchesView } from './components/matrimonial/MatchesView';
import { RequestsView } from './components/matrimonial/RequestsView';
import { ShortlistView } from './components/matrimonial/ShortlistView';
import { ProfileDetailModal } from './components/matrimonial/ProfileDetailModal';
import { EditProfileModal } from './components/matrimonial/EditProfileModal';
import { VerificationModal } from './components/matrimonial/VerificationModal';
import { MembershipModal } from './components/matrimonial/MembershipModal';
import { CallingPackageModal } from './components/matrimonial/CallingPackageModal';
import { PartnerChatModal } from './components/matrimonial/PartnerChatModal';
import { PartnerCallModal } from './components/matrimonial/PartnerCallModal';
import { IncomingCallModal } from './components/matrimonial/IncomingCallModal';
import { MatrimonialChatsView } from './components/matrimonial/MatrimonialChatsView';
import { GiftsStore } from './components/store/GiftsStore';
import { CartDrawer } from './components/store/CartDrawer';
import { CheckoutModal } from './components/store/CheckoutModal';
import { MyAccountView } from './components/account/MyAccountView';

// Astrology Views & Modals
import { AstrologyHome } from './components/astrology/AstrologyHome';
import { HoroscopeView } from './components/astrology/HoroscopeView';
import { AstrologyComingSoonView } from './components/astrology/AstrologyComingSoonView';
import { AstrologyGamesView } from './components/astrology/AstrologyGamesView';
import { LoveCompatibilityView } from './components/astrology/LoveCompatibilityView';
import { AstrologerDirectory } from './components/astrology/AstrologerDirectory';
import { AstrologerChatsView } from './components/astrology/AstrologerChatsView';
import { AstrologyLiveView } from './components/astrology/AstrologyLiveView';
import { FreeKundliView } from './components/astrology/FreeKundliView';
import { KundliMatchingView } from './components/astrology/KundliMatchingView';
import { TodayPanchangView } from './components/astrology/panchang/TodayPanchangView';
import { ChoghadiyaView } from './components/astrology/panchang/ChoghadiyaView';
import { RahuKaalView } from './components/astrology/panchang/RahuKaalView';
import { TodayTithiView } from './components/astrology/panchang/TodayTithiView';
import { TodayVaarView } from './components/astrology/panchang/TodayVaarView';
import { ShubhMuhuratView } from './components/astrology/panchang/ShubhMuhuratView';
import { NumerologyView } from './components/astrology/numerology/NumerologyView';
import { CalculatorHubView } from './components/astrology/calculators/CalculatorHubView';
import { BirthProfileManagerModal } from './components/astrology/calculators/BirthProfileManagerModal';
import { getCalculatorMetaBySlug } from './data/calculators';
import { ZodiacCompatibilityModule } from './components/astrology/compatibility/ZodiacCompatibilityModule';
import { TarotModule } from './components/astrology/tarot/TarotModule';
import { AstrologyStore } from './components/store/AstrologyStore';
import { AstrologyCustomerDashboard } from './components/account/AstrologyCustomerDashboard';
import { AstrologyAuthModal } from './components/astrology/AstrologyAuthModal';
import { AstrologyAuthGate } from './components/astrology/AstrologyAuthGate';
import { CustomerProfileModal } from './components/account/CustomerProfileModal';
import { AstrologerDetailModal } from './components/astrology/AstrologerDetailModal';
import { AstrologerProfilePage } from './components/astrology/AstrologerProfilePage';
import { LowWalletBalanceModal } from './components/astrology/LowWalletBalanceModal';
import { BookAstrologySessionModal } from './components/astrology/BookAstrologySessionModal';
import { AstroChatModal } from './components/astrology/AstroChatModal';
import { AstroVideoModal } from './components/astrology/AstroVideoModal';
import { LiveRoomModal } from './components/astrology/LiveRoomModal';
import { AstroCartDrawer } from './components/store/AstroCartDrawer';
import { AstroCheckoutModal } from './components/store/AstroCheckoutModal';

// Dedicated Astrologer Portal App
import { AstrologerPortalApp } from './components/astrologer-portal/AstrologerPortalApp';

// Dedicated Admin Panel Application
import { AdminApp } from './components/admin/AdminApp';

// Shared & Auth
import { ProductDetailModal } from './components/store/ProductDetailModal';
import { ReelModal } from './components/common/ReelModal';
import { AuthModal } from './components/common/AuthModal';
import { AuthGate } from './components/common/AuthGate';
import { RouteSeoManager } from './components/common/RouteSeoManager';

const MainContent: React.FC = () => {
  const {
    currentTab,
    setCurrentTab,
    setIsVerificationModalOpen,
    isAuthenticated,
    hasServerCustomerSession,
    isCustomerSessionHydrating,
    activeAstroSubPage,
    horoscopeRoute,
    compatibilityRoute,
    tarotRoute,
    activeGameSlug,
    selectedAstrologer,
    setSelectedAstrologer,
  } = useApp();

  const {
    isAuthenticated: isAstroCustomerAuthenticated,
    isHydrating: isAstroCustomerHydrating,
  } = useAstrologyAuth();

  // If user navigated to verification from navbar, open modal or render account verification
  React.useEffect(() => {
    if (currentTab === 'verification' && isAuthenticated) {
      setIsVerificationModalOpen(true);
    }
  }, [currentTab, isAuthenticated, setIsVerificationModalOpen]);

  // Dedicated Full Astrologer Profile Page View (preserving all routes & actions)
  if (selectedAstrologer) {
    return (
      <main className="min-h-[calc(100vh-140px)]">
        <AstrologerProfilePage
          astrologer={selectedAstrologer}
          onBack={() => setSelectedAstrologer(null)}
        />
      </main>
    );
  }

  // Protected Matrimonial Tab Guard
  const isProtectedMatrimonialTab = 
    currentTab === 'matches' || 
    currentTab === 'requests' || 
    currentTab === 'shortlist' || 
    currentTab === 'matrimonial_chats' || 
    currentTab === 'account' || 
    currentTab === 'verification';

  // Protected Astrology Tab Guard
  const isProtectedAstrologyTab = 
    currentTab === 'astrology_chats' || 
    currentTab === 'my_consultations' || 
    currentTab === 'astro_account';

  if (!isAuthenticated && isProtectedMatrimonialTab) {
    const tabLabels: Record<string, string> = {
      matches: 'Discover Matches Directory',
      requests: 'Partner Requests & Connections',
      shortlist: 'Saved Shortlist',
      matrimonial_chats: 'Private Matrimonial Chats',
      account: 'Customer Account Profile',
      verification: 'Identity Verification Journey'
    };
    return <AuthGate targetTabName={tabLabels[currentTab] || 'Protected Member Area'} isAstrologySection={false} />;
  }

  if (isProtectedAstrologyTab && isAstroCustomerHydrating && !isAstroCustomerAuthenticated) {
    return (
      <main
        className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-20"
        data-testid="astrology-session-loading"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#E7D4B5] border-t-[#6B2B12] animate-spin" />
          <p className="text-sm font-medium text-[#5C3D28]">Verifying your Astrology session...</p>
        </div>
      </main>
    );
  }

  if (!isAstroCustomerAuthenticated && !isAstroCustomerHydrating && isProtectedAstrologyTab) {
    const tabLabels: Record<string, string> = {
      astrology_chats: 'Astrologer Consultations & Chat',
      my_consultations: 'My Consultations',
      astro_account: 'My Astrology Customer Account'
    };
    return <AstrologyAuthGate sectionTitle={tabLabels[currentTab] || 'Protected Astrology Area'} />;
  }

  return (
    <main className="min-h-[calc(100vh-140px)]">
      {/* 1. Landing Choice Screen */}
      {currentTab === 'landing' && <OpeningExperience />}

      {/* 2. Matrimonial Views */}
      {currentTab === 'matrimonial' && <MatrimonialHome />}
      {currentTab === 'matches' && <MatchesView />}
      {currentTab === 'requests' && <RequestsView />}
      {currentTab === 'shortlist' && <ShortlistView />}
      {currentTab === 'matrimonial_chats' && <MatrimonialChatsView />}
      {currentTab === 'gifts' && <GiftsStore />}
      {(currentTab === 'account' || currentTab === 'verification') && <MyAccountView />}

      {/* 3. Astrology Views */}
      {(currentTab === 'astrology' || currentTab === 'astro_home') && (
        tarotRoute.isActive ? (
          <TarotModule />
        ) : compatibilityRoute.isActive ? (
          <ZodiacCompatibilityModule />
        ) : horoscopeRoute.isActive ? (
          <HoroscopeView />
        ) : activeAstroSubPage?.slug === 'free-kundli' ? (
          <FreeKundliView />
        ) : activeAstroSubPage?.slug === 'kundli-matching' ? (
          <KundliMatchingView />
        ) : activeAstroSubPage?.slug === 'today-panchang' ? (
          <TodayPanchangView />
        ) : activeAstroSubPage?.slug === 'choghadiya' ? (
          <ChoghadiyaView />
        ) : activeAstroSubPage?.slug === 'rahu-kaal' ? (
          <RahuKaalView />
        ) : activeAstroSubPage?.slug === 'today-tithi' ? (
          <TodayTithiView />
        ) : activeAstroSubPage?.slug === 'today-vaar' ? (
          <TodayVaarView />
        ) : activeAstroSubPage?.slug === 'shubh-muhurat' ? (
          <ShubhMuhuratView />
        ) : activeAstroSubPage?.slug === 'numerology' ? (
          <NumerologyView />
        ) : activeAstroSubPage && getCalculatorMetaBySlug(activeAstroSubPage.slug) ? (
          <CalculatorHubView slug={activeAstroSubPage.slug} />
        ) : activeAstroSubPage ? (
          <AstrologyComingSoonView item={activeAstroSubPage} />
        ) : (
          <AstrologyHome />
        )
      )}
      {currentTab === 'astrologers' && <AstrologerDirectory />}
      {currentTab === 'games' && (
        activeGameSlug === 'love-compatibility' ? (
          <LoveCompatibilityView />
        ) : (
          <AstrologyGamesView />
        )
      )}
      {currentTab === 'astrology_chats' && <AstrologerChatsView />}
      {currentTab === 'live_sessions' && <AstrologyLiveView />}
      {currentTab === 'astro_store' && <AstrologyStore />}
      {(currentTab === 'my_consultations' || currentTab === 'astro_account') && <AstrologyCustomerDashboard />}
    </main>
  );
};

const AppShell: React.FC = () => {
  const { astrologerRoute, lowWalletEligibility, closeLowWalletModal } = useApp();
  const [isAdminPath, setIsAdminPath] = React.useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname.startsWith('/admin');
    }
    return false;
  });

  React.useEffect(() => {
    const handleLocationChange = () => {
      setIsAdminPath(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  // 1. Dedicated Standalone Admin Panel Application
  // Prevents any Admin route from falling through to customer navbar/modals/footer
  if (isAdminPath) {
    return (
      <div className="min-h-screen bg-neutral-950 text-white">
        <RouteSeoManager isAdminPath={true} />
        <AdminApp />
        <ToastContainer />
      </div>
    );
  }

  // 2. Dedicated Standalone Astrologer Portal Application
  if (astrologerRoute !== null) {
    return (
      <div className="flex flex-col min-h-screen">
        <RouteSeoManager isAdminPath={false} />
        <AstrologerPortalApp />
        <ToastContainer />
      </div>
    );
  }

  // 3. Customer Website Shell (Matrimonial & Astrology Customer platforms)
  return (
    <div className="flex flex-col min-h-screen">
      <RouteSeoManager isAdminPath={false} />
      <Navbar />
      <MainContent />
      <Footer />

      {/* Matrimonial Modals */}
      <ProfileDetailModal />
      <EditProfileModal />
      <VerificationModal />
      <MembershipModal />
      <CallingPackageModal />
      <PartnerChatModal />
      <PartnerCallModal />
      <IncomingCallModal />
      <CartDrawer />
      <CheckoutModal />

      {/* Astrology Modals */}
      <AstrologerDetailModal />
      <LowWalletBalanceModal
        isOpen={Boolean(lowWalletEligibility)}
        eligibility={lowWalletEligibility}
        onClose={closeLowWalletModal}
      />
      <BookAstrologySessionModal />
      <AstroChatModal />
      <AstroVideoModal />
      <LiveRoomModal />
      <AstroCartDrawer />
      <AstroCheckoutModal />
      <BirthProfileManagerModal />

      {/* Shared Store Modals & Toast */}
      <ProductDetailModal />
      <ReelModal />
      <AuthModal />
      <AstrologyAuthModal />
      <CustomerProfileModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AstrologyAuthProvider>
        <BirthProfilesProvider>
          <AppShell />
        </BirthProfilesProvider>
      </AstrologyAuthProvider>
    </AppProvider>
  );
}
