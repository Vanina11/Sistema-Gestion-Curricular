const request = require('supertest');
const app = require('../app');

describe('GET /get-malla-students/:mallaID', () => {
    it('Debe retornar la malla en formato JSON si el ID existe', async () => {
        const mallaID = 'plan_de_estudios'; 
        const res = await request(app).get(`/get-malla-students/${mallaID}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('cursos');
        expect(res.body).toHaveProperty('prerrequisitos');
        expect(res.body).toHaveProperty('parametros');
    });

    it('Debe retornar 404 si la malla no existe', async () => {
        const res = await request(app).get('/get-malla-students/malla-inexistente');

        expect(res.statusCode).toBe(404);
        expect(res.body).toHaveProperty('message');
    });
});

describe('POST /students-simulator/:mallaID', () => {
    it('Debe simular correctamente si se entregan cursos y semestres válidos', async () => {
        const mallaID = 'plan_de_estudios';
        const body = {
            cursos: [
                "10138", "10139", "10140", "13300", "10141", "10142", "10143", "10144",
                "13301", "10145", "13302", "13303", "13304", "13305", "13306", "10147",
                "10130", "13307", "13308", "13309", "13310", "10148", "10131", "13311",
                "13312", "13313", "13314", "13315", "10132", "13316", "13317", "13318",
                "13319", "13320", "10133", "13321", "13322", "13323", "13324", "13325",
                "13326", "13327", "13328", "13329", "13347", "13331", "13332", "13333",
                "13334", "13335", "13336", "13337", "13338", "13339", "13340", "13341",
                "13342", "13343"
            ],
            semestres: 11
        };
        const res = await request(app)
            .post(`/students-simulator/${mallaID}`)
            .send(body)
            .set('Content-Type', 'application/json');
        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('data');
        expect(res.body.data).toHaveProperty('cursosAsignados');
        expect(res.body.data).toHaveProperty('prerrequisitos');
        expect(res.body.data).toHaveProperty('parametros');

    }, 300000);

    it('Debe retornar error si faltan parámetros requeridos', async () => {
        const res = await request(app)
            .post('/students-simulator/16004-2020')
            .send({})
            .set('Content-Type', 'application/json');

        expect(res.statusCode).toBe(400);
        expect(res.body).toHaveProperty('message');
    });
});
