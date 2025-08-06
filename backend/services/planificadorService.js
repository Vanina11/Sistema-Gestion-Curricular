const { UPLOAD_DIR } = require('../config/constants');
const fileService = require('./fileService');
const XLSX = require('xlsx');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

// === Get === 
exports.getMalla = async (fileName) => {
    try {
        const filePath = `${UPLOAD_DIR}/${fileName}`;
        if (!fs.existsSync(filePath)) {
            throw { status: 404, message: 'Archivo no encontrado' };
        }
        const cursos = fileService.readCourses(filePath);
        const prerrequisitos = fileService.readPrerequisites(filePath);
        const parametros = fileService.readParameters(filePath);
        return {
            cursos,
            prerrequisitos,
            parametros
        };
    } catch (error) {
        throw {
            status: error.status || 500,
            message: error.message || 'Error al leer el archivo'
        };
    }
};

// ========== Subir archivo ==========
exports.uploadFile = async (filePath) => {
    try {
        fileService.validateFile(filePath);
    } catch (error) {
        throw error;
    }
};

// ========== Guardar archivo ==========
exports.saveFile = async (fileName, cursosActualizados, prerrequisitosActualizados, parametrosActualizados) => {
    try {
        const filePath = `${UPLOAD_DIR}/${fileName}`;
        let workbook;
        if (fs.existsSync(filePath)) {
            workbook = XLSX.readFile(filePath);
        } else {
            workbook = XLSX.utils.book_new();
            // === Asignaturas ===
            const headersAsignaturas = ["codigo", "nombre", "creditos", "periodo", "tipo", "tel", "tasa"];
            const hojaAsignaturas = XLSX.utils.json_to_sheet([], { header: headersAsignaturas });
            XLSX.utils.book_append_sheet(workbook, hojaAsignaturas, "Asignaturas");
            // === Prerrequisitos ===
            const headersPrerreq = ["prerrequisito", "curso"];
            const hojaPrerreq = XLSX.utils.json_to_sheet([], { header: headersPrerreq });
            XLSX.utils.book_append_sheet(workbook, hojaPrerreq, "Prerrequisitos");
            // === Parámetros ===
            const headersParametros = ["parametro", "valor"];
            const hojaParametros = XLSX.utils.json_to_sheet([], { header: headersParametros });
            XLSX.utils.book_append_sheet(workbook, hojaParametros, "Parametros");
        }

        // === Hoja1: Asignaturas ===
        const hoja1 = workbook.Sheets["Asignaturas"];
        const encabezados1 = XLSX.utils.sheet_to_json(hoja1, { header: 1 })[0];
        workbook.Sheets["Asignaturas"] = XLSX.utils.json_to_sheet(cursosActualizados, {
            header: encabezados1,
            skipHeader: false
        });

        // === Hoja2: Prerrequisitos ===
        const hoja2 = workbook.Sheets["Prerrequisitos"];
        const encabezados2 = XLSX.utils.sheet_to_json(hoja2, { header: 1 })[0];
        workbook.Sheets["Prerrequisitos"] = XLSX.utils.json_to_sheet(prerrequisitosActualizados, {
            header: encabezados2,
            skipHeader: false
        });
        // === Hoja3: Parámetros ===
        const hoja3 = workbook.Sheets["Parametros"];
        const encabezados3 = XLSX.utils.sheet_to_json(hoja3, { header: 1 })[0];
        workbook.Sheets["Parametros"] = XLSX.utils.json_to_sheet(parametrosActualizados, {
            header: encabezados3,
            skipHeader: false
        });

        // === Guardar archivo actualizado ===
        XLSX.writeFile(workbook, filePath);
        return { message: "Archivo actualizado." };
    } catch (error) {
        throw { status: 500, message: "Error al guardar el archivo" };
    }
};

// ========== Ejecutar NSGA ==========
exports.runNSGA = async (fileName) => {
    try {

        const inputFile = `${UPLOAD_DIR}/${fileName}`;
        const outputFile = `${UPLOAD_DIR}/result_${fileName}`;
        if (!fs.existsSync(inputFile)) {
            throw { status: 404, message: 'Archivo de entrada no encontrado' };
        }
        await fileService.algorithmNSGAII(inputFile, outputFile);
        if (!fs.existsSync(outputFile)) {
            throw new Error('El archivo de resultados no fue generado.');
        }
        const resultData = await fileService.readResultFile(outputFile);

        // Borra archivo de entrada
        await fsp.unlink(inputFile);
        await fsp.unlink(outputFile);

        return {
            message: 'Simulación completada correctamente',
            data: resultData
        };
    } catch (error) {
        throw {
            status: error.status || 500,
            message: error.message || 'Error al ejecutar NSGA'
        };
    }
}
