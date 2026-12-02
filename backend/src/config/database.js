
import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

export const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
});

// Kiểm tra kết nối PostgreSQL
export const connectDB = async () => {
    try {
        const result = await pool.query(`
            SELECT
                current_database() AS database_name,
                current_user AS database_user
        `);

        console.log('PostgreSQL connected successfully!');
        console.log('Database:', result.rows[0].database_name);
        console.log('User:', result.rows[0].database_user);

    } catch (error) {
        console.error('PostgreSQL connection failed:', error.message);
        throw error;
    }
};

// Xử lý lỗi kết nối trên các client đang rảnh
pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL pool error:', error.message);
});
