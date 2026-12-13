import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Lock,
  LogOut,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { getTrackById } from '../data/conferenceData';
import { TrackId } from '../types/conference';
import { formatFileSize } from '../utils/emailConfirmation';

interface AdminRegistrationItem {
  id: string;
  registrationCode: string;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  jobTitle: string;
  hasPaper: boolean;
  paperTitle: string | null;
  paperTrack: string | null;
  paperAbstract: string | null;
  paperFileName: string | null;
  paperFileSize: number | null;
  emailSentAt: string;
  createdAt: string;
}

interface AdminAuthStatus {
  requiresSetup: boolean;
  configuredViaEnv: boolean;
  adminEmailHint: string | null;
}

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminToken: string | null;
  adminEmail: string | null;
  onAuthenticated: (token: string, email: string) => void;
  onLogout: () => void;
}

export function AdminDashboardModal({
  isOpen,
  onClose,
  adminToken,
  adminEmail,
  onAuthenticated,
  onLogout,
}: AdminDashboardModalProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [registrations, setRegistrations] = useState<AdminRegistrationItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [paperCount, setPaperCount] = useState(0);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [paperFilter, setPaperFilter] = useState<'all' | 'paper' | 'attendee'>('all');
  const [exportingExcel, setExportingExcel] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadRegistrations = useCallback(async (token: string) => {
    setDataLoading(true);
    setDataError(null);
    try {
      const res = await fetch('/api/admin/registrations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        setAuthError('Your admin session has expired. Please sign in again.');
        return;
      }
      const data = (await res.json()) as {
        totalCount: number;
        paperCount: number;
        registrations: AdminRegistrationItem[];
        error?: string;
      };
      if (!res.ok) {
        setDataError(data.error || 'Failed to load registrations.');
        return;
      }
      setRegistrations(data.registrations);
      setTotalCount(data.totalCount);
      setPaperCount(data.paperCount);
    } catch {
      setDataError('Network error loading registration database.');
    } finally {
      setDataLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    if (!isOpen) return;

    if (adminToken) {
      loadRegistrations(adminToken);
      return;
    }

    setStatusLoading(true);
    setAuthError(null);
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data: AdminAuthStatus) => {
        setAuthStatus(data);
        if (data.adminEmailHint && !loginEmail) {
          setLoginEmail(data.adminEmailHint);
        }
      })
      .catch(() => {
        setAuthError('Unable to reach server authentication status.');
      })
      .finally(() => setStatusLoading(false));
  }, [isOpen, adminToken, loadRegistrations, loginEmail]);

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((item) => {
      if (paperFilter === 'paper' && !item.hasPaper) return false;
      if (paperFilter === 'attendee' && item.hasPaper) return false;
      if (!q) return true;
      const hay =
        `${item.registrationCode} ${item.fullName} ${item.email} ${item.organization} ${item.jobTitle} ${item.paperTitle ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [registrations, searchQuery, paperFilter]);

  if (!isOpen) return null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const isSetup = Boolean(authStatus?.requiresSetup);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      setAuthError('Please enter a valid admin email address.');
      return;
    }
    if (isSetup && loginPassword.length < 8) {
      setAuthError('Admin password must be at least 8 characters.');
      return;
    }
    if (isSetup && loginPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });

      const data = (await res.json()) as {
        token?: string;
        admin?: { email: string };
        error?: string;
      };

      if (!res.ok || !data.token || !data.admin) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }

      setLoginPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token, data.admin.email);
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleExportExcel = async () => {
    if (!adminToken) return;
    setExportingExcel(true);
    setDataError(null);
    try {
      const res = await fetch('/api/admin/export.xlsx', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) {
        setDataError('Failed to download Excel file.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'National-Conference-2027-Registrations.xlsx';
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setDataError('Network error while exporting Excel file.');
    } finally {
      setExportingExcel(false);
    }
  };

  const handleDownloadPaper = async (item: AdminRegistrationItem) => {
    if (!adminToken || !item.paperFileName) return;
    try {
      const res = await fetch(`/api/admin/registrations/${encodeURIComponent(item.id)}/paper`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        setDataError('Unable to download paper presentation file.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.paperFileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setDataError('Network error downloading paper file.');
    }
  };

  const handleDeleteRegistration = async (id: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/registrations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        setDataError('Failed to remove registration record.');
        return;
      }
      setConfirmDeleteId(null);
      await loadRegistrations(adminToken);
    } catch {
      setDataError('Network error removing registration.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${
          adminToken ? 'max-w-6xl max-h-[90vh]' : 'max-w-md'
        } bg-[#FAF9F6] rounded-2xl border border-stone-200 overflow-hidden shadow-2xl flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-4 h-1.5 w-full shrink-0" aria-hidden="true">
          <div className="bg-blue-700" />
          <div className="bg-emerald-600" />
          <div className="bg-rose-600" />
          <div className="bg-amber-500" />
        </div>

        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-stone-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              {adminToken ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2
                id="admin-modal-title"
                className="font-display text-xl sm:text-2xl font-bold text-stone-950 truncate"
              >
                {adminToken
                  ? 'Admin Registration Dashboard'
                  : authStatus?.requiresSetup
                    ? 'Initialize Admin Account'
                    : 'Admin Login'}
              </h2>
              <p className="text-xs text-stone-500 truncate">
                {adminToken
                  ? `Signed in as ${adminEmail}`
                  : 'Restricted to conference administrators only'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminToken && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-700 bg-stone-100 rounded-lg hover:bg-stone-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin dialog"
              className="w-10 h-10 rounded-lg border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!adminToken ? (
          <div className="p-6 sm:p-8 bg-white">
            {statusLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-sm text-stone-600">
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                <span>Checking admin configuration...</span>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authStatus?.requiresSetup && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 leading-relaxed">
                    First-time setup: create the single Admin login for this portal. No visitor accounts are permitted.
                  </div>
                )}

                {authError && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-email-input"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    Admin Email
                  </label>
                  <input
                    id="admin-email-input"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@nationalconference.org"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-stone-950 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password-input"
                    className="block text-sm font-medium text-stone-800 mb-1.5"
                  >
                    {authStatus?.requiresSetup ? 'Create Admin Password' : 'Admin Password'}
                  </label>
                  <input
                    id="admin-password-input"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={
                      authStatus?.requiresSetup ? 'Minimum 8 characters' : 'Enter password'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-stone-950 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>

                {authStatus?.requiresSetup && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password-input"
                      className="block text-sm font-medium text-stone-800 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="admin-confirm-password-input"
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-stone-950 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  {authSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {authStatus?.requiresSetup
                      ? 'Save Admin Login & Open Dashboard'
                      : 'Sign In to Admin Dashboard'}
                  </span>
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="p-6 space-y-6 overflow-y-auto flex-1">
            {/* Top KPI & Excel Export Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              <div className="md:col-span-3 rounded-xl border border-stone-200 bg-white p-5 border-t-4 border-t-blue-700">
                <p className="text-xs font-medium text-stone-500">Total Registered Users</p>
                <p className="mt-1 font-display text-3xl font-bold text-stone-950 tabular-nums flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-700" />
                  <span>{totalCount}</span>
                </p>
              </div>

              <div className="md:col-span-3 rounded-xl border border-stone-200 bg-white p-5 border-t-4 border-t-emerald-600">
                <p className="text-xs font-medium text-stone-500">Paper Presentations</p>
                <p className="mt-1 font-display text-3xl font-bold text-stone-950 tabular-nums flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-700" />
                  <span>{paperCount}</span>
                </p>
              </div>

              <div className="md:col-span-6 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-display text-base font-bold text-stone-950">
                    Auto-Organized Excel Workbook
                  </p>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Includes all delegate fields, paper abstracts, and track summary sheets.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={exportingExcel}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {exportingExcel ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-4 h-4" />
                  )}
                  <span>Download Excel (.xlsx)</span>
                </button>
              </div>
            </div>

            {dataError && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{dataError}</span>
              </div>
            )}

            {/* Search & Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, code, paper..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="inline-flex p-1 bg-stone-200/70 rounded-xl self-start">
                {(
                  [
                    ['all', 'All'],
                    ['paper', 'With Paper'],
                    ['attendee', 'Attendee Only'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPaperFilter(key)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      paperFilter === key
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-950'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Registrations Table */}
            {dataLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-stone-600">
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                <span>Loading registrations from database...</span>
              </div>
            ) : filteredRegistrations.length === 0 ? (
              <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
                <p className="font-display text-lg font-bold text-stone-900">
                  {registrations.length === 0
                    ? 'No registered users in the database yet'
                    : 'No registrations match your search'}
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  New visitor submissions will appear here automatically and sync to the .xlsx workbook.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-stone-200 bg-white overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                      <th className="py-3 px-4 whitespace-nowrap">Code</th>
                      <th className="py-3 px-4 whitespace-nowrap">Delegate</th>
                      <th className="py-3 px-4 whitespace-nowrap">Contact</th>
                      <th className="py-3 px-4 whitespace-nowrap">Organization &amp; Role</th>
                      <th className="py-3 px-4 whitespace-nowrap">Paper Presentation</th>
                      <th className="py-3 px-4 whitespace-nowrap">Registered</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {filteredRegistrations.map((item) => {
                      const track = item.paperTrack
                        ? getTrackById(item.paperTrack as TrackId)
                        : null;
                      return (
                        <tr key={item.id} className="hover:bg-[#FAF9F6]/70 align-top">
                          <td className="py-3.5 px-4 font-mono text-xs font-bold text-stone-950 tabular-nums whitespace-nowrap">
                            {item.registrationCode}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-stone-950 whitespace-nowrap">
                            {item.fullName}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-stone-600">
                            <p className="text-stone-900 break-all">{item.email}</p>
                            <p className="font-mono tabular-nums mt-0.5">{item.phone}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-stone-600">
                            <p className="font-medium text-stone-900">{item.organization}</p>
                            <p className="mt-0.5">{item.jobTitle}</p>
                          </td>
                          <td className="py-3.5 px-4 text-xs max-w-xs">
                            {item.hasPaper && item.paperTitle ? (
                              <div className="space-y-1">
                                <p className="font-semibold text-stone-900">
                                  {item.paperTitle}
                                </p>
                                {track && (
                                  <p className={`${track.textAccentClass} font-medium`}>
                                    {track.shortName}
                                  </p>
                                )}
                                {item.paperFileName && (
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadPaper(item)}
                                    className="inline-flex items-center gap-1 text-blue-700 hover:underline font-mono cursor-pointer mt-0.5"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span className="truncate max-w-[180px]">
                                      {item.paperFileName}
                                    </span>
                                    {item.paperFileSize ? (
                                      <span className="text-stone-500">
                                        ({formatFileSize(item.paperFileSize)})
                                      </span>
                                    ) : null}
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-stone-400">Attendee Only</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-stone-500 tabular-nums whitespace-nowrap">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {confirmDeleteId === item.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRegistration(item.id)}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 rounded hover:bg-rose-700 cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label={`Delete registration ${item.registrationCode}`}
                                className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
