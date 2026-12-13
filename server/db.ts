import fs from 'fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'path';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
export const DB_PATH = path.resolve(DATA_DIR, 'conference.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS admin_credentials (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    email TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS registrations (
    id TEXT PRIMARY KEY,
    registration_code TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    organization TEXT NOT NULL,
    job_title TEXT NOT NULL,
    has_paper INTEGER NOT NULL DEFAULT 0,
    paper_title TEXT,
    paper_track TEXT,
    paper_abstract TEXT,
    paper_file_name TEXT,
    paper_stored_name TEXT,
    paper_file_size INTEGER,
    paper_mime_type TEXT,
    email_sent_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

export interface AdminCredentialRow {
  id: number;
  email: string;
  password_salt: string;
  password_hash: string;
  created_at: string;
}

export interface RegistrationRow {
  id: string;
  registration_code: string;
  full_name: string;
  email: string;
  phone: string;
  organization: string;
  job_title: string;
  has_paper: number;
  paper_title: string | null;
  paper_track: string | null;
  paper_abstract: string | null;
  paper_file_name: string | null;
  paper_stored_name: string | null;
  paper_file_size: number | null;
  paper_mime_type: string | null;
  email_sent_at: string;
  created_at: string;
}

export interface NewRegistrationInput {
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
  paperStoredName: string | null;
  paperFileSize: number | null;
  paperMimeType: string | null;
  emailSentAt: string;
  createdAt: string;
}

export function getAdminCredential(): AdminCredentialRow | null {
  const row = db
    .prepare('SELECT id, email, password_salt, password_hash, created_at FROM admin_credentials WHERE id = 1')
    .get() as AdminCredentialRow | undefined;
  return row ?? null;
}

export function insertAdminCredential(
  email: string,
  passwordSalt: string,
  passwordHash: string,
  createdAt: string
): boolean {
  const result = db
    .prepare(
      `INSERT OR IGNORE INTO admin_credentials (id, email, password_salt, password_hash, created_at)
       VALUES (1, ?, ?, ?, ?)`
    )
    .run(email, passwordSalt, passwordHash, createdAt);
  return Number(result.changes) > 0;
}

export function insertRegistration(input: NewRegistrationInput): void {
  db.prepare(
    `INSERT INTO registrations (
      id, registration_code, full_name, email, phone, organization, job_title,
      has_paper, paper_title, paper_track, paper_abstract,
      paper_file_name, paper_stored_name, paper_file_size, paper_mime_type,
      email_sent_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    input.id,
    input.registrationCode,
    input.fullName,
    input.email,
    input.phone,
    input.organization,
    input.jobTitle,
    input.hasPaper ? 1 : 0,
    input.paperTitle,
    input.paperTrack,
    input.paperAbstract,
    input.paperFileName,
    input.paperStoredName,
    input.paperFileSize,
    input.paperMimeType,
    input.emailSentAt,
    input.createdAt
  );
}

export function listRegistrations(): RegistrationRow[] {
  return db
    .prepare(
      `SELECT id, registration_code, full_name, email, phone, organization, job_title,
              has_paper, paper_title, paper_track, paper_abstract,
              paper_file_name, paper_stored_name, paper_file_size, paper_mime_type,
              email_sent_at, created_at
       FROM registrations
       ORDER BY created_at DESC`
    )
    .all() as unknown as RegistrationRow[];
}

export function getRegistrationById(id: string): RegistrationRow | null {
  const row = db
    .prepare(
      `SELECT id, registration_code, full_name, email, phone, organization, job_title,
              has_paper, paper_title, paper_track, paper_abstract,
              paper_file_name, paper_stored_name, paper_file_size, paper_mime_type,
              email_sent_at, created_at
       FROM registrations
       WHERE id = ?`
    )
    .get(id) as RegistrationRow | undefined;
  return row ?? null;
}

export function deleteRegistrationById(id: string): RegistrationRow | null {
  const existing = getRegistrationById(id);
  if (!existing) return null;
  db.prepare('DELETE FROM registrations WHERE id = ?').run(id);
  return existing;
}
