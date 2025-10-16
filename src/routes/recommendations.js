const express = require('express');
const router = express.Router();
const predictorService = require('../ml/predictor');
const sheetsService = require('../services/sheetsService');

// Endpoint principal para recomendar
router.post('/predict', async (req, res) => {
    try {
        const userData = req.body;
        
        // Validar entrada
        if (!userData.servicios || !userData.tipoHogar) {
            return res.status(400).json({ 
                error: 'Datos incompletos',
                required: ['servicios', 'tipoHogar', 'pisos', 'espacios', 'dispositivos', 'uso']
            });
        }

        // Obtener recomendación
        const recommendation = await predictorService.recommendPlan(userData);
        
        res.json({
            success: true,
            recommendation: recommendation,
            timestamp: new Date(),
        });
        
    } catch (error) {
        console.error('Error en predicción:', error);
        res.status(500).json({ error: 'Error generando recomendación' });
    }
});

// Endpoint para obtener estadísticas actuales
router.get('/stats', async (req, res) => {
    try {
        const spreadsheetId = process.env.SPREADSHEET_ID;
        const currentMonth = new Date().toLocaleDateString('es', { month: 'long' });
        
        const data = await sheetsService.getMonthlyData(spreadsheetId, currentMonth);
        
        res.json({
            success: true,
            month: currentMonth,
            topPlans: data.plans,
            patterns: data.patterns.slice(0, 10), // Top 10 patrones
        });
        
    } catch (error) {
        res.status(500).json({ error: 'Error obteniendo estadísticas' });
    }
});

// Endpoint para forzar reentrenamiento
router.post('/retrain', async (req, res) => {
    try {
        const { adminKey } = req.body;
        
        if (adminKey !== process.env.ADMIN_KEY) {
            return res.status(401).json({ error: 'No autorizado' });
        }
        
        // Aquí llamarías a tu función de reentrenamiento
        const result = await require('../ml/trainer').retrainModel();
        
        res.json({
            success: true,
            message: 'Modelo reentrenado exitosamente',
            metrics: result
        });
        
    } catch (error) {
        res.status(500).json({ error: 'Error reentrenando modelo' });
    }
});

module.exports = router;