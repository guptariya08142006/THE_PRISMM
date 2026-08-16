import React, { useState, useEffect } from 'react';
import { UserRoleMode, AppLanguage, QueueToken, Patient, TriageResult, Prescription, AppUser } from './types';
import { INITIAL_QUEUE_TOKENS, INITIAL_PATIENTS } from './data/mockData';
import { Header } from './components/Header';
import { LandingAuthView } from './components/LandingAuthView';
import { PatientDashboardView } from './components/PatientDashboardView';
import { DoctorDashboardView } from './components/DoctorDashboardView';
import { QueueManagementView } from './components/QueueManagementView';
import { ArchitecturePitchView } from './components/ArchitecturePitchView';
import { MedicalRecordsView } from './components/MedicalRecordsView';

export default function App() {
  // Current Logged-In User — starts logged out; the two-column login/registration
  // screen (LandingAuthView) is what sets this via a real /api/auth call.
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);

  const [currentRole, setCurrentRole] = useState<UserRoleMode>('patient');
  const [language, setLanguage] = useState<AppLanguage>('hi');
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Queue Tokens and Patient state
  const [queueTokens, setQueueTokens] = useState<QueueToken[]>(INITIAL_QUEUE_TOKENS);
  const [activePatient, setActivePatient] = useState<Patient | null>(INITIAL_PATIENTS[1]);

  // Sync queue from backend API if running fullstack
  const fetchQueueFromBackend = async () => {
    try {
      const res = await fetch('/api/queue');
      if (res.ok) {
        const data = await res.json();
        if (data.allTokens && data.allTokens.length > 0) {
          setQueueTokens(data.allTokens);
        }
      }
    } catch (e) {
      // Keep local state if server offline
    }
  };

  useEffect(() => {
    fetchQueueFromBackend();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const activeEmergencyCount = queueTokens.filter(q => q.urgency === 'Emergency' && q.status !== 'Completed').length;

  const handleLoginSuccess = (user: AppUser) => {
    setCurrentUser(user);
    if (user.role === 'doctor') {
      setCurrentRole('doctor');
    } else {
      setCurrentRole('patient');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  const handleRoleNavigation = (role: UserRoleMode) => {
    setCurrentRole(role);
    if (role === 'doctor' && currentUser?.role !== 'doctor') {
      // Auto-switch user context to doctor
      setCurrentUser({
        id: 'usr-doc-1',
        name: 'Dr. Suresh Verma',
        phone: '9988776655',
        role: 'doctor',
        doctorSpecialty: 'General Medicine & Tele-Emergency MO',
        doctorHospital: 'Rampur Primary Health Centre (PHC)'
      });
    } else if (role === 'patient' && currentUser?.role !== 'patient') {
      // Auto-switch user context to patient
      setCurrentUser({
        id: 'usr-pat-1',
        name: 'Sita Devi',
        nameRegional: 'सीता देवी',
        phone: '9812345678',
        role: 'patient',
        patientId: 'PHC-UP-84920',
        abhaId: '84-9201-4402-9182',
        age: 48,
        gender: 'Female',
        village: 'Rampur Village'
      });
    }
  };

  const handleTriageComplete = (result: TriageResult, newQueueToken: QueueToken) => {
    setQueueTokens(prev => [newQueueToken, ...prev]);
    if (newQueueToken.urgency === 'Emergency') {
      setCurrentRole('queue');
    }
  };

  const handleCallNext = async () => {
    try {
      const res = await fetch('/api/queue/call-next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doctorName: currentUser?.name || 'Dr. Suresh Verma', roomName: 'Teleconsult Booth 1' })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.nowCalling) {
          setQueueTokens(prev => prev.map(t => {
            if (t.tokenId === data.nowCalling.tokenId) {
              return { ...t, status: 'In Consult' };
            }
            if (t.status === 'In Consult') {
              return { ...t, status: 'Completed' };
            }
            return t;
          }));
        }
      } else {
        localAdvanceQueue();
      }
    } catch (err) {
      localAdvanceQueue();
    }
  };

  const localAdvanceQueue = () => {
    setQueueTokens(prev => {
      let updated = [...prev];
      updated = updated.map(t => t.status === 'In Consult' ? { ...t, status: 'Completed' } : t);
      
      const nextWaiting = updated.find(t => t.status === 'Waiting');
      if (nextWaiting) {
        return updated.map(t => t.tokenId === nextWaiting.tokenId ? { ...t, status: 'In Consult' } : t);
      }
      return updated;
    });
  };

  const handleSelectPatientToConsult = (token: QueueToken) => {
    setQueueTokens(prev => prev.map(t => {
      if (t.tokenId === token.tokenId) {
        return { ...t, status: 'In Consult' };
      }
      if (t.status === 'In Consult') {
        return { ...t, status: 'Completed' };
      }
      return t;
    }));
  };

  const handleSavePrescription = async (rxData: Partial<Prescription>) => {
    try {
      await fetch('/api/consult/prescription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tokenId: queueTokens.find(q => q.status === 'In Consult')?.tokenId,
          ...rxData
        })
      });
    } catch (e) {
      // Proceed gracefully
    }

    setQueueTokens(prev => prev.map(t => t.status === 'In Consult' ? { ...t, status: 'Completed' } : t));
  };

  const handleTriggerEmergencyAlert = async () => {
    try {
      await fetch('/api/queue/emergency-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ details: 'Critical Red Flag Alert' })
      });
    } catch (e) {}

    // Add Emergency Token
    const emgToken: QueueToken = {
      tokenId: `EMG-${Math.floor(100 + Math.random() * 900)}`,
      patientId: 'PHC-UP-84923',
      patientName: 'Gopal Yadav (Emergency)',
      age: 61,
      gender: 'Male',
      village: 'Sitapur PHC Circle',
      urgency: 'Emergency',
      category: 'RED',
      urgencyScore: 98,
      symptomsSummary: 'CRITICAL 108 ALERT: Severe trauma / chest pain reported',
      status: 'In Consult',
      assignedDoctor: 'Dr. Anita Roy (Emergency MO)',
      assignedRoom: 'Trauma Resuscitation Bay 1',
      estimatedWaitMinutes: 0,
      createdAt: new Date().toISOString(),
      triageResultId: 'trg_emg'
    };

    setQueueTokens(prev => [emgToken, ...prev]);
    setCurrentRole('queue');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-teal-500 selection:text-white">
      {/* Header Navigation */}
      <Header
        currentRole={currentRole}
        onRoleChange={handleRoleNavigation}
        language={language}
        onLanguageChange={setLanguage}
        isOnline={isOnline}
        onToggleOnline={() => setIsOnline(prev => !prev)}
        activeEmergencyCount={activeEmergencyCount}
        onTriggerEmergency={handleTriggerEmergencyAlert}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Main Body View */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        
        {!currentUser ? (
          <LandingAuthView
            onLoginSuccess={handleLoginSuccess}
            language={language}
          />
        ) : (
          <>
            {currentRole === 'patient' && currentUser && (
              <PatientDashboardView
                currentUser={currentUser}
                queueTokens={queueTokens}
                onTriageComplete={handleTriageComplete}
                language={language}
              />
            )}

            {currentRole === 'doctor' && currentUser && (
              <DoctorDashboardView
                currentUser={currentUser}
                queueTokens={queueTokens}
                onCallNext={handleCallNext}
                onSelectPatientToConsult={handleSelectPatientToConsult}
                onSavePrescription={handleSavePrescription}
                language={language}
              />
            )}

            {currentRole === 'queue' && (
              <QueueManagementView
                queueTokens={queueTokens}
                onCallNext={handleCallNext}
                language={language}
              />
            )}

            {currentRole === 'architecture' && (
              <ArchitecturePitchView
                language={language}
              />
            )}

            {currentRole === 'medicalRecords' && currentUser && (
              <MedicalRecordsView
                currentUser={currentUser}
              />
            )}
          </>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900 py-4 px-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Smart India Hackathon 2026 – Problem Statement PS-03 (PHC AI Symptom Triage & Teleconsultation Queue)</span>
          <span className="text-teal-400 font-semibold">Dual Role-Based Flow (Patient & Doctor) + Live Queue & WebRTC</span>
        </div>
      </footer>
    </div>
  );
}
