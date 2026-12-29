import mysql from 'mysql2/promise';
const pool = mysql.createPool({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password:'@Ump_27082525',
    database:'evaluation'
});
export default pool;