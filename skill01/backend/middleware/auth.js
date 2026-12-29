import jwt from 'jsonwebtoken';
import { fail } from '../utils/response.js';

function auth(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return fail(res, 401, 'กรุณาเข้าสู่ระบบ');
    try{
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    }catch (e) {
        return fail(res, 401, 'Tokenไม่ถูกต้องหรือหมดอายุ');
    }
}

function allow(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) return fail(res, 403, 'ไม่มีสิทธิ์เข้าถึง');
        next();
    };
}

export { auth, allow };