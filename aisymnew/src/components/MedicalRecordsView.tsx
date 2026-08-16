import React, { useState, useEffect, useMemo } from 'react';
import { AppUser, MedicalPatientProfile, MedicalSymptomRecord, MedicalDoctorVisit, MedicalAppointment, SymptomSeverity, ConsultMode, AppointmentStatus } from '../types';
import {
  ClipboardList,
  User,
  Stethoscope,
  CalendarDays,
  History,
  Plus,
  Search,
  X,
  Video,
  MapPin,
  Phone,
  Mail,
  Droplet,
  AlertCircle,
  Pill,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Trash2,
  Save
} from 'lucide-react';

interface MedicalRecordsViewProps {
  currentUser: AppUser;
}

type RecordsTab = 'overview' | 'symptoms' | 'doctors' | 'appointments' | 'history';

const API_BASE = '/api/medical-records';

async function apiGet<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function apiSend<T>(url: string, method: string, body: any): Promise<{ ok: boolean; data: T | null; error?: string }> {
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, data: null, error: data?.error || 'Request failed.' };
    return { ok: true, data };
  } catch (e) {
    return { ok: false, data: null, error: 'Network error — is the server running?' };
  }
}

const SEVERITY_STYLES: Record<SymptomSeverity, string> = {
  Mild: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70',
  Moderate: 'bg-amber-950/60 text-amber-300 border-amber-800/70',
  Severe: 'bg-red-950/60 text-red-300 border-red-800/70'
};

const STATUS_STYLES: Record<AppointmentStatus, string> = {
  Scheduled: 'bg-teal-950/60 text-teal-300 border-teal-800/70',
  Completed: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70',
  Cancelled: 'bg-slate-800 text-slate-400 border-slate-700'
};

