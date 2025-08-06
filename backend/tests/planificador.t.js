const request = require('supertest');
const app = require('../app');
const path = require('path');

describe('POST /upload', () => {
  it('Debe aceptar un archivo Excel válido', async () => {
    const filePath = path.join(__dirname, 'files', 'plan_de_estudios.xlsx');

    const res = await request(app)
      .post('/upload')
      .attach('file', filePath);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('filename');

  });

  it('Debe fallar si no se envía archivo', async () => {
    const res = await request(app)
      .post('/upload');

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('message');
  });
});

describe('GET /get-malla/:IDfile', () => {
  it('Debe retornar la malla en formato JSON si el archivo existe', async () => {
    const id = 'plan_de_estudios.xlsx';

    const res = await request(app).get(`/get-malla/${id}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('cursos');
    expect(res.body).toHaveProperty('prerrequisitos');
    expect(res.body).toHaveProperty('parametros');
  });

  it('Debe retornar error 404 si el archivo no existe', async () => {
    const res = await request(app).get('/get-malla/archivo-inexistente.xlsx');

    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('message');
  });
});

describe('PUT /save-file/:IDfile', () => {
  const archivo = 'plan_de_estudios.xlsx';

  const dataActualizada = {
    cursos: [
      {
        codigo: '10138',
        nombre: 'Cálculo I',
        creditos: 6,
        tel: '620',
        tipo: 1,
        tasa: 0.2,
        periodo: 1
      }
    ],
    prerrequisitos: [],
    parametros: [
      { parametro: 'plan', valor: 'Ingeniería Civil' },
      { parametro: 'periodos', valor: 11 }
    ]
  };

  it('Debe guardar correctamente los datos sobre el archivo', async () => {
    const res = await request(app)
      .put(`/save-file/${archivo}`)
      .send(dataActualizada)
      .set('Content-Type', 'application/json');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('message');
  });

  it('Debe fallar si faltan campos requeridos', async () => {
    const res = await request(app)
      .put(`/save-file/${archivo}`)
      .send({ cursos: [] }) // faltan campos
      .set('Content-Type', 'application/json');

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('message');
  });

  it('Debe retornar 200 si el archivo no existe y crear uno nuevo', async () => {
    const res = await request(app)
      .put('/save-file/archivo-nuevo.xlsx')
      .send(dataActualizada)
      .set('Content-Type', 'application/json');

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('message');
  });
});

describe('POST /execute-nsga/:IDfile', () => {
  let fileName = '';

  beforeAll(async () => {
    // Subir un archivo válido antes de ejecutar NSGA-II
    const filePath = path.join(__dirname, 'files', 'plan_de_estudios.xlsx');

    const res = await request(app)
      .post('/upload')
      .attach('file', filePath);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('filename');

    fileName = res.body.filename; 
  });

  it('Debe ejecutar NSGA-II correctamente y retornar una malla optimizada', async () => {
    const res = await request(app).post(`/execute-nsga/${fileName}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('data.cursosAsignados');
    expect(res.body).toHaveProperty('data.parametros');
    expect(res.body).toHaveProperty('data.prerrequisitos');
    expect(res.body).toHaveProperty('message');
  }, 300000); 

  it('Debe retornar 404 si el archivo no existe', async () => {
    const res = await request(app).post('/execute-nsga/inexistente.xlsx');

    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('message');
  });
});
