import React, { useEffect, useState } from 'react';
import { useAuth } from './contexts/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { FoodBridgeAssistantDrawer } from './components/FoodBridgeAssistantDrawer';

import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { RoleSelectionPage } from './pages/RoleSelectionPage';
import { DonorDashboardPage } from './pages/DonorDashboardPage';
import { NgoDashboardPage } from './pages/NgoDashboardPage';
import { VolunteerDashboardPage } from './pages/VolunteerDashboardPage';
import { DonationsListPage } from './pages/DonationsListPage';
import { AddDonationPage } from './pages/AddDonationPage';
import { DonationDetailsPage } from './pages/DonationDetailsPage';
import { SmartMatchingPage } from './pages/SmartMatchingPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { RequestManagementPage } from './pages/RequestManagementPage';
import { DonationTrackingPage } from './pages/DonationTrackingPage';
import { ImpactAnalyticsPage } from './pages/ImpactAnalyticsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

import type { AppRoute, DonationListing } from './types';

export default function App() {
  const { authReady, user, profile, isDemoMode, needsRoleSetup, enterDemoMode } = useAuth();

  const [route, setRoute] = useState<AppRoute>('landing');
  const [selectedDonation, setSelectedDonation] = useState<DonationListing | null>(null);
  const [smartMatchDonation, setSmartMatchDonation] = useState<DonationListing | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const isAuthenticated = Boolean((user && !needsRoleSetup) || isDemoMode);

  const getDashboardRouteForRole = (role?: string): AppRoute => {
    if (role === 'ngo') return 'ngo-dashboard';
    if (role === 'volunteer') return 'volunteer-dashboard';
    if (role === 'admin') return 'admin';
    return 'donor-dashboard';
  };

  useEffect(() => {
    if (!authReady) return;
    if (user && needsRoleSetup && route !== 'landing') {
      setRoute('role-select');
    } else if (profile && (route === 'auth' || route === 'role-select')) {
      setRoute(getDashboardRouteForRole(profile.role));
    }
  }, [authReady, user, profile, needsRoleSetup, route]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAF8] flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">Loading FoodBridge...</div>
      </div>
    );
  }

  if (route === 'landing') {
    return (
      <>
        <LandingPage
          isAuthenticated={isAuthenticated}
          onGetStarted={() => setRoute('auth')}
          onEnterDemo={(role) => {
            enterDemoMode(role);
            setRoute(getDashboardRouteForRole(role));
          }}
          onGoToDashboard={() => setRoute(getDashboardRouteForRole(profile?.role))}
        />
        <FoodBridgeAssistantDrawer
          open={assistantOpen}
          onClose={() => setAssistantOpen(false)}
        />
      </>
    );
  }

  if (route === 'auth' || (!user && !isDemoMode)) {
    return (
      <AuthPage
        onBackToLanding={() => setRoute('landing')}
        onAuthenticated={(roleOverride) => {
          if (roleOverride) {
            setRoute(getDashboardRouteForRole(roleOverride));
            return;
          }
          if (needsRoleSetup) {
            setRoute('role-select');
          } else if (profile) {
            setRoute(getDashboardRouteForRole(profile.role));
          }
        }}
      />
    );
  }

  if (route === 'role-select' || needsRoleSetup) {
    return (
      <RoleSelectionPage
        onComplete={(role) => setRoute(getDashboardRouteForRole(role))}
      />
    );
  }

  return (
    <>
      <DashboardLayout
        activeRoute={route}
        onNavigate={setRoute}
        onOpenAssistant={() => setAssistantOpen(true)}
      >
        {route === 'donor-dashboard' && (
          <DonorDashboardPage
            onNavigate={setRoute}
            onSelectDonation={(d) => setSelectedDonation(d)}
          />
        )}

        {route === 'ngo-dashboard' && (
          <NgoDashboardPage
            onNavigate={setRoute}
            onSelectDonation={(d) => setSelectedDonation(d)}
          />
        )}

        {route === 'volunteer-dashboard' && <VolunteerDashboardPage />}

        {route === 'donations' && (
          <DonationsListPage
            onNavigate={setRoute}
            onSelectDonation={(d) => setSelectedDonation(d)}
          />
        )}

        {route === 'add-donation' && (
          <AddDonationPage
            onNavigate={setRoute}
            onDonationCreated={(d) => setSelectedDonation(d)}
          />
        )}

        {route === 'donation-details' && (
          <DonationDetailsPage
            donation={selectedDonation}
            onNavigate={setRoute}
            onOpenSmartMatch={(d) => {
              setSmartMatchDonation(d);
              setRoute('smart-matching');
            }}
          />
        )}

        {route === 'smart-matching' && (
          <SmartMatchingPage initialDonation={smartMatchDonation} />
        )}

        {route === 'live-map' && (
          <LiveMapPage
            onNavigate={setRoute}
            onSelectDonation={(d) => setSelectedDonation(d)}
          />
        )}

        {route === 'requests' && <RequestManagementPage onNavigate={setRoute} />}

        {route === 'tracking' && (
          <DonationTrackingPage
            onNavigate={setRoute}
            onSelectDonation={(d) => setSelectedDonation(d)}
          />
        )}

        {route === 'analytics' && <ImpactAnalyticsPage />}

        {route === 'profile' && <ProfilePage />}

        {route === 'admin' && <AdminDashboardPage />}
      </DashboardLayout>

      <FoodBridgeAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </>
  );
}
