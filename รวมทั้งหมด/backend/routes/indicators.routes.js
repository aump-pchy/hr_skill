import express from 'express';
import db from '../config/db.js';
import { ok , fail } from '../utils/response.js';
import { required } from '../utils/validate.js';
import {auth , allow} from '../middleware/auth.js';

const router = express.Router();
router.use(auth , allow('admin'));

router.get('/' , async(req , res) =>{
    try{

        const topic_id = req.query.topic_id;
        if(!topic_id) return fail(res,400,'กรุณาระบุ topicId');

        const[rows] = await db.query(
            `SELECT * FROM indicators WHERE topic_id = ?
            ORDER BY id`,
            [topic_id]
        );
        ok(res , rows)

    }catch(e){
        fail(res,500,e.message)
    }
})

router.post('/' , async (req , res ) => {
    try{
        const {topic_id , name , detail , weight , eval_type , evidence_note} = req.body;

        const err = required(req.body , ['topic_id' , 'name' , 'weight' , 'eval_type']);
        if(err) return fail(res,400,err);
        if(isNaN(weight) || Number(weight) <0) {
            return fail(res , 400 , 'น้ำหนักคะแนนต้องเป็นตัวเลขตั้งแต่ 0 ขั้นไป');
        }

        if(eval_type !== 'yes_no' && eval_type !== 'scale_4') {
            return fail(res , 400 , 'eval_type ต้องเป็น yes_no หรือ scale_4');
        }

        const [result] = await db.query(
            `INSERT INTO indicators (topic_id , name , detail , weight , eval_type , evidence_note)
            VALUES (? , ? , ? , ? , ? , ?)`,
            [
                topic_id ,
                name,
                detail || null,
                weight,
                eval_type,
                evidence_note || null
            ]
        )
        ok(res , {id: result.insertId} , 'เพิ่มตัวชี้วัดสำเร็จ' , 201)
    }catch(e){
        fail(res , 500 , e.message);
    }
});

router.put('/:id' , async(req,res) =>{
    try{
        const {topic_id , name , detail , weight , eval_type , evidence_note} = req.body

        const err = required(req.body , ['topic_id' , 'name' , 'weight' , 'eval_type']) 
        if(err) return fail(res, 400 , err)
        if(isNaN(weight) || Number(weight) <0) {
            return fail (res , 400 , 'น้ำหนักต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป')
        }
        if (eval_type !== 'yes_no' && eval_type !== 'scale_4'){
            return fail(res , 400 , 'eval_type ต้องเป็น yes_no หรือ scale_4')
        }

        const [result] = await db.query(
            `UPDATE indicators 
            SET topic_id = ? , name = ?  ,detail = ? , weight = ? , eval_type = ? , evidence_note = ?
            WHERE id = ?`,
            [
                topic_id ,
                name,
                detail || null,
                weight,
                eval_type,
                evidence_note || null,
                req.params.id
            ]
        )

        if(result.affectedRows === 0) {
            const[rows] = await db.query(`SELECT id FROM indicators WHERE id = ? `, [req.params.id])
            if (rows.length === 0) {
                return fail(res , 404 , 'ไม่พบตัวชี้วัด')
            }
        }
        ok(res , null , 'แก้ไขตัวชี้วัดสำเร็จ' , 200)

    }catch(e){
        fail(res , 500 , e.message)
    }
})

router.delete('/:id' , async(req , res) =>{
    try{
        const [result] = await db.query('DELETE FROM indicators WHERE id = ?', [req.params.id])
        if (result.affectedRows === 0) return fail(res, 404, 'ไม่พบตัวชี้วัด')
        ok(res,null,'ลบตัวชี้วัดสำเร็จ')
    }catch(e){
        fail(res , 500 , e.message)
    }
})

export default router;