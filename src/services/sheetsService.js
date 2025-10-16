const { google } = require('googleapis');

class SheetsService {
    constructor() {
        this.auth = new google.auth.GoogleAuth({
            credentials: {
                client_email: process.env.GOOGLE_CLIENT_EMAIL,
                private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            },
            scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
        });
        
        this.sheets = google.sheets({ version: 'v4', auth: this.auth });
    }

    async getMonthlyData(spreadsheetId, sheetName) {
        try {
            const response = await this.sheets.spreadsheets.values.get({
                spreadsheetId,
                range: `${sheetName}!A1:Z1000`,
            });

            return this.processSheetData(response.data.values);
        } catch (error) {
            console.error('Error leyendo sheets:', error);
            throw error;
        }
    }

    processSheetData(rows) {
        const data = {
            plans: {},
            patterns: [],
            metrics: {}
        };

        // Procesar planes más vendidos (fila 1)
        if (rows[1]) {
            data.plans.mono = this.extractPlanInfo(rows[1][2]);
            data.plans.duo = this.extractPlanInfo(rows[1][3]);
            data.plans.triple = this.extractPlanInfo(rows[1][4]);
        }

        // Procesar patrones de respuestas
        const questionMappings = [
            { row: 6, name: 'servicios', options: ['INT', 'INT,TV', 'INT,TV,TLF'] },
            { row: 8, name: 'tipoHogar', options: ['CASA', 'DEPTO'] },
            { row: 10, name: 'pisos', options: ['1P', '2P'] },
            { row: 12, name: 'espacios', options: ['1E', '2E', '3E', '4E', '5E'] },
            { row: 14, name: 'dispositivos', options: ['L8', 'E8Y16', 'M8'] },
            { row: 16, name: 'uso', options: ['BASICO', 'MEDIO', 'ALTO'] },
            { row: 18, name: 'disney', options: ['SI', 'NO'] },
        ];

        questionMappings.forEach(q => {
            const row = rows[q.row];
            if (row) {
                const totalClicks = parseInt(row[7]) || 0;
                q.options.forEach((option, i) => {
                    const clicks = parseInt(row[2 + i]) || 0;
                    const ctr = totalClicks > 0 ? (clicks / totalClicks) * 100 : 0;
                    
                    data.patterns.push({
                        question: q.name,
                        option: option,
                        clicks: clicks,
                        ctr: parseFloat(ctr.toFixed(2)),
                        total: totalClicks
                    });
                });
            }
        });

        return data;
    }

    extractPlanInfo(planString) {
        if (!planString) return null;
        const parts = planString.split(' - ');
        return {
            name: parts[0],
            clicks: parseInt(parts[1]) || 0,
            popularity: parseFloat(parts[2]) || 0
        };
    }
}

module.exports = new SheetsService();