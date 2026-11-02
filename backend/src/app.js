const express = require('express');
const cors = require('cors');

const app = express();

//Middleware
app.use(cors());
app.use(express.json());

//Api Kiem Tra
app.get('/api/hello', (req, res) => {
    res.json({
        message: 'Hello from Node.js Backend!'
    });
});

//Khoi dong Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});