const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadRoot = path.join(__dirname, '..', 'uploads');
const avatarsDir = path.join(uploadRoot, 'avatars');
const attachmentsDir = path.join(uploadRoot, 'attachments');

[uploadRoot, avatarsDir, attachmentsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const maxBytes = (parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 10) * 1024 * 1024;

const createStorage = (targetDir) =>
  multer.diskStorage({
    destination: (req, file, cb) => cb(null, targetDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
      cb(null, `${unique}${ext}`);
    },
  });

const imageMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const attachmentMimeTypes = [
  ...imageMimeTypes,
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/json',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];

const uploadAvatar = multer({
  storage: createStorage(avatarsDir),
  limits: { fileSize: Math.min(maxBytes, 5 * 1024 * 1024) },
  fileFilter: (req, file, cb) => {
    if (imageMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Only JPEG, PNG, WEBP, and GIF images are allowed for avatars.');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

const uploadAttachment = multer({
  storage: createStorage(attachmentsDir),
  limits: { fileSize: maxBytes },
  fileFilter: (req, file, cb) => {
    if (attachmentMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const err = new Error('Unsupported file type. Upload images, PDFs, docs, spreadsheets, text, JSON, or ZIP files.');
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

module.exports = { uploadAvatar, uploadAttachment, avatarsDir, attachmentsDir };