export const MedicalRecordsView: React.FC<MedicalRecordsViewProps> = ({ currentUser }) => {
  const patientId = currentUser.patientId || currentUser.id;

  const [activeTab, setActiveTab] = useState<RecordsTab>('overview');

  const [profile, setProfile] = useState<MedicalPatientProfile | null>(null);
  const [symptoms, setSymptoms] = useState<MedicalSymptomRecord[]>([]);
  const [visits, setVisits] = useState<MedicalDoctorVisit[]>([]);
  const [appointments, setAppointments] = useState<MedicalAppointment[]>([]);
  const [loading, setLoading] = useState(true);

  const [showProfileForm, setShowProfileForm] = useState(false);
  const [showSymptomForm, setShowSymptomForm] = useState(false);
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);

  const [doctorSearch, setDoctorSearch] = useState('');
  const [appointmentFilterMode, setAppointmentFilterMode] = useState<'All' | ConsultMode>('All');
  const [appointmentFilterTime, setAppointmentFilterTime] = useState<'All' | 'Upcoming' | 'Past'>('All');

  const loadAll = async () => {
    setLoading(true);
    const [profileRes, symptomsRes, visitsRes, apptRes] = await Promise.all([
      apiGet<{ profile: MedicalPatientProfile | null }>(`${API_BASE}/profile/${patientId}`),
      apiGet<{ symptoms: MedicalSymptomRecord[] }>(`${API_BASE}/symptoms/${patientId}`),
      apiGet<{ visits: MedicalDoctorVisit[] }>(`${API_BASE}/visits/${patientId}`),
      apiGet<{ appointments: MedicalAppointment[] }>(`${API_BASE}/appointments/${patientId}`)
    ]);
    setProfile(profileRes?.profile || null);
    setSymptoms(symptomsRes?.symptoms || []);
    setVisits(visitsRes?.visits || []);
    setAppointments(apptRes?.appointments || []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  const upcomingAppointments = useMemo(
    () => appointments.filter(a => a.status === 'Scheduled'),
    [appointments]
  );

  const filteredDoctors = useMemo(() => {
    const seen = new Map<string, MedicalDoctorVisit>();
    visits.forEach(v => {
      if (!seen.has(v.doctorName)) seen.set(v.doctorName, v);
    });
    const list = Array.from(seen.values());
    if (!doctorSearch.trim()) return list;
    const q = doctorSearch.toLowerCase();
    return list.filter(
      d =>
        d.doctorName.toLowerCase().includes(q) ||
        (d.specialization || '').toLowerCase().includes(q) ||
        (d.hospitalClinicName || '').toLowerCase().includes(q)
    );
  }, [visits, doctorSearch]);

  const filteredAppointments = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return appointments.filter(a => {
      if (appointmentFilterMode !== 'All' && a.mode !== appointmentFilterMode) return false;
      if (appointmentFilterTime === 'Upcoming' && a.date < today) return false;
      if (appointmentFilterTime === 'Past' && a.date >= today) return false;
      return true;
    });
  }, [appointments, appointmentFilterMode, appointmentFilterTime]);

  const timeline = useMemo(() => {
    type Entry = { date: string; kind: 'symptom' | 'visit' | 'appointment'; item: any };
    const entries: Entry[] = [
      ...symptoms.map(s => ({ date: s.dateStarted, kind: 'symptom' as const, item: s })),
      ...visits.map(v => ({ date: v.consultationDate, kind: 'visit' as const, item: v })),
      ...appointments.map(a => ({ date: a.date, kind: 'appointment' as const, item: a }))
    ];
    return entries.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [symptoms, visits, appointments]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-lg shadow-teal-900/40">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Medical Records</h2>
            <p className="text-xs text-slate-400">Patient profile, symptoms, doctor visits & appointment history</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-800 rounded-xl p-1.5 overflow-x-auto text-sm">
        {([
          ['overview', 'Overview', User],
          ['symptoms', 'My Symptoms', AlertCircle],
          ['doctors', 'Doctors', Stethoscope],
          ['appointments', 'Appointments', CalendarDays],
          ['history', 'Medical History', History]
        ] as [RecordsTab, string, any][]).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === key
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Loading medical records…</div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <OverviewTab
              profile={profile}
              symptoms={symptoms}
              visits={visits}
              upcomingAppointments={upcomingAppointments}
              onEditProfile={() => setShowProfileForm(true)}
            />
          )}

          {activeTab === 'symptoms' && (
            <SymptomsTab
              symptoms={symptoms}
              onAddClick={() => setShowSymptomForm(true)}
              onDelete={async (id) => {
                const r = await apiSend(`${API_BASE}/symptoms/${id}`, 'DELETE', {});
                if (r.ok) setSymptoms(prev => prev.filter(s => s.id !== id));
              }}
            />
          )}

          {activeTab === 'doctors' && (
            <DoctorsTab
              doctors={filteredDoctors}
              search={doctorSearch}
              onSearchChange={setDoctorSearch}
              onAddClick={() => setShowVisitForm(true)}
              allVisitsForDoctor={(name) => visits.filter(v => v.doctorName === name)}
            />
          )}

          {activeTab === 'appointments' && (
            <AppointmentsTab
              appointments={filteredAppointments}
              filterMode={appointmentFilterMode}
              filterTime={appointmentFilterTime}
              onFilterModeChange={setAppointmentFilterMode}
              onFilterTimeChange={setAppointmentFilterTime}
              onAddClick={() => setShowAppointmentForm(true)}
              onStatusChange={async (id, status) => {
                const r = await apiSend<{ appointment: MedicalAppointment }>(`${API_BASE}/appointments/${id}`, 'PUT', { status });
                if (r.ok && r.data) {
                  setAppointments(prev => prev.map(a => (a.id === id ? r.data!.appointment : a)));
                }
              }}
              onDelete={async (id) => {
                const r = await apiSend(`${API_BASE}/appointments/${id}`, 'DELETE', {});
                if (r.ok) setAppointments(prev => prev.filter(a => a.id !== id));
              }}
            />
          )}

          {activeTab === 'history' && <HistoryTab entries={timeline} />}
        </>
      )}

      {/* Forms */}
      {showProfileForm && (
        <ProfileFormModal
          patientId={patientId}
          initial={profile}
          currentUser={currentUser}
          onClose={() => setShowProfileForm(false)}
          onSaved={(p) => {
            setProfile(p);
            setShowProfileForm(false);
          }}
        />
      )}

      {showSymptomForm && (
        <SymptomFormModal
          patientId={patientId}
          onClose={() => setShowSymptomForm(false)}
          onSaved={(s) => {
            setSymptoms(prev => [s, ...prev]);
            setShowSymptomForm(false);
          }}
        />
      )}

      {showVisitForm && (
        <VisitFormModal
          patientId={patientId}
          onClose={() => setShowVisitForm(false)}
          onSaved={(v) => {
            setVisits(prev => [v, ...prev]);
            setShowVisitForm(false);
          }}
        />
      )}

      {showAppointmentForm && (
        <AppointmentFormModal
          patientId={patientId}
          onClose={() => setShowAppointmentForm(false)}
          onSaved={(a) => {
            setAppointments(prev => [a, ...prev]);
            setShowAppointmentForm(false);
          }}
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

const OverviewTab: React.FC<{
  profile: MedicalPatientProfile | null;
  symptoms: MedicalSymptomRecord[];
  visits: MedicalDoctorVisit[];
  upcomingAppointments: MedicalAppointment[];
  onEditProfile: () => void;
}> = ({ profile, symptoms, visits, upcomingAppointments, onEditProfile }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Personal Info Card */}
      <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-100 flex items-center gap-2">
            <User className="w-4 h-4 text-teal-400" /> Personal Information
          </h3>
          <button
            onClick={onEditProfile}
            className="text-xs font-semibold text-teal-400 hover:text-teal-300 cursor-pointer"
          >
            {profile ? 'Edit' : 'Add Profile'}
          </button>
        </div>

        {!profile ? (
          <p className="text-sm text-slate-400">
            No profile on file yet. Click "Add Profile" to fill in your patient details.
          </p>
        ) : (
          <div className="space-y-2.5 text-sm">
            <InfoRow icon={User} label={profile.fullName} sub={`${profile.age} yrs · ${profile.gender}`} />
            <InfoRow icon={Phone} label={profile.phoneNumber} />
            {profile.email && <InfoRow icon={Mail} label={profile.email} />}
            {profile.address && <InfoRow icon={MapPin} label={profile.address} />}
            {profile.bloodGroup && <InfoRow icon={Droplet} label={`Blood Group: ${profile.bloodGroup}`} />}
            {profile.allergies && (
              <div className="pt-2 border-t border-slate-800 text-xs text-amber-300 flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>Allergies: {profile.allergies}</span>
              </div>
            )}
            {profile.currentMedications && (
              <div className="text-xs text-slate-400 flex items-start gap-1.5">
                <Pill className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>Current medications: {profile.currentMedications}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3 content-start">
        <StatCard label="Symptoms Logged" value={symptoms.length} icon={AlertCircle} color="amber" />
        <StatCard label="Doctors Visited" value={new Set(visits.map(v => v.doctorName)).size} icon={Stethoscope} color="indigo" />
        <StatCard label="Upcoming Appointments" value={upcomingAppointments.length} icon={CalendarDays} color="teal" />
        <StatCard label="Total Visits" value={visits.length} icon={ClipboardList} color="emerald" />

        <div className="col-span-2 sm:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h4 className="font-bold text-slate-100 text-sm mb-3">Recent Symptoms</h4>
          {symptoms.length === 0 ? (
            <p className="text-xs text-slate-500">No symptoms recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {symptoms.slice(0, 3).map(s => (
                <div key={s.id} className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">{s.symptomName}</span>
                  <span className={`px-2 py-0.5 rounded-full border font-semibold ${SEVERITY_STYLES[s.severity]}`}>
                    {s.severity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const InfoRow: React.FC<{ icon: any; label: string; sub?: string }> = ({ icon: Icon, label, sub }) => (
  <div className="flex items-center gap-2 text-slate-300">
    <Icon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
    <div>
      <div>{label}</div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </div>
  </div>
);

const STAT_COLORS: Record<string, string> = {
  amber: 'text-amber-400 bg-amber-950/60 border-amber-800/60',
  indigo: 'text-indigo-400 bg-indigo-950/60 border-indigo-800/60',
  teal: 'text-teal-400 bg-teal-950/60 border-teal-800/60',
  emerald: 'text-emerald-400 bg-emerald-950/60 border-emerald-800/60'
};

const StatCard: React.FC<{ label: string; value: number; icon: any; color: string }> = ({ label, value, icon: Icon, color }) => (
  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
    <div className={`w-8 h-8 rounded-lg flex items-center justify-center border mb-2 ${STAT_COLORS[color]}`}>
      <Icon className="w-4 h-4" />
    </div>
    <div className="text-xl font-bold text-slate-100">{value}</div>
    <div className="text-[11px] text-slate-500 leading-tight">{label}</div>
  </div>
);

// ---------------------------------------------------------------------------
// Symptoms Tab
// ---------------------------------------------------------------------------

const SymptomsTab: React.FC<{
  symptoms: MedicalSymptomRecord[];
  onAddClick: () => void;
  onDelete: (id: string) => void;
}> = ({ symptoms, onAddClick, onDelete }) => (
  <div className="space-y-3">
    <div className="flex justify-end">
      <button
        onClick={onAddClick}
        className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-500 text-white px-3.5 py-2 rounded-xl text-sm font-bold shadow-sm cursor-pointer transition-colors"
      >
        <Plus className="w-4 h-4" /> Add Symptom
      </button>
    </div>

    {symptoms.length === 0 ? (
      <EmptyState icon={AlertCircle} text="No symptoms recorded yet." />
    ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {symptoms.map(s => (
          <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="font-bold text-slate-100">{s.symptomName}</h4>
                <p className="text-xs text-slate-500">
                  Started {s.dateStarted}
                  {s.duration ? ` · ${s.duration}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${SEVERITY_STYLES[s.severity]}`}>
                  {s.severity}
                </span>
                <button
                  onClick={() => onDelete(s.id)}
                  className="text-slate-500 hover:text-red-400 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {s.description && <p className="text-sm text-slate-300 mt-2">{s.description}</p>}
            {s.notes && <p className="text-xs text-slate-500 mt-1 italic">Note: {s.notes}</p>}
          </div>
        ))}
      </div>
    )}
  </div>
);

// ---------------------------------------------------------------------------
// Doctors Tab
// ---------------------------------------------------------------------------

const DoctorsTab: React.FC<{
  doctors: MedicalDoctorVisit[];
  search: string;
  onSearchChange: (v: string) => void;
  onAddClick: () => void;
  allVisitsForDoctor: (name: string) => MedicalDoctorVisit[];
}> = ({ doctors, search, onSearchChange, onAddClick, allVisitsForDoctor }) => {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search doctors by name, specialty or hospital…"
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-teal-600"
          />
        </div>
        <button
          onClick={onAddClick}
          className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-500 text-white px-3.5 py-2 rounded-xl text-sm font-bold shadow-sm cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Doctor Visit
        </button>
      </div>

      {doctors.length === 0 ? (
        <EmptyState icon={Stethoscope} text="No doctors recorded yet." />
      ) : (
        <div className="space-y-3">
          {doctors.map(d => {
            const history = allVisitsForDoctor(d.doctorName);
            const isOpen = expanded === d.doctorName;
            return (
              <div key={d.doctorName} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                <button
                  onClick={() => setExpanded(isOpen ? null : d.doctorName)}
                  className="w-full flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-9 h-9 rounded-lg bg-indigo-950/70 text-indigo-300 border border-indigo-800/70 flex items-center justify-center shrink-0">
                      <Stethoscope className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-100 text-sm">{d.doctorName}</div>
                      <div className="text-xs text-slate-500">
                        {d.specialization || 'General'} {d.hospitalClinicName ? `· ${d.hospitalClinicName}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{history.length} visit{history.length !== 1 ? 's' : ''}</span>
                </button>

                {isOpen && (
                  <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
                    {history.map(v => (
                      <div key={v.id} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-sm">
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                          <span>{v.consultationDate}</span>
                          <span className="font-semibold text-teal-400">{v.consultMode}</span>
                        </div>
                        {v.diagnosis && <p className="text-slate-300"><span className="text-slate-500">Diagnosis:</span> {v.diagnosis}</p>}
                        {v.prescriptionText && <p className="text-slate-300"><span className="text-slate-500">Prescription:</span> {v.prescriptionText}</p>}
                        {v.doctorNotes && <p className="text-slate-400 italic mt-1">{v.doctorNotes}</p>}
                        {v.followUpDate && <p className="text-amber-300 text-xs mt-1.5">Follow-up: {v.followUpDate}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Appointments Tab
// ---------------------------------------------------------------------------

const AppointmentsTab: React.FC<{
  appointments: MedicalAppointment[];
  filterMode: 'All' | ConsultMode;
  filterTime: 'All' | 'Upcoming' | 'Past';
  onFilterModeChange: (v: 'All' | ConsultMode) => void;
  onFilterTimeChange: (v: 'All' | 'Upcoming' | 'Past') => void;
  onAddClick: () => void;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
  onDelete: (id: string) => void;
}> = ({ appointments, filterMode, filterTime, onFilterModeChange, onFilterTimeChange, onAddClick, onStatusChange, onDelete }) => (
  <div className="space-y-3">
    <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
      <div className="flex gap-2 flex-wrap">
        <FilterSelect value={filterMode} onChange={onFilterModeChange} options={['All', 'Online', 'Offline']} />
        <FilterSelect value={filterTime} onChange={onFilterTimeChange} options={['All', 'Upcoming', 'Past']} />
      </div>
      <button
        onClick={onAddClick}
        className="flex items-center gap-1.5 bg-teal-600 hover:bg-teal-500 text-white px-3.5 py-2 rounded-xl text-sm font-bold shadow-sm cursor-pointer transition-colors"
      >
        <Plus className="w-4 h-4" /> Book Appointment
      </button>
    </div>

    {appointments.length === 0 ? (
      <EmptyState icon={CalendarDays} text="No appointments match the current filters." />
    ) : (
      <div className="space-y-2.5">
        {appointments.map(a => (
          <div key={a.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center border shrink-0 ${a.mode === 'Online' ? 'bg-indigo-950/70 text-indigo-300 border-indigo-800/70' : 'bg-teal-950/70 text-teal-300 border-teal-800/70'}`}>
                {a.mode === 'Online' ? <Video className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
              </div>
              <div>
                <div className="font-bold text-slate-100 text-sm">{a.doctorName}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> {a.date} · {a.time} · {a.mode}
                  {a.hospitalClinicName ? ` · ${a.hospitalClinicName}` : ''}
                </div>
                {a.reason && <div className="text-xs text-slate-400 mt-0.5">Reason: {a.reason}</div>}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold ${STATUS_STYLES[a.status]}`}>
                {a.status}
              </span>
              {a.status === 'Scheduled' && (
                <>
                  <button
                    onClick={() => onStatusChange(a.id, 'Completed')}
                    className="text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    title="Mark completed"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onStatusChange(a.id, 'Cancelled')}
                    className="text-slate-500 hover:text-red-400 cursor-pointer"
                    title="Cancel"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </>
              )}
              <button onClick={() => onDelete(a.id)} className="text-slate-500 hover:text-red-400 cursor-pointer" title="Delete">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

const FilterSelect: React.FC<{ value: string; onChange: (v: any) => void; options: string[] }> = ({ value, onChange, options }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-teal-600 cursor-pointer"
  >
    {options.map(o => (
      <option key={o} value={o} className="bg-slate-900">{o}</option>
    ))}
  </select>
);

// ---------------------------------------------------------------------------
// History Timeline Tab
// ---------------------------------------------------------------------------

const HistoryTab: React.FC<{ entries: { date: string; kind: 'symptom' | 'visit' | 'appointment'; item: any }[] }> = ({ entries }) => {
  if (entries.length === 0) {
    return <EmptyState icon={History} text="No medical history yet. Records you add will appear here as a timeline." />;
  }

  return (
    <div className="relative pl-6 space-y-4 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-slate-800">
      {entries.map((e, idx) => (
        <div key={idx} className="relative">
          <div className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-slate-950 ${
            e.kind === 'symptom' ? 'bg-amber-500' : e.kind === 'visit' ? 'bg-indigo-500' : 'bg-teal-500'
          }`} />
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="text-xs text-slate-500 mb-1">{e.date}</div>
            {e.kind === 'symptom' && (
              <div className="text-sm text-slate-200">
                <span className="font-bold">Symptom logged:</span> {e.item.symptomName}{' '}
                <span className={`ml-1 text-[11px] px-2 py-0.5 rounded-full border font-semibold ${SEVERITY_STYLES[e.item.severity as SymptomSeverity]}`}>
                  {e.item.severity}
                </span>
              </div>
            )}
            {e.kind === 'visit' && (
              <div className="text-sm text-slate-200">
                <span className="font-bold">Doctor visit:</span> {e.item.doctorName}
                {e.item.diagnosis ? ` — ${e.item.diagnosis}` : ''}
                <span className="ml-1 text-[11px] text-teal-400 font-semibold">({e.item.consultMode})</span>
              </div>
            )}
            {e.kind === 'appointment' && (
              <div className="text-sm text-slate-200">
                <span className="font-bold">Appointment {e.item.status.toLowerCase()}:</span> {e.item.doctorName} · {e.item.time}
                <span className="ml-1 text-[11px] text-indigo-400 font-semibold">({e.item.mode})</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

const EmptyState: React.FC<{ icon: any; text: string }> = ({ icon: Icon, text }) => (
  <div className="text-center py-14 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl">
    <Icon className="w-8 h-8 text-slate-700 mx-auto mb-2" />
    <p className="text-sm text-slate-500">{text}</p>
  </div>
);

// ---------------------------------------------------------------------------
// Modal shell
// ---------------------------------------------------------------------------

const ModalShell: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
    <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-slate-100">{title}</h3>
        <button onClick={onClose} className="text-slate-500 hover:text-white cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

const FieldLabel: React.FC<{ children: React.ReactNode; required?: boolean }> = ({ children, required }) => (
  <label className="block text-xs font-semibold text-slate-400 mb-1">
    {children} {required && <span className="text-red-400">*</span>}
  </label>
);

const inputClass =
  'w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-teal-600';

// ---------------------------------------------------------------------------
// Profile Form Modal (Update Patient Profile)
// ---------------------------------------------------------------------------

const ProfileFormModal: React.FC<{
  patientId: string;
  initial: MedicalPatientProfile | null;
  currentUser: AppUser;
  onClose: () => void;
  onSaved: (p: MedicalPatientProfile) => void;
}> = ({ patientId, initial, currentUser, onClose, onSaved }) => {
  const [fullName, setFullName] = useState(initial?.fullName || currentUser.name || '');
  const [age, setAge] = useState(String(initial?.age ?? currentUser.age ?? ''));
  const [gender, setGender] = useState(initial?.gender || currentUser.gender || 'Female');
  const [phoneNumber, setPhoneNumber] = useState(initial?.phoneNumber || currentUser.phone || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [address, setAddress] = useState(initial?.address || '');
  const [bloodGroup, setBloodGroup] = useState(initial?.bloodGroup || '');
  const [existingConditions, setExistingConditions] = useState(initial?.existingConditions || '');
  const [allergies, setAllergies] = useState(initial?.allergies || '');
  const [currentMedications, setCurrentMedications] = useState(initial?.currentMedications || '');
  const [emergencyContactName, setEmergencyContactName] = useState(initial?.emergencyContactName || '');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(initial?.emergencyContactPhone || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!fullName.trim() || !phoneNumber.trim()) {
      setError('Full name and phone number are required.');
      return;
    }
    setSaving(true);
    setError('');
    const r = await apiSend<{ profile: MedicalPatientProfile }>(`${API_BASE}/profile/${patientId}`, 'PUT', {
      fullName,
      age: Number(age) || 0,
      gender,
      phoneNumber,
      email,
      address,
      bloodGroup,
      existingConditions,
      allergies,
      currentMedications,
      emergencyContactName,
      emergencyContactPhone
    });
    setSaving(false);
    if (!r.ok || !r.data) {
      setError(r.error || 'Could not save profile.');
      return;
    }
    onSaved(r.data.profile);
  };

  return (
    <ModalShell title="Update Patient Profile" onClose={onClose}>
      <div className="space-y-3">
        {error && <div className="text-xs text-red-400 bg-red-950/50 border border-red-800/60 rounded-lg px-3 py-2">{error}</div>}
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <FieldLabel required>Full Name</FieldLabel>
            <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Age</FieldLabel>
            <input className={inputClass} type="number" min={0} value={age} onChange={(e) => setAge(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Gender</FieldLabel>
            <select className={inputClass} value={gender} onChange={(e) => setGender(e.target.value as any)}>
              <option>Female</option>
              <option>Male</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <FieldLabel required>Phone Number</FieldLabel>
            <input className={inputClass} value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Email</FieldLabel>
            <input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Address</FieldLabel>
            <input className={inputClass} value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Blood Group</FieldLabel>
            <input className={inputClass} placeholder="e.g. O+" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Emergency Contact Name</FieldLabel>
            <input className={inputClass} value={emergencyContactName} onChange={(e) => setEmergencyContactName(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Emergency Contact Phone</FieldLabel>
            <input className={inputClass} value={emergencyContactPhone} onChange={(e) => setEmergencyContactPhone(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Existing Medical Conditions</FieldLabel>
            <input className={inputClass} value={existingConditions} onChange={(e) => setExistingConditions(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Known Allergies</FieldLabel>
            <input className={inputClass} value={allergies} onChange={(e) => setAllergies(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Current Medications</FieldLabel>
            <input className={inputClass} value={currentMedications} onChange={(e) => setCurrentMedications(e.target.value)} />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-colors"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Profile'}
        </button>
      </div>
    </ModalShell>
  );
};

// ---------------------------------------------------------------------------
// Symptom Form Modal
// ---------------------------------------------------------------------------

const SymptomFormModal: React.FC<{
  patientId: string;
  onClose: () => void;
  onSaved: (s: MedicalSymptomRecord) => void;
}> = ({ patientId, onClose, onSaved }) => {
  const [symptomName, setSymptomName] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<SymptomSeverity>('Mild');
  const [dateStarted, setDateStarted] = useState(new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!symptomName.trim() || !dateStarted) {
      setError('Symptom name and start date are required.');
      return;
    }
    setSaving(true);
    setError('');
    const r = await apiSend<{ symptom: MedicalSymptomRecord }>(`${API_BASE}/symptoms`, 'POST', {
      patientId,
      symptomName,
      description,
      severity,
      dateStarted,
      duration,
      notes
    });
    setSaving(false);
    if (!r.ok || !r.data) {
      setError(r.error || 'Could not save symptom.');
      return;
    }
    onSaved(r.data.symptom);
  };

  return (
    <ModalShell title="Add Symptom" onClose={onClose}>
      <div className="space-y-3">
        {error && <div className="text-xs text-red-400 bg-red-950/50 border border-red-800/60 rounded-lg px-3 py-2">{error}</div>}
        <div>
          <FieldLabel required>Symptom Name</FieldLabel>
          <input className={inputClass} value={symptomName} onChange={(e) => setSymptomName(e.target.value)} placeholder="e.g. Fever" />
        </div>
        <div>
          <FieldLabel>Description</FieldLabel>
          <textarea className={inputClass} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel required>Severity</FieldLabel>
            <select className={inputClass} value={severity} onChange={(e) => setSeverity(e.target.value as SymptomSeverity)}>
              <option>Mild</option>
              <option>Moderate</option>
              <option>Severe</option>
            </select>
          </div>
          <div>
            <FieldLabel required>Date Started</FieldLabel>
            <input className={inputClass} type="date" value={dateStarted} onChange={(e) => setDateStarted(e.target.value)} />
          </div>
        </div>
        <div>
          <FieldLabel>Duration</FieldLabel>
          <input className={inputClass} placeholder="e.g. 3 days" value={duration} onChange={(e) => setDuration(e.target.value)} />
        </div>
        <div>
          <FieldLabel>Additional Notes</FieldLabel>
          <textarea className={inputClass} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-colors"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Symptom'}
        </button>
      </div>
    </ModalShell>
  );
};

// ---------------------------------------------------------------------------
// Doctor Visit Form Modal (Add Doctor / Add Consultation)
// ---------------------------------------------------------------------------

const VisitFormModal: React.FC<{
  patientId: string;
  onClose: () => void;
  onSaved: (v: MedicalDoctorVisit) => void;
}> = ({ patientId, onClose, onSaved }) => {
  const [doctorName, setDoctorName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [hospitalClinicName, setHospitalClinicName] = useState('');
  const [consultationDate, setConsultationDate] = useState(new Date().toISOString().split('T')[0]);
  const [doctorContact, setDoctorContact] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescriptionText, setPrescriptionText] = useState('');
  const [doctorNotes, setDoctorNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [consultMode, setConsultMode] = useState<ConsultMode>('Offline');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!doctorName.trim() || !consultationDate) {
      setError('Doctor name and consultation date are required.');
      return;
    }
    setSaving(true);
    setError('');
    const r = await apiSend<{ visit: MedicalDoctorVisit }>(`${API_BASE}/visits`, 'POST', {
      patientId,
      doctorName,
      specialization,
      hospitalClinicName,
      consultationDate,
      doctorContact,
      diagnosis,
      prescriptionText,
      doctorNotes,
      followUpDate: followUpDate || undefined,
      consultMode
    });
    setSaving(false);
    if (!r.ok || !r.data) {
      setError(r.error || 'Could not save doctor visit.');
      return;
    }
    onSaved(r.data.visit);
  };

  return (
    <ModalShell title="Add Doctor Visit / Consultation" onClose={onClose}>
      <div className="space-y-3">
        {error && <div className="text-xs text-red-400 bg-red-950/50 border border-red-800/60 rounded-lg px-3 py-2">{error}</div>}
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <FieldLabel required>Doctor Name</FieldLabel>
            <input className={inputClass} value={doctorName} onChange={(e) => setDoctorName(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Specialization</FieldLabel>
            <input className={inputClass} value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Hospital / Clinic</FieldLabel>
            <input className={inputClass} value={hospitalClinicName} onChange={(e) => setHospitalClinicName(e.target.value)} />
          </div>
          <div>
            <FieldLabel required>Consultation Date</FieldLabel>
            <input className={inputClass} type="date" value={consultationDate} onChange={(e) => setConsultationDate(e.target.value)} />
          </div>
          <div>
            <FieldLabel required>Mode</FieldLabel>
            <select className={inputClass} value={consultMode} onChange={(e) => setConsultMode(e.target.value as ConsultMode)}>
              <option>Offline</option>
              <option>Online</option>
            </select>
          </div>
          <div className="col-span-2">
            <FieldLabel>Doctor Contact</FieldLabel>
            <input className={inputClass} value={doctorContact} onChange={(e) => setDoctorContact(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Diagnosis</FieldLabel>
            <input className={inputClass} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Prescription / Medicines</FieldLabel>
            <textarea className={inputClass} rows={2} value={prescriptionText} onChange={(e) => setPrescriptionText(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Doctor's Notes</FieldLabel>
            <textarea className={inputClass} rows={2} value={doctorNotes} onChange={(e) => setDoctorNotes(e.target.value)} />
          </div>
          <div className="col-span-2">
            <FieldLabel>Follow-up Date</FieldLabel>
            <input className={inputClass} type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} />
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-colors"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save Visit'}
        </button>
      </div>
    </ModalShell>
  );
};

// ---------------------------------------------------------------------------
// Appointment Form Modal (Book Appointment)
// ---------------------------------------------------------------------------

const AppointmentFormModal: React.FC<{
  patientId: string;
  onClose: () => void;
  onSaved: (a: MedicalAppointment) => void;
}> = ({ patientId, onClose, onSaved }) => {
  const [mode, setMode] = useState<ConsultMode>('Offline');
  const [doctorName, setDoctorName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState('10:00');
  const [reason, setReason] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [hospitalClinicName, setHospitalClinicName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!doctorName.trim() || !date || !time) {
      setError('Doctor, date and time are required.');
      return;
    }
    setSaving(true);
    setError('');
    const r = await apiSend<{ appointment: MedicalAppointment }>(`${API_BASE}/appointments`, 'POST', {
      patientId,
      mode,
      doctorName,
      date,
      time,
      reason,
      meetingLink: mode === 'Online' ? meetingLink : undefined,
      hospitalClinicName: mode === 'Offline' ? hospitalClinicName : undefined
    });
    setSaving(false);
    if (!r.ok || !r.data) {
      setError(r.error || 'Could not book appointment.');
      return;
    }
    onSaved(r.data.appointment);
  };

  return (
    <ModalShell title="Book Appointment" onClose={onClose}>
      <div className="space-y-3">
        {error && <div className="text-xs text-red-400 bg-red-950/50 border border-red-800/60 rounded-lg px-3 py-2">{error}</div>}
        <div>
          <FieldLabel required>Mode</FieldLabel>
          <div className="flex gap-2">
            {(['Offline', 'Online'] as ConsultMode[]).map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold border cursor-pointer transition-colors ${
                  mode === m ? 'bg-teal-600 border-teal-600 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div>
          <FieldLabel required>Doctor</FieldLabel>
          <input className={inputClass} value={doctorName} onChange={(e) => setDoctorName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel required>Date</FieldLabel>
            <input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <FieldLabel required>Time</FieldLabel>
            <input className={inputClass} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        {mode === 'Online' ? (
          <div>
            <FieldLabel>Meeting Link (optional)</FieldLabel>
            <input className={inputClass} value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder="Generated automatically if left blank" />
          </div>
        ) : (
          <div>
            <FieldLabel>Hospital / Clinic</FieldLabel>
            <input className={inputClass} value={hospitalClinicName} onChange={(e) => setHospitalClinicName(e.target.value)} />
          </div>
        )}
        <div>
          <FieldLabel>Reason for Consultation</FieldLabel>
          <textarea className={inputClass} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-colors"
        >
          <Sparkles className="w-4 h-4" /> {saving ? 'Booking…' : 'Book Appointment'}
        </button>
      </div>
    </ModalShell>
  );
};

export default MedicalRecordsView;
