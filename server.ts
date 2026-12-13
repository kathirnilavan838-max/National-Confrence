import 'dotenv/config';
import crypto from 'crypto';
import express, { Request, Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  AuthenticatedAdminRequest,
  claimFirstAdmin,
  getAdminAuthStatus,
  requireAdmin,
  signAdminToken,
  verifyAdminLogin,
} from './server/auth.ts';
import {
  deleteRegistrationById,
  getRegistrationById,
  insertRegistration,
  listRegistrations,
  UPLOADS_DIR,
} from './server/db.ts';
import { EXCEL_FILE_PATH, syncExcelWorkbook } from './server/excelExport.ts';

const PORT = 3000;
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.ppt', '.pptx']);
const VALID_TRACKS = new Set(['civic', 'climate', 'digital', 'culture']);
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
    const randomName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`;
    cb(null, randomName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Unsupported file format. Accepted: PDF, DOC, DOCX, PPT, PPTX.'));
      return;
    }
    cb(null, true);
  },
});

function generateRegistrationCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(crypto.randomInt(0, chars.length));
  }
  return `NC27-${suffix}`;
}

async function startServer() {
  // Ensure the Excel file exists and reflects current DB rows on startup
  await syncExcelWorkbook();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // ==========================================
  // Public Admin Auth Status, Setup & Login
  // ==========================================
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    res.json(getAdminAuthStatus());
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      res.status(400).json({ error: 'Please provide a valid admin email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    const result = claimFirstAdmin(trimmedEmail, password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const token = signAdminToken(result.email);
    res.status(201).json({
      token,
      admin: { email: result.email },
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const result = verifyAdminLogin(email, password);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }

    const token = signAdminToken(result.email);
    res.json({
      token,
      admin: { email: result.email },
    });
  });

  app.get(
    '/api/admin/me',
    requireAdmin,
    (req: AuthenticatedAdminRequest, res: Response) => {
      res.json({ admin: req.admin });
    }
  );

  // ==========================================
  // Public Visitor Registration Route (No Login Required)
  // ==========================================
  app.post('/api/registrations', (req: Request, res: Response) => {
    upload.single('paperFile')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        const message =
          uploadErr instanceof Error ? uploadErr.message : 'File upload failed.';
        res.status(400).json({ error: message });
        return;
      }

      const uploadedFile = req.file;
      const cleanupUploadedFile = () => {
        if (uploadedFile) {
          const resolved = path.resolve(UPLOADS_DIR, path.basename(uploadedFile.filename));
          if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
            fs.unlinkSync(resolved);
          }
        }
      };

      try {
        const body = req.body ?? {};
        const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim() : '';
        const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
        const organization =
          typeof body.organization === 'string' ? body.organization.trim() : '';
        const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim() : '';
        const includePaper =
          body.includePaper === 'true' || body.includePaper === true;

        if (fullName.length < 2 || fullName.length > 120) {
          cleanupUploadedFile();
          res.status(400).json({ error: 'Full name must be between 2 and 120 characters.' });
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
          cleanupUploadedFile();
          res.status(400).json({ error: 'Please provide a valid email address.' });
          return;
        }
        if (phone.replace(/\D/g, '').length < 7 || phone.length > 40) {
          cleanupUploadedFile();
          res.status(400).json({ error: 'Please provide a valid phone number.' });
          return;
        }
        if (organization.length < 2 || organization.length > 160) {
          cleanupUploadedFile();
          res.status(400).json({ error: 'Please provide a valid organization or university.' });
          return;
        }
        if (jobTitle.length < 2 || jobTitle.length > 120) {
          cleanupUploadedFile();
          res.status(400).json({ error: 'Please provide a valid role or designation.' });
          return;
        }

        let paperTitle: string | null = null;
        let paperTrack: string | null = null;
        let paperAbstract: string | null = null;

        if (includePaper) {
          const titleStr =
            typeof body.paperTitle === 'string' ? body.paperTitle.trim() : '';
          const trackStr =
            typeof body.paperTrackId === 'string' && VALID_TRACKS.has(body.paperTrackId)
              ? body.paperTrackId
              : 'civic';
          const abstractStr =
            typeof body.abstractText === 'string' ? body.abstractText.trim() : '';

          if (titleStr.length < 5 || titleStr.length > 250) {
            cleanupUploadedFile();
            res.status(400).json({
              error: 'Paper title must be between 5 and 250 characters.',
            });
            return;
          }
          if (abstractStr.length < 30 || abstractStr.length > 2000) {
            cleanupUploadedFile();
            res.status(400).json({
              error: 'Paper abstract must be between 30 and 2000 characters.',
            });
            return;
          }
          if (!uploadedFile) {
            res.status(400).json({
              error: 'Please attach a paper presentation file (.pdf, .doc, .docx, .ppt, .pptx).',
            });
            return;
          }
          paperTitle = titleStr;
          paperTrack = trackStr;
          paperAbstract = abstractStr;
        } else if (uploadedFile) {
          cleanupUploadedFile();
        }

        const nowIso = new Date().toISOString();
        const id = crypto.randomUUID();
        const registrationCode = generateRegistrationCode();

        insertRegistration({
          id,
          registrationCode,
          fullName,
          email,
          phone,
          organization,
          jobTitle,
          hasPaper: includePaper,
          paperTitle,
          paperTrack,
          paperAbstract,
          paperFileName: includePaper && uploadedFile ? uploadedFile.originalname : null,
          paperStoredName: includePaper && uploadedFile ? uploadedFile.filename : null,
          paperFileSize: includePaper && uploadedFile ? uploadedFile.size : null,
          paperMimeType: includePaper && uploadedFile ? uploadedFile.mimetype : null,
          emailSentAt: nowIso,
          createdAt: nowIso,
        });

        await syncExcelWorkbook();

        // Return ONLY the newly submitted visitor's confirmation details
        res.status(201).json({
          registration: {
            id,
            registrationCode,
            fullName,
            email,
            phone,
            organization,
            jobTitle,
            primaryTrack: paperTrack ?? 'civic',
            paperSubmission:
              includePaper && uploadedFile && paperTitle && paperTrack && paperAbstract
                ? {
                    paperTitle,
                    format: 'Oral Presentation',
                    trackId: paperTrack,
                    coAuthors: '',
                    abstractText: paperAbstract,
                    fileName: uploadedFile.originalname,
                    fileSizeBytes: uploadedFile.size,
                    fileType: uploadedFile.mimetype,
                    uploadedAt: nowIso,
                  }
                : null,
            emailConfirmation: {
              enabled: true,
              ccEmail: '',
              subject: `National Conference 2027 Registration Confirmation (${registrationCode})`,
              customNote: '',
              dispatchedAt: nowIso,
              dispatchMethod: 'auto',
            },
            createdAt: nowIso,
          },
        });
      } catch (err) {
        cleanupUploadedFile();
        console.error('Failed to save registration:', err);
        res.status(500).json({ error: 'Unable to save registration. Please try again.' });
      }
    });
  });

  // ==========================================
  // Admin-Only Protected Database & Excel Routes
  // ==========================================
  app.get(
    '/api/admin/registrations',
    requireAdmin,
    (_req: AuthenticatedAdminRequest, res: Response) => {
      const rows = listRegistrations();
      const registrations = rows.map((row) => ({
        id: row.id,
        registrationCode: row.registration_code,
        fullName: row.full_name,
        email: row.email,
        phone: row.phone,
        organization: row.organization,
        jobTitle: row.job_title,
        hasPaper: row.has_paper === 1,
        paperTitle: row.paper_title,
        paperTrack: row.paper_track,
        paperAbstract: row.paper_abstract,
        paperFileName: row.paper_file_name,
        paperFileSize: row.paper_file_size,
        emailSentAt: row.email_sent_at,
        createdAt: row.created_at,
      }));

      res.json({
        totalCount: registrations.length,
        paperCount: registrations.filter((r) => r.hasPaper).length,
        registrations,
      });
    }
  );

  app.delete(
    '/api/admin/registrations/:id',
    requireAdmin,
    async (req: AuthenticatedAdminRequest, res: Response) => {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Invalid registration ID.' });
        return;
      }

      const deleted = deleteRegistrationById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Registration not found.' });
        return;
      }

      if (deleted.paper_stored_name) {
        const resolved = path.resolve(
          UPLOADS_DIR,
          path.basename(deleted.paper_stored_name)
        );
        if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
          fs.unlinkSync(resolved);
        }
      }

      await syncExcelWorkbook();
      res.json({ ok: true });
    }
  );

  app.get(
    '/api/admin/export.xlsx',
    requireAdmin,
    async (_req: AuthenticatedAdminRequest, res: Response) => {
      try {
        await syncExcelWorkbook();
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="National-Conference-2027-Registrations.xlsx"'
        );
        res.sendFile(EXCEL_FILE_PATH);
      } catch (err) {
        console.error('Excel export failed:', err);
        res.status(500).json({ error: 'Failed to generate Excel export.' });
      }
    }
  );

  app.get(
    '/api/admin/registrations/:id/paper',
    requireAdmin,
    (req: AuthenticatedAdminRequest, res: Response) => {
      const id = String(req.params.id || '').trim();
      const row = getRegistrationById(id);
      if (!row || !row.paper_stored_name || !row.paper_file_name) {
        res.status(404).json({ error: 'Paper file not found.' });
        return;
      }

      const safeStoredName = path.basename(row.paper_stored_name);
      const resolvedPath = path.resolve(UPLOADS_DIR, safeStoredName);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden file path.' });
        return;
      }
      if (!fs.existsSync(resolvedPath)) {
        res.status(404).json({ error: 'Uploaded file is missing on server.' });
        return;
      }

      res.download(resolvedPath, row.paper_file_name);
    }
  );

  // ==========================================
  // Vite Dev Middleware / Production Static Serve
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
