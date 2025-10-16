const PlanRecommenderModel = require('./model');
const fs = require('fs').promises;
const path = require('path');

class PredictorService {
    constructor() {
        this.model = new PlanRecommenderModel();
        this.historicalPatterns = null;
        this.loadModel();
    }

    async loadModel() {
        try {
            const modelPath = path.join(__dirname, '../../models/trained_model.json');
            const modelData = await fs.readFile(modelPath, 'utf-8');
            this.model.fromJSON(JSON.parse(modelData));
            
            const patternsPath = path.join(__dirname, '../../models/historical_patterns.json');
            const patternsData = await fs.readFile(patternsPath, 'utf-8');
            this.historicalPatterns = JSON.parse(patternsData);
        } catch (error) {
            console.log('⚠️ Modelo no encontrado, usando predicción basada en reglas');
        }
    }

    async recommendPlan(userData) {
        const recommendations = {
            primary: null,
            alternatives: [],
            confidence: 0,
            method: 'hybrid',
            reasoning: '',
            metrics: {}
        };

        // 1. Predicción con ML
        if (this.model) {
            const mlPredictions = this.model.predict(userData);
            recommendations.primary = mlPredictions[0].plan;
            recommendations.alternatives = mlPredictions.slice(1).map(p => p.plan);
            recommendations.confidence = mlPredictions[0].confidence;
            recommendations.method = 'ml';
        }

        // 2. Validación con patrones históricos
        const patternKey = this.buildPatternKey(userData);
        const historicalMatch = this.historicalPatterns?.[patternKey];
        
        if (historicalMatch) {
            // Si hay un patrón histórico muy fuerte, puede override ML
            if (historicalMatch.ctr > 40 && historicalMatch.confidence > 0.9) {
                recommendations.primary = historicalMatch.plan;
                recommendations.confidence = historicalMatch.confidence;
                recommendations.method = 'historical_override';
            }
            
            recommendations.metrics = {
                historicalCTR: historicalMatch.ctr,
                historicalConversions: historicalMatch.conversions
            };
        }

        // 3. Generar reasoning
        recommendations.reasoning = this.generateReasoning(userData, recommendations);

        return recommendations;
    }

    buildPatternKey(userData) {
        const services = userData.servicios.join(',');
        const hogar = userData.tipoHogar;
        const pisos = userData.pisos;
        const espacios = userData.espacios;
        const dispositivos = userData.dispositivos;
        const uso = userData.uso;
        const disney = userData.disney === 'SI' ? '_SI' : '';
        
        return `${services}_${hogar}_${pisos}_${espacios}_${dispositivos}_${uso}${disney}`;
    }

    generateReasoning(userData, recommendations) {
        const reasons = [];
        
        if (userData.servicios.includes('TV') && userData.servicios.includes('TLF')) {
            reasons.push('Paquete completo para máximo ahorro');
        }
        
        if (userData.tipoHogar === 'CASA' && userData.pisos === '2P') {
            reasons.push('Cobertura optimizada para casa de múltiples pisos');
        }
        
        if (userData.dispositivos === 'M8') {
            reasons.push('Alta capacidad para múltiples dispositivos simultáneos');
        }
        
        if (userData.uso === 'ALTO') {
            reasons.push('Máxima velocidad para uso intensivo');
        }
        
        if (recommendations.metrics?.historicalCTR > 30) {
            reasons.push(`${Math.round(recommendations.metrics.historicalCTR)}% de usuarios similares eligieron este plan`);
        }
        
        return reasons.join('. ');
    }
}

module.exports = new PredictorService();