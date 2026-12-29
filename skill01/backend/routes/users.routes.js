import express from 'express';
import db from '../config/db.js';
import { ok , fail } from '../utils/response.js';
import { required } from '../utils/validate.js';
import {DEFAULT_PASSWORD , hashPassword} from '../utils/password.js';
import {auth , allow} from '../middleware/auth.js';

const router = express.Router();
router.use(auth , allow('admin'));

router.get('/' , async(req , res) =>{
    try{

    const [rows] = await db.query(
        `SELECT id , username , full_name , email , phone , position , role
        FROM users
        WHERE role = ?
        ORDER BY id`,
        [req.query.role || 'evaluatee']
    )  
    ok(res , rows)

    }catch(e){
        fail(res , 500 , e.message)
    }
})

router.post('/' , async(req , res)=>{
    try{

        const err = required(req.body , ['username' , 'full_name' , 'role']);
        if (err) return fail(res , 400 , err)
        if (!['evaluatee' , 'committee'].includes(req.body.role)) {
            return fail(res,400 , 'role ต้องเป็น eva หรือ com')
        }

        const {username , full_name , email , phone , position , role} = req.body;
        const [result] = await db.query(
            `INSERT INTO users
            (username , password_hash , full_name , email , phone , position , role , must_change_password) VALUES (? , ? , ? , ? , ? , ? , ? , 1)`,
            [
                username,
                hashPassword(DEFAULT_PASSWORD),
                full_name,
                email || null,
                phone || null,
                position || null,
                role
            ]
        )
        ok(res , {id: result.insertId} , 'เพิ่มชื่อผู้ใช้สำเร็จ' , 201)

    }catch(e){
        if (e.code === 'ER_DUP_ENTRY') return fail(res , 400 , 'มีชื่อผู้ใช้นี้เเล้ว')
        fail(res , 500 , e.message)
    }
})

router.put('/:id' , async(req , res) =>{
    try{

        const err = required(req.body , ['username' , 'full_name' , 'role']);
        if (err) return fail(res , 400 ,err);
        if (!['evaluatee' , 'committee'].includes(req.body.role)) {
            return fail(res , 400 , 'role ต้องเป็น eva หรือ com')
        }

        const {username , full_name , email , phone , position , role} = req.body
        const [result] = await db.query(
            `UPDATE users 
            SET username = ? , full_name = ? , email = ? , phone = ? , position = ? , role = ? WHERE id =?`,
            [
                username ,
                full_name,
                email || null,
                phone || null ,
                position || null ,
                role,
                req.params.id
         ]
        )
        if (result.affectedRows === 0) {
            const [rows] = await db.query(`SELECT id FROM users WHERE id = ?` , [req.params.id])
            if (!rows.length) return fail(res , 404 , 'ไม่พบผู้ใช้งาน')
        }
        ok(res , null , 'แก้ไขผู้ใช้สำเร็จ')

    }catch(e){
        if(e.code === 'ER_DUP_ENTRY') return fail(res , 400 , 'มีชื่อผู้ใช้นี้เเล้ว')
        fail(res , 500 , e.message)
    }
})

router.delete('/:id' , async(req , res) => {
    try{
        
        const [result] = await db.query(
            `DELETE FROM users WHERE id = ?` , [req.params.id]
        )
        if (result.affectedRows === 0 ) return fail(res,404, 'ไม่พบผู้ใช้ที่ต้องการลบ')
        ok(res , null , 'ลบข้อมูลสำเร็จ' , 200)

    }catch(e){
        fail(res , 500 , e.message)
    }
})

router.put('/:id/reset-password' , async(req , res) =>{
    try{
        const [result] = await db.query(
            `UPDATE users
            SET password_hash = ? , must_change_password = 1 
            WHERE id = ?` ,
            [
                hashPassword(DEFAULT_PASSWORD),
                req.params.id
            ]
        )
        if (result.affectedRows === 0) return fail(res , 404 , 'ไม่พบข้อมูล')
        ok(res , null , 'รีเซ็ตรหัสผ่านสำเร็จ')
    }catch(e){
        fail(res , 500 , e.message)
    }
})

export default router;