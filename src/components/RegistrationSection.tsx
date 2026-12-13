import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  FileUp,
  Loader2,
  MailCheck,
  Printer,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { CONFERENCE_TRACKS, getTrackById } from '../data/conferenceData';
import {
  RegistrationRecord,
  TrackId,
} from '../types/conference';
import {
  buildConfirmationEmailText,
  buildMailtoHref,
  downloadEmlDraft,
  formatFileSize,
} from '../utils/emailConfirmation';

interface RegistrationSectionProps {
  forcePaperUploadOpen: boolean;
  onAcknowledgePaperOpen: () => void;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  organization?: string;
  jobTitle?: string;
  paperTitle?: string;
  abstractText?: string;
  paperFile?: string;
  agreed?: string;
  server?: string;
}

const ACCEPTED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx'];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export function RegistrationSection({
  forcePaperUploadOpen,
  onAcknowledgePaperOpen,
}: RegistrationSectionProps) {
  // Registration Details state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [jobTitle, setJobTitle] = useState('');

  // Paper Presentation Upload state
  const [includePaper, setIncludePaper] = useState<boolean>(true);
  const [paperTitle, setPaperTitle] = useState('');
  const [paperTrackId, setPaperTrackId] = useState<TrackId>('civic');
  const [abstractText, setAbstractText] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedFilePreviewUrl, setUploadedFilePreviewUrl] = useState<string | null>(
    null
  );
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState<RegistrationRecord | null>(
    null
  );
  const [copiedMessage, setCopiedMessage] = useState(false);

  useEffect(() => {
    if (forcePaperUploadOpen) {
      setIncludePaper(true);
      setJustSubmitted(null);
      onAcknowledgePaperOpen();
    }
  }, [forcePaperUploadOpen, onAcknowledgePaperOpen]);

  useEffect(() => {
    return () => {
      if (uploadedFilePreviewUrl) {
        URL.revokeObjectURL(uploadedFilePreviewUrl);
      }
    };
  }, [uploadedFilePreviewUrl]);

  const validateAndAttachFile = (file: File | undefined) => {
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const hasValidExtension = ACCEPTED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );
    if (!hasValidExtension) {
      setErrors((prev) => ({
        ...prev,
        paperFile: `Unsupported file type. Please upload ${ACCEPTED_EXTENSIONS.join(', ')}.`,
      }));
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        paperFile: 'File size exceeds the 15 MB limit. Please compress your manuscript.',
      }));
      return;
    }
    if (uploadedFilePreviewUrl) {
      URL.revokeObjectURL(uploadedFilePreviewUrl);
    }
    setUploadedFile(file);
    setUploadedFilePreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, paperFile: undefined }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    validateAndAttachFile(e.target.files?.[0]);
  };

  const handleDropFile = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    validateAndAttachFile(e.dataTransfer.files?.[0]);
  };

  const handleRemoveFile = () => {
    if (uploadedFilePreviewUrl) {
      URL.revokeObjectURL(uploadedFilePreviewUrl);
    }
    setUploadedFile(null);
    setUploadedFilePreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter the delegate full name.';
    }
    if (!emailPattern.test(email.trim())) {
      nextErrors.email = 'Please enter a valid delegate email address.';
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      nextErrors.phone = 'Please enter a valid contact phone number (at least 7 digits).';
    }
    if (organization.trim().length < 2) {
      nextErrors.organization = 'Please enter your organization, agency, or university.';
    }
    if (jobTitle.trim().length < 2) {
      nextErrors.jobTitle = 'Please enter your role or designation.';
    }

    if (includePaper) {
      if (paperTitle.trim().length < 5) {
        nextErrors.paperTitle = 'Please enter your paper presentation title (at least 5 characters).';
      }
      if (abstractText.trim().length < 30) {
        nextErrors.abstractText = 'Please provide an abstract of at least 30 characters.';
      }
      if (!uploadedFile) {
        nextErrors.paperFile = 'Please upload your paper manuscript or presentation deck (.pdf, .docx, .pptx).';
      }
    }

    if (!agreed) {
      nextErrors.agreed = 'Please confirm the registration accuracy and conference guidelines.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('fullName', fullName.trim());
      formData.append('email', email.trim());
      formData.append('phone', phone.trim());
      formData.append('organization', organization.trim());
      formData.append('jobTitle', jobTitle.trim());
      formData.append('includePaper', String(includePaper));

      if (includePaper && uploadedFile) {
        formData.append('paperTitle', paperTitle.trim());
        formData.append('paperTrackId', paperTrackId);
        formData.append('abstractText', abstractText.trim());
        formData.append('paperFile', uploadedFile);
      }

      const response = await fetch('/api/registrations', {
        method: 'POST',
        body: formData,
      });

      const payload = (await response.json()) as {
        registration?: Omit<
          RegistrationRecord,
          'passTierId' | 'passName' | 'quantity' | 'includeWorkshop' | 'unitPrice' | 'discountAmount' | 'totalAmount' | 'accessibilityNotes'
        >;
        error?: string;
      };

      if (!response.ok || !payload.registration) {
        setErrors((prev) => ({
          ...prev,
          server: payload.error || 'Unable to submit registration. Please try again.',
        }));
        return;
      }

      const reg: RegistrationRecord = {
        ...payload.registration,
        passTierId: 'delegate',
        passName: payload.registration.paperSubmission
          ? 'Delegate & Paper Presenter'
          : 'Conference Delegate',
        quantity: 1,
        includeWorkshop: false,
        unitPrice: 0,
        discountAmount: 0,
        totalAmount: 0,
        accessibilityNotes: '',
      };

      setJustSubmitted(reg);
      setCopiedMessage(false);
      setErrors({});
    } catch {
      setErrors((prev) => ({
        ...prev,
        server: 'Network error while saving registration. Please check your connection.',
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setJustSubmitted(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setOrganization('');
    setJobTitle('');
    setPaperTitle('');
    setAbstractText('');
    handleRemoveFile();
    setAgreed(false);
    setErrors({});
    setCopiedMessage(false);
  };

  const handleCopyEmailMessage = async (record: RegistrationRecord) => {
    try {
      await navigator.clipboard.writeText(buildConfirmationEmailText(record));
      setCopiedMessage(true);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownloadPass = (record: RegistrationRecord) => {
    const content = buildConfirmationEmailText(record);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.registrationCode}-National-Conference-Registration.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activePass = justSubmitted;

  return (
    <section id="register" className="py-12 sm:py-16 bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {activePass ? (
          <div className="space-y-6">
            <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
              <div className="grid grid-cols-4 h-2 w-full" aria-hidden="true">
                <div className="bg-blue-700" />
                <div className="bg-emerald-600" />
                <div className="bg-rose-600" />
                <div className="bg-amber-500" />
              </div>

              <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Confirmation Summary */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 flex items-center gap-3 text-emerald-900">
                    <MailCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                    <div className="text-sm">
                      <span className="font-semibold">
                        Registration saved and confirmation message automatically sent to{' '}
                      </span>
                      <span className="font-mono font-semibold break-all">
                        {activePass.email}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-display text-3xl font-bold text-stone-950">
                    Registration Confirmed for {activePass.fullName}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-stone-200 text-sm">
                    <div>
                      <p className="text-xs text-stone-500">Registration Code</p>
                      <p className="font-mono font-bold text-stone-950 mt-0.5 tabular-nums">
                        {activePass.registrationCode}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Registered Email</p>
                      <p className="font-medium text-stone-900 mt-0.5 break-all">
                        {activePass.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-stone-500">Organization</p>
                      <p className="font-medium text-stone-900 mt-0.5">
                        {activePass.organization}
                      </p>
                    </div>
                  </div>

                  {activePass.paperSubmission && (
                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                      <p className="text-xs font-semibold text-emerald-800">
                        Uploaded Paper Presentation
                      </p>
                      <p className="font-display font-bold text-stone-950 text-lg">
                        {activePass.paperSubmission.paperTitle}
                      </p>
                      <p className="text-xs text-stone-700">
                        Track: {getTrackById(activePass.paperSubmission.trackId).name}
                      </p>
                      <p className="text-xs font-mono text-stone-700 pt-1">
                        File: {activePass.paperSubmission.fileName} (
                        {formatFileSize(activePass.paperSubmission.fileSizeBytes)})
                      </p>
                    </div>
                  )}

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleDownloadPass(activePass)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download My Receipt</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Badge</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="px-4 py-2.5 text-sm font-medium text-stone-600 hover:text-stone-950 cursor-pointer"
                    >
                      Register Another Delegate
                    </button>
                  </div>
                </div>

                {/* Right Digital Badge */}
                <div className="lg:col-span-5">
                  {(() => {
                    const track = getTrackById(activePass.primaryTrack);
                    return (
                      <div className="rounded-2xl border border-stone-300 bg-[#FAF9F6] overflow-hidden max-w-md mx-auto lg:ml-auto">
                        <div className={`${track.solidBgClass} text-white px-6 py-5`}>
                          <div className="flex items-center justify-between text-xs font-medium text-white/90">
                            <span>NATIONAL CONFERENCE 2027</span>
                            <span className="font-mono tabular-nums">MAR 18–20</span>
                          </div>
                          <p className="font-display text-2xl font-bold mt-2">
                            {activePass.paperSubmission
                              ? 'Delegate & Paper Presenter'
                              : 'Conference Delegate'}
                          </p>
                        </div>

                        <div className="p-6 space-y-4">
                          <div>
                            <p className="text-xs text-stone-500">Delegate Name</p>
                            <p className="font-display text-xl font-bold text-stone-950">
                              {activePass.fullName}
                            </p>
                            <p className="text-sm text-stone-600 mt-0.5">
                              {activePass.jobTitle} · {activePass.organization}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-4 pt-4 border-t border-stone-200">
                            <div>
                              <p className="text-xs text-stone-500">Track Assignment</p>
                              <p className={`text-sm font-semibold ${track.textAccentClass} mt-0.5`}>
                                {track.name}
                              </p>
                              <p className="font-mono text-sm font-bold text-stone-950 mt-2.5 tabular-nums">
                                {activePass.registrationCode}
                              </p>
                            </div>

                            <div
                              className="w-20 h-20 rounded-xl bg-white border border-stone-200 p-2 shrink-0 flex items-center justify-center"
                              aria-label={`Badge graphic for ${activePass.registrationCode}`}
                            >
                              <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
                                <rect x="4" y="4" width="20" height="20" rx="3" stroke="#111827" strokeWidth="4" />
                                <rect x="10" y="10" width="8" height="8" fill="#1D4ED8" />
                                <rect x="40" y="4" width="20" height="20" rx="3" stroke="#111827" strokeWidth="4" />
                                <rect x="46" y="10" width="8" height="8" fill="#059669" />
                                <rect x="4" y="40" width="20" height="20" rx="3" stroke="#111827" strokeWidth="4" />
                                <rect x="10" y="46" width="8" height="8" fill="#E11D48" />
                                <rect x="30" y="30" width="10" height="10" fill="#D97706" />
                                <rect x="46" y="34" width="14" height="8" fill="#111827" />
                                <rect x="34" y="48" width="12" height="12" fill="#111827" />
                                <rect x="52" y="50" width="8" height="10" fill="#1D4ED8" />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Automatic Email Confirmation Receipt */}
            <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
              <div className="px-6 sm:px-8 py-5 bg-[#FAF9F6] border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-stone-950">
                      Automatic Email Confirmation Sent
                    </h3>
                    <p className="text-xs text-stone-600">
                      Recipient: {activePass.email} · Subject: {activePass.emailConfirmation.subject}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 sm:p-5">
                  <pre className="font-mono text-xs text-stone-800 whitespace-pre-wrap leading-relaxed overflow-x-auto">
                    {buildConfirmationEmailText(activePass)}
                  </pre>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={buildMailtoHref(activePass)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors whitespace-nowrap"
                  >
                    <Send className="w-4 h-4" />
                    <span>Open in Email App</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => downloadEmlDraft(activePass)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download .eml Copy</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyEmailMessage(activePass)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-900 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedMessage ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-700" />
                        <span>Copied Message</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Form */}
              <form
                onSubmit={handleSubmit}
                noValidate
                className="lg:col-span-8 p-6 sm:p-10 space-y-10"
              >
                {/* PART 1: Registration Details */}
                <div className="space-y-6">
                  <div className="border-b border-stone-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-blue-700">
                        Section 01
                      </p>
                      <h3 className="font-display text-2xl font-bold text-stone-950 mt-0.5">
                        Delegate Registration Details
                      </h3>
                    </div>
                    <span className="text-xs text-stone-500">No login required · * Required fields</span>
                  </div>

                  {errors.server && (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errors.server}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="reg-full-name"
                        className="block text-sm font-medium text-stone-800 mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="reg-full-name"
                        type="text"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors({ ...errors, fullName: undefined });
                        }}
                        placeholder="e.g., Priya Nair"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-stone-950 focus:outline-none focus:ring-2 ${
                          errors.fullName
                            ? 'border-rose-500 focus:ring-rose-500/20'
                            : 'border-stone-300 focus:border-blue-700 focus:ring-blue-700/15'
                        }`}
                      />
                      {errors.fullName && (
                        <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.fullName}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block text-sm font-medium text-stone-800 mb-1.5"
                      >
                        Email Address *
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors({ ...errors, email: undefined });
                        }}
                        placeholder="priya.nair@organization.org"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-stone-950 focus:outline-none focus:ring-2 ${
                          errors.email
                            ? 'border-rose-500 focus:ring-rose-500/20'
                            : 'border-stone-300 focus:border-blue-700 focus:ring-blue-700/15'
                        }`}
                      />
                      {errors.email && (
                        <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-phone"
                        className="block text-sm font-medium text-stone-800 mb-1.5"
                      >
                        Mobile / Contact Phone *
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors({ ...errors, phone: undefined });
                        }}
                        placeholder="+1 (555) 234-5678"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-stone-950 focus:outline-none focus:ring-2 ${
                          errors.phone
                            ? 'border-rose-500 focus:ring-rose-500/20'
                            : 'border-stone-300 focus:border-blue-700 focus:ring-blue-700/15'
                        }`}
                      />
                      {errors.phone && (
                        <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.phone}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reg-org"
                        className="block text-sm font-medium text-stone-800 mb-1.5"
                      >
                        Organization / University *
                      </label>
                      <input
                        id="reg-org"
                        type="text"
                        value={organization}
                        onChange={(e) => {
                          setOrganization(e.target.value);
                          if (errors.organization)
                            setErrors({ ...errors, organization: undefined });
                        }}
                        placeholder="e.g., Metro Urban Lab"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-stone-950 focus:outline-none focus:ring-2 ${
                          errors.organization
                            ? 'border-rose-500 focus:ring-rose-500/20'
                            : 'border-stone-300 focus:border-blue-700 focus:ring-blue-700/15'
                        }`}
                      />
                      {errors.organization && (
                        <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.organization}</span>
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="reg-title"
                        className="block text-sm font-medium text-stone-800 mb-1.5"
                      >
                        Role / Designation *
                      </label>
                      <input
                        id="reg-title"
                        type="text"
                        value={jobTitle}
                        onChange={(e) => {
                          setJobTitle(e.target.value);
                          if (errors.jobTitle) setErrors({ ...errors, jobTitle: undefined });
                        }}
                        placeholder="e.g., Senior Policy Researcher"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-stone-950 focus:outline-none focus:ring-2 ${
                          errors.jobTitle
                            ? 'border-rose-500 focus:ring-rose-500/20'
                            : 'border-stone-300 focus:border-blue-700 focus:ring-blue-700/15'
                        }`}
                      />
                      {errors.jobTitle && (
                        <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.jobTitle}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* PART 2: Paper Presentation Upload Option */}
                <div id="paper-upload" className="space-y-5 pt-4 border-t border-stone-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700">
                        Section 02
                      </p>
                      <h3 className="font-display text-2xl font-bold text-stone-950 mt-0.5">
                        Paper Presentation Upload Option
                      </h3>
                    </div>

                    <div className="inline-flex p-1 bg-stone-100 rounded-xl border border-stone-200 self-start">
                      <button
                        type="button"
                        onClick={() => setIncludePaper(false)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          !includePaper
                            ? 'bg-white text-stone-950 shadow-xs'
                            : 'text-stone-600 hover:text-stone-950'
                        }`}
                      >
                        Attendee Only
                      </button>
                      <button
                        type="button"
                        onClick={() => setIncludePaper(true)}
                        className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          includePaper
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-stone-600 hover:text-stone-950'
                        }`}
                      >
                        Submit Paper Presentation
                      </button>
                    </div>
                  </div>

                  {includePaper ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 sm:p-6 space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="paper-title"
                            className="block text-sm font-medium text-stone-800 mb-1.5"
                          >
                            Paper Presentation Title *
                          </label>
                          <input
                            id="paper-title"
                            type="text"
                            value={paperTitle}
                            onChange={(e) => {
                              setPaperTitle(e.target.value);
                              if (errors.paperTitle)
                                setErrors({ ...errors, paperTitle: undefined });
                            }}
                            placeholder="e.g., Resilient Municipal Microgrids for Tier-2 Cities"
                            className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-stone-950 focus:outline-none focus:ring-2 ${
                              errors.paperTitle
                                ? 'border-rose-500 focus:ring-rose-500/20'
                                : 'border-stone-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                            }`}
                          />
                          {errors.paperTitle && (
                            <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{errors.paperTitle}</span>
                            </p>
                          )}
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="paper-track"
                            className="block text-sm font-medium text-stone-800 mb-1.5"
                          >
                            Submission Track
                          </label>
                          <select
                            id="paper-track"
                            value={paperTrackId}
                            onChange={(e) => setPaperTrackId(e.target.value as TrackId)}
                            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-stone-950 focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                          >
                            {CONFERENCE_TRACKS.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.number}. {t.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <div className="flex items-center justify-between mb-1.5">
                            <label
                              htmlFor="paper-abstract"
                              className="block text-sm font-medium text-stone-800"
                            >
                              Paper Abstract *
                            </label>
                            <span className="text-xs text-stone-500 font-mono tabular-nums">
                              {abstractText.trim().length} / 1500 chars
                            </span>
                          </div>
                          <textarea
                            id="paper-abstract"
                            rows={4}
                            maxLength={1500}
                            value={abstractText}
                            onChange={(e) => {
                              setAbstractText(e.target.value);
                              if (errors.abstractText)
                                setErrors({ ...errors, abstractText: undefined });
                            }}
                            placeholder="Summarize your research objectives, methodology, and key findings..."
                            className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-stone-950 focus:outline-none focus:ring-2 ${
                              errors.abstractText
                                ? 'border-rose-500 focus:ring-rose-500/20'
                                : 'border-stone-300 focus:border-emerald-700 focus:ring-emerald-700/15'
                            }`}
                          />
                          {errors.abstractText && (
                            <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{errors.abstractText}</span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* File Upload Dropzone */}
                      <div>
                        <span className="block text-sm font-medium text-stone-800 mb-1.5">
                          Upload Manuscript or Presentation File *
                        </span>

                        <input
                          ref={fileInputRef}
                          id="paper-file-input"
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx"
                          onChange={handleFileChange}
                          className="sr-only"
                        />

                        {uploadedFile ? (
                          <div className="rounded-xl border border-emerald-300 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-stone-950 truncate">
                                  {uploadedFile.name}
                                </p>
                                <p className="text-xs text-stone-500 font-mono tabular-nums mt-0.5">
                                  {formatFileSize(uploadedFile.size)} · Ready for submission
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {uploadedFilePreviewUrl && (
                                <a
                                  href={uploadedFilePreviewUrl}
                                  download={uploadedFile.name}
                                  className="px-3 py-1.5 text-xs font-semibold text-stone-700 bg-stone-100 rounded-lg hover:bg-stone-200 transition-colors"
                                >
                                  Verify File
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer"
                              >
                                Replace
                              </button>
                              <button
                                type="button"
                                onClick={handleRemoveFile}
                                aria-label="Remove uploaded paper file"
                                className="p-1.5 text-stone-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDraggingFile(true);
                            }}
                            onDragLeave={() => setIsDraggingFile(false)}
                            onDrop={handleDropFile}
                            onClick={() => fileInputRef.current?.click()}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                fileInputRef.current?.click();
                              }
                            }}
                            className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-colors ${
                              isDraggingFile
                                ? 'border-emerald-600 bg-emerald-100/50'
                                : errors.paperFile
                                  ? 'border-rose-400 bg-rose-50/40'
                                  : 'border-stone-300 bg-white hover:border-emerald-600'
                            }`}
                          >
                            <Upload className="w-7 h-7 text-emerald-700 mx-auto mb-2.5" />
                            <p className="text-sm font-semibold text-stone-900">
                              Click to upload or drag &amp; drop your paper file
                            </p>
                            <p className="text-xs text-stone-500 mt-1">
                              Accepted formats: PDF, DOC, DOCX, PPT, PPTX · Max size 15 MB
                            </p>
                          </div>
                        )}

                        {errors.paperFile && (
                          <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.paperFile}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 flex items-center justify-between gap-4">
                      <p className="text-sm text-stone-600">
                        Registering as a conference attendee without submitting a paper presentation.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIncludePaper(true)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <FileUp className="w-3.5 h-3.5" />
                        <span>Add Paper Upload</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Terms Agreement & Submit */}
                <div className="pt-4 border-t border-stone-200 space-y-5">
                  <div>
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agreed}
                        onChange={(e) => {
                          setAgreed(e.target.checked);
                          if (errors.agreed) setErrors({ ...errors, agreed: undefined });
                        }}
                        className="mt-1 w-4 h-4 rounded border-stone-300 text-blue-700 focus:ring-blue-700"
                      />
                      <span className="text-sm text-stone-600 leading-relaxed">
                        I confirm the delegate registration details{includePaper ? ' and uploaded paper presentation' : ''} are accurate and agree to the National Conference 2027 guidelines.
                      </span>
                    </label>
                    {errors.agreed && (
                      <p className="mt-1.5 text-xs text-rose-700 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.agreed}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isSubmitting ? 'Saving Registration...' : 'Complete Registration'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Right Summary Sidebar */}
              <aside className="lg:col-span-4 bg-[#FAF9F6] border-t lg:border-t-0 lg:border-l border-stone-200 p-6 sm:p-8 flex flex-col justify-between">
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-stone-500">
                    Live Submission Summary
                  </p>

                  <div className="p-4 rounded-xl bg-white border border-stone-200 space-y-2.5 text-xs">
                    <p className="font-semibold text-stone-900 text-sm">
                      Registration Checklist
                    </p>
                    <div className="flex items-center justify-between text-stone-700">
                      <span>Delegate Details</span>
                      <span className="font-semibold text-blue-700">
                        {fullName.trim() ? fullName.trim() : 'Pending'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-stone-700">
                      <span>Paper Presentation</span>
                      <span
                        className={`font-semibold ${
                          includePaper ? 'text-emerald-700' : 'text-stone-500'
                        }`}
                      >
                        {includePaper
                          ? uploadedFile
                            ? 'File Attached'
                            : 'Pending File'
                          : 'Attendee Only'}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1.5">
                    <p className="text-xs font-semibold text-rose-700">
                      Automatic Email Confirmation
                    </p>
                    <p className="text-xs text-stone-700 leading-relaxed">
                      Once registration is completed, the confirmation message will be sent automatically to{' '}
                      <span className="font-mono font-semibold text-stone-950 break-all">
                        {email.trim() || 'your registered email'}
                      </span>
                      .
                    </p>
                  </div>
                </div>

                <div className="mt-8 pt-5 border-t border-stone-200 text-xs text-stone-500 space-y-1.5">
                  <p>National Convention Center · March 18–20, 2027</p>
                  <p>All submissions are securely stored in the conference database.</p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
