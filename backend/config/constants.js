const path = require('path');

const FILE_NAME = 'bacp.xlsx';
const ALGORITHM = 'BACP GA - MO.R';

module.exports = {
    FILE_NAME,
    UPLOAD_DIR: path.join(__dirname, '..', 'archivos', 'uploads'),
    UPLOAD_FILE: path.join(__dirname, '..', 'archivos', 'uploads', FILE_NAME), // Desde service
    MALLAS_DIR: path.join(__dirname, '..', 'archivos', 'mallas'),
    STUDENTS_DIR: path.join(__dirname, '..', 'archivos','students'),
    ALGORITHM,
    ALGORITHM_DIR: path.join(__dirname, '..', ALGORITHM),
};