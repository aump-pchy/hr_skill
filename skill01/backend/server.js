import express from "express";
import pool from "./db.js";
const app = express();
app.use(express.json());
const PORT = 3000;



app.post('/evaluatees',async (req,res)=>{
    try{
        const{name,department} = req.body;
        const [result] = await pool.query(
            'INSERT INTO evalutees (name,department) VALUES (?,?)',
            [name,department]
        );
        res.status(201).json({message:"เพิ่มข้อมูลแล้ว",id:result.insertId});
    }catch(err){
        res.status(500).json({
            status: "Server Error",
            message: err.message
        })
    }
})


app.get("/evaluatees",async (req,res)=>{
    try{
        const [rows] = await pool.query('SELECT * FROM evalutees');
        res.status(200).json(rows);
    }catch(err){
        res.status(500).json({
            status: "Server Error",
            message: err.message
        });
    }
});

app.get("/evaluatees/:id",async(req,res)=>{
    const id = Number(req.params.id);
    try{
        const [rows] = await pool.query(
            'SELECT * FROM evalutees WHERE id = ?',
            id
        );
        if(rows.length === 0){
            res.status(404).json({message:"ไม่พบข้อมูล"});
        } else {
            res.status(200).json(rows[0]);
        }
    }catch(err){
        res.status(500).json({
            status: "Server Error",
            message: err.message
        });
    }
});

app.get("/health",(req,res)=>{
    res.status(200).json({
        status: "OK",
        message: "Server is running"
    });
})


app.listen(PORT, (()=>{
    console.log(`Server is running on http://localhost:${PORT}`);
}));