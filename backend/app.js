const express = require('express');
const cors = require('cors');
const estudiantesController = require('./controllers/estudiantesController');
const planificadorController = require('./controllers/planificadorController');
const progresoController = require('./controllers/progresoController');
const path = require('path');
const { UPLOAD_DIR } = require('./config/constants');
const multer = require('multer');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Asegura que exista el directorio para guardar los archivos
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// Configuración de Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = uuidv4() + ext;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// Planificador
app.post('/upload', upload.single('file'), planificadorController.uploadFile);
app.get('/get-malla/:IDfile', planificadorController.getMalla);
app.put("/save-file/:IDfile", planificadorController.saveFile);
app.post('/execute-nsga/:IDfile', planificadorController.runNSGA);

// Estudiantes
app.get('/get-malla-students/:mallaID', estudiantesController.getMallaEstudiantes);
app.post('/students-simulator/:mallaID', estudiantesController.studentsSimulator);

// Progreso
app.post('/upload-progreso', upload.single('file'), progresoController.uploadFileProgress);
app.post('/progress-simulator', progresoController.progressSimulator);

module.exports = app;
