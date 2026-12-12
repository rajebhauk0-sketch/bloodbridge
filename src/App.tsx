import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { FindDonorsPage } from './pages/FindDonorsPage';
import { RegisterDonorPage } from './pages/RegisterDonorPage';
import { EmergencyRequestPage } from './pages/EmergencyRequestPage';
import { PredictorPage } from './pages/PredictorPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AboutPage } from './pages/AboutPage';
import { BloodCampsPage } from './pages/BloodCampsPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage } from './pages/FaqPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SplashScreen } from './components/SplashScreen';
import { BloodCamp, BloodGroup, DonorPublic, EmergencyRequest, PageRoute } from './types/bloodbridge';
import {
  subscribePublicBloodCamps,
  subscribePublicDonors,
  subscribePublicEmergencies,
  subscribePublicStats,
} from './lib/firestoreService';

function BloodBridgeShell() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [presetBloodGroup, setPresetBloodGroup] = useState<BloodGroup | ''>('');
  const [donors, setDonors] = useState<DonorPublic[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);
  const [camps, setCamps] = useState<BloodCamp[]>([]);
  const [totalConnections, setTotalConnections] = useState<number>(0);
  const [loadingData, setLoadingData] = useState<boolean>(true);

  useEffect(() => {
    let donorsLoaded = false;
    let emergenciesLoaded = false;

    const markLoaded = () => {
      if (donorsLoaded && emergenciesLoaded) {
        setLoadingData(false);
      }
    };

    const unsubDonors = subscribePublicDonors(
      (rows) => {
        setDonors(rows);
        donorsLoaded = true;
        markLoaded();
      },
      () => {
        donorsLoaded = true;
        markLoaded();
      }
    );

    const unsubEmergencies = subscribePublicEmergencies(
      (rows) => {
        setEmergencies(rows);
        emergenciesLoaded = true;
        markLoaded();
      },
      () => {
        emergenciesLoaded = true;
        markLoaded();
      }
    );

    const unsubCamps = subscribePublicBloodCamps(
      (rows) => {
        setCamps(rows);
      },
      () => {}
    );

    const unsubStats = subscribePublicStats((stats) => {
      setTotalConnections(stats.totalConnections || 0);
    });

    return () => {
      unsubDonors();
      unsubEmergencies();
      unsubCamps();
      unsubStats();
    };
  }, []);

  const handleNavigate = (page: PageRoute, bloodGroup?: BloodGroup) => {
    if (bloodGroup) {
      setPresetBloodGroup(bloodGroup);
    } else if (page !== 'find-donors') {
      setPresetBloodGroup('');
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return (
          <HomePage
            donors={donors}
            emergencies={emergencies}
            camps={camps}
            totalConnections={totalConnections}
            loadingData={loadingData}
            onNavigate={handleNavigate}
          />
        );
      case 'find-donors':
        return (
          <FindDonorsPage
            donors={donors}
            loading={loadingData}
            initialBloodGroup={presetBloodGroup}
            onNavigate={handleNavigate}
          />
        );
      case 'register-donor':
        return <RegisterDonorPage onNavigate={handleNavigate} />;
      case 'emergency':
        return (
          <EmergencyRequestPage
            emergencies={emergencies}
            loading={loadingData}
            onNavigate={handleNavigate}
          />
        );
      case 'camps':
        return (
          <BloodCampsPage
            camps={camps}
            loading={loadingData}
            onNavigate={handleNavigate}
          />
        );
      case 'predictor':
        return (
          <PredictorPage
            donors={donors}
            emergencies={emergencies}
            onNavigate={handleNavigate}
          />
        );
      case 'dashboard':
        return <UserDashboardPage onNavigate={handleNavigate} />;
      case 'admin':
        return <AdminDashboardPage />;
      case 'about':
        return <AboutPage onNavigate={handleNavigate} />;
      case 'contact':
        return <ContactPage />;
      case 'faq':
        return <FaqPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      default:
        return (
          <HomePage
            donors={donors}
            emergencies={emergencies}
            camps={camps}
            totalConnections={totalConnections}
            loadingData={loadingData}
            onNavigate={handleNavigate}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bb-canvas-bg text-[#111827]">
      <SplashScreen />
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer onNavigate={handleNavigate} />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <BloodBridgeShell />
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
