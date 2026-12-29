import express from 'express';
import db from '../config/db.js';
import { ok , fail } from '../utils/response.js';
import { required } from '../utils/validate.js';
import {auth , allow} from '../middleware/auth.js';

const router = express.Router();
router.use(auth , allow('admin'));

router.get('/' , async(req , res) =>{
    try{
        
        const [rows] = await db.query(
            `SELECT * , (CURDATE() BETWEEN start_date AND end_date) AS is_open
            FROM topics
            ORDER BY id DESC`
        )
        ok(res , rows)

    }catch(e){
        fail(res,500 , e.message)
    }
})

router.post('/' , async(req,res)=>{
    try{
        const {title , description , start_date , end_date} = req.body

        const err = required(req.body , ['title' , 'start_date' , 'end_date']);
        if (err) return fail(res , 400 , err)
        if (start_date > end_date) {return fail(res , 400 ,'วันที่เริ่มต้นต้องไม่อยู่หลังวันสิ้นสุด')}

        const [result] = await db.query(
            `INSERT INTO topics
            (title , description , start_date , end_date) VALUES (? , ? , ? , ?)`,
            [
                title,
                description || null,
                start_date,
                end_date
            ]
        )
        ok(res, {id: result.insertId} , 'เพิ่มหัวข้อสำเร็จ' , 201)

    }catch(e){
        fail(res , 500 , e.message)
    }
})

router.put('/:id' , async(req , res) =>{
    try{
        const {title , description , start_date , end_date} = req.body
        const err = required(req.body , ['title' , 'start_date' , 'end_date'])
        if (err) return fail(res , 400 , err)
        if (start_date > end_date) {return fail(res , 400 , 'วันที่เริ่มต้นต้องไม่อยู่หลังวันสิ้นสุด')}

        const [result] = await db.query(
            `UPDATE topics
            SET title = ? , description = ? , start_date = ? ,  end_date = ? WHERE id = ?`,
            [
                title,
                description || null,
                start_date,
                end_date,
                req.params.id
            ]
        )
            if(result.affectedRows === 0) {
                const [rows] = await db.query(`SELECT id FROM topics WHERE id = ?`, [req.params.id])
                if (rows.length === 0) return fail(res , 404 , 'ไม่พบข้อมูล')
            }
            ok(res,null , 'แก้ไขข้อมูลสำเร็จ')
    
    }catch(e){
        fail(res,500,e.message)
    }
})

router.delete('/:id' , async(req,res) =>{
    try{
        const [rows] = await db.query(`SELECT id FROM topics WHERE id = ?`, [req.params.id])
        if (rows.length === 0) {
            return fail(res, 404 , 'ไม่พบหัวข้อ');
        }

        await db.query(
            `DELETE FROM committee_scores
            WHERE assignment_id IN (
            SELECT id FROM assignments WHERE topic_id = ?
            )`,
            [req.params.id]
        );
        await db.query('DELETE FROM topics WHERE id = ?' , [req.params.id]);

        ok(res , null , 'ลบหัวข้อสำเร็จ')
        
    }catch(e){
        fail(res , 500 , e.message)
    }
})

export default router