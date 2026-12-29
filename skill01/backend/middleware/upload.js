import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
    destination: dir,
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname).toLowerCase()),
});

const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
const maxFileSize = 20 * 1024 * 1024;

const upload = multer({
    storage,
    limits: { fileSize: maxFileSize },
    fileFilter: (req, file, cb) => {
        if (allowed.includes(path.extname(file.originalname).toLowerCase())) return cb(null, true);
        cb(new Error('รับเฉพาะไฟล์ PDF, JPG, PNG'));
    },
});

export default upload;