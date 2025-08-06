const request = require('supertest');
const app = require('../app');
const path = require('path');
const fs = require('fs');

describe('POST /upload-progreso', () => {
    it('Debe aceptar un archivo Excel válido', async () => {
        const filePath = path.join(__dirname, 'files', 'plan_de_estudios.xlsx');
        const res = await request(app)
            .post('/upload-progreso')
            .attach('file', filePath);

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('cursos');
        expect(res.body).toHaveProperty('prerrequisitos');
        expect(res.body).toHaveProperty('parametros');
    });

    it('Debe retornar error si no se envía archivo', async () => {
        const res = await request(app)
            .post('/upload-progreso');

        expect(res.statusCode).toBe(400);
        expect(res.body).toHaveProperty('message');
    });
});

describe('POST /progress-simulator', () => {
    it('Debe simular correctamente el progreso de estudiantes', async () => {
        const data = {
            cursos: [
                { codigo: "MAT101", nombre: "Álgebra I", creditos: 6, periodo: 1, tel: "420", tipo: 1, tasa: 0.2 }
            ],
            prerrequisitos: [],
            totalPeriodos: 1,
            cantidad: 5
        };

        const res = await request(app)
            .post('/progress-simulator')
            .send(data)
            .set('Content-Type', 'application/json');

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('estudiantes');
        expect(res.body).toHaveProperty('resumenSemestres');
    });

    it('Debe retornar error si faltan campos requeridos', async () => {
        const res = await request(app)
            .post('/progress-simulator')
            .send({ cantidad: 5 }) // falta cursos, prerrequisitos, totalPeriodos
            .set('Content-Type', 'application/json');

        expect(res.statusCode).toBe(400);
        expect(res.body).toHaveProperty('message');
    });
});