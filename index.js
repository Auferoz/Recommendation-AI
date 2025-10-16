require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const recommendationsRouter = require('./src/routes/recommendations');
const { retrainModel } = require('./src/ml/trainer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Rutas
app.use('/api/recommendations', recommendationsRouter);

// Health check para Railway
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date() });
});

// Reentrenar modelo cada mes (día 1 a las 2 AM)
cron.schedule('0 2 1 * *', async () => {
    console.log('🔄 Reentrenando modelo mensual...');
    await retrainModel();
});

app.listen(PORT, () => {
    console.log(`🚀 API corriendo en puerto ${PORT}`);
});