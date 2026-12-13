/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { RegistrationSection } from './components/RegistrationSection';

export default function App() {
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [forcePaperUploadOpen, setForcePaperUploadOpen] = useState(false);

  const handleScrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-950">
      <Navbar
        onOpenAdmin={() => setAdminModalOpen(true)}
        isAdminLoggedIn={Boolean(adminToken)}
      />

      <main className="flex-1">
        <HeroSection
          onSelectRegister={() => handleScrollToSection('register')}
          onSelectPaperUpload={() => {
            setForcePaperUploadOpen(true);
            setTimeout(() => handleScrollToSection('paper-upload'), 50);
          }}
        />

        <RegistrationSection
          forcePaperUploadOpen={forcePaperUploadOpen}
          onAcknowledgePaperOpen={() => setForcePaperUploadOpen(false)}
        />
      </main>

      <Footer onOpenAdmin={() => setAdminModalOpen(true)} />

      <AdminDashboardModal
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        adminToken={adminToken}
        adminEmail={adminEmail}
        onAuthenticated={(token, email) => {
          setAdminToken(token);
          setAdminEmail(email);
        }}
        onLogout={() => {
          setAdminToken(null);
          setAdminEmail(null);
        }}
      />
    </div>
  );
}
