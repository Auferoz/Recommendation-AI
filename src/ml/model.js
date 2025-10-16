const brain = require('brain.js');

class PlanRecommenderModel {
    constructor() {
        this.network = new brain.NeuralNetwork({
            hiddenLayers: [20, 15, 10],
            activation: 'sigmoid',
            learningRate: 0.3
        });
        
        this.planMappings = {
            'internet-fibra-600-megas': 0,
            'internet-fibra-800-megas': 1,
            'internet-fibra-giga': 2,
            'duo-pack-fibra-500-tv-lite': 3,
            'duo-pack-fibra-800-tv-lite': 4,
            'duo-pack-fibra-800-tv-full': 5,
            'triple-pack-fibra-500-tv-lite': 6,
            'triple-pack-fibra-800-tv-full': 7,
            // ... más planes
        };
        
        this.reverseMappings = Object.fromEntries(
            Object.entries(this.planMappings).map(([k, v]) => [v, k])
        );
    }

    // Convertir respuestas de usuario a vector de entrada
    encodeUserInput(userData) {
        const encoding = {
            // Servicios (one-hot encoding)
            servicios_int: userData.servicios?.includes('INT') ? 1 : 0,
            servicios_tv: userData.servicios?.includes('TV') ? 1 : 0,
            servicios_tlf: userData.servicios?.includes('TLF') ? 1 : 0,
            
            // Tipo hogar
            hogar_casa: userData.tipoHogar === 'CASA' ? 1 : 0,
            hogar_depto: userData.tipoHogar === 'DEPTO' ? 1 : 0,
            
            // Pisos
            pisos_1: userData.pisos === '1P' ? 1 : 0,
            pisos_2: userData.pisos === '2P' ? 1 : 0,
            
            // Espacios (normalizado 0-1)
            espacios: this.normalizeEspacios(userData.espacios),
            
            // Dispositivos
            dispositivos_bajo: userData.dispositivos === 'L8' ? 1 : 0,
            dispositivos_medio: userData.dispositivos === 'E8Y16' ? 1 : 0,
            dispositivos_alto: userData.dispositivos === 'M8' ? 1 : 0,
            
            // Uso
            uso_basico: userData.uso === 'BASICO' ? 1 : 0,
            uso_medio: userData.uso === 'MEDIO' ? 1 : 0,
            uso_alto: userData.uso === 'ALTO' ? 1 : 0,
            
            // Disney
            disney: userData.disney === 'SI' ? 1 : 0
        };
        
        return Object.values(encoding);
    }

    normalizeEspacios(espacios) {
        const mapping = { '1E': 0.2, '2E': 0.4, '3E': 0.6, '4E': 0.8, '5E': 1.0 };
        return mapping[espacios] || 0.5;
    }

    // Entrenar el modelo con datos históricos
    train(trainingData) {
        const formattedData = trainingData.map(item => ({
            input: this.encodeUserInput(item.input),
            output: this.encodePlanOutput(item.recommendedPlan)
        }));
        
        return this.network.train(formattedData, {
            iterations: 20000,
            errorThresh: 0.005,
            log: true,
            logPeriod: 1000
        });
    }

    encodePlanOutput(planName) {
        const output = new Array(Object.keys(this.planMappings).length).fill(0);
        const index = this.planMappings[planName];
        if (index !== undefined) {
            output[index] = 1;
        }
        return output;
    }

    // Predecir el mejor plan
    predict(userData) {
        const input = this.encodeUserInput(userData);
        const output = this.network.run(input);
        
        // Obtener top 3 planes recomendados
        const predictions = Object.entries(output)
            .map(([index, confidence]) => ({
                plan: this.reverseMappings[index],
                confidence: confidence
            }))
            .sort((a, b) => b.confidence - a.confidence)
            .slice(0, 3);
        
        return predictions;
    }

    // Guardar/cargar modelo
    toJSON() {
        return this.network.toJSON();
    }

    fromJSON(json) {
        this.network.fromJSON(json);
    }
}

module.exports = PlanRecommenderModel;