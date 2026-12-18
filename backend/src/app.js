import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB, pool } from './config/database.js';

import authRouter from './routes/auth.routes.js';
import productRouter from './routes/product.routes.js';
import cartRouter from './routes/cart.routes.js';
import orderRouter from './routes/order.routes.js';

import { errorHandler } from './middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middleware
app.use(cors());

app.use('/api/auth', authRouter);

app.use(express.json());

app.use(
  '/uploads',
  express.static(path.resolve(__dirname, '../uploads'))
);

// API kiểm tra
app.get('/api/hello', (req, res) => {
  res.json({
    message: 'Hello from Node.js Backend!'
  });
});

// API sản phẩm
app.use('/api/products', productRouter);

// API giỏ hàng
app.use('/api/cart', cartRouter);

// API đơn hàng
app.use('/api/orders', orderRouter);

// Xử lý lỗi
app.use(errorHandler);

// Khởi động Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error(
      'Server startup failed:',
      error.message
    );

    await pool.end();
    process.exit(1);
  }
};

startServer();