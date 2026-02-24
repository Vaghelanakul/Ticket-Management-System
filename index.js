require('dotenv').config();
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const { connectDB, swaggerSpec } = require('./config');
const { authRoutes, userRoutes, ticketRoutes, commentRoutes } = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/tickets', ticketRoutes);
app.use('/comments', commentRoutes);

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Internal server error' });
});

const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        console.log(`API Documentation: http://localhost:${PORT}/docs`);
    });
};

startServer();
