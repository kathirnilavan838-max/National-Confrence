export type TrackId = 'civic' | 'climate' | 'digital' | 'culture';

export interface ConferenceTrack {
  id: TrackId;
  number: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  leadHall: string;
  sessionCount: number;
  accentHex: string;
  surfaceTintClass: string;
  textAccentClass: string;
  borderAccentClass: string;
  solidBgClass: string;
}

export interface Speaker {
  id: string;
  name: string;
  role: string;
  organization: string;
  trackId: TrackId;
  keynoteTitle: string;
  sessionTime: string;
  hall: string;
  bio: string;
  imagePath?: string;
  initials: string;
  backdropClass: string;
}

export interface ScheduleSession {
  id: string;
  day: 1 | 2 | 3;
  dayLabel: string;
  timeRange: string;
  title: string;
  speakerName: string;
  speakerOrg: string;
  trackId: TrackId;
  hall: string;
  format: 'Keynote' | 'Panel' | 'Workshop' | 'Fireside';
  summary: string;
}

export interface PassTier {
  id: 'student' | 'delegate' | 'patron';
  name: string;
  price: number;
  summary: string;
  features: string[];
  accentBgClass: string;
  accentTextClass: string;
  accentBorderClass: string;
  recommended?: boolean;
}

export type PresentationFormat = 'Oral Presentation' | 'Poster Showcase' | 'Panel Paper';

export interface PaperSubmission {
  paperTitle: string;
  format: PresentationFormat;
  trackId: TrackId;
  coAuthors: string;
  abstractText: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: string;
  uploadedAt: string;
}

export interface EmailConfirmationConfig {
  enabled: boolean;
  ccEmail: string;
  subject: string;
  customNote: string;
  dispatchedAt?: string;
  dispatchMethod?: 'auto' | 'mailto' | 'eml' | 'clipboard';
}

export interface RegistrationRecord {
  id: string;
  registrationCode: string;
  passTierId: PassTier['id'];
  passName: string;
  quantity: number;
  includeWorkshop: boolean;
  unitPrice: number;
  discountAmount: number;
  totalAmount: number;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  jobTitle: string;
  primaryTrack: TrackId;
  accessibilityNotes: string;
  paperSubmission: PaperSubmission | null;
  emailConfirmation: EmailConfirmationConfig;
  createdAt: string;
}
