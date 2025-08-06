const XLSX = require('xlsx');
const { ALGORITHM_DIR } = require('../config/constants');
const { exec } = require('child_process');

// === Validar archivo ===
exports.validateFile = (req) => {
    const workbook = XLSX.readFile(req);

    // Validar hojas
    const sheetNames = workbook.SheetNames;
    const requiredSheetNames = ["Asignaturas", "Prerrequisitos", "Parametros"];
    const missingSheets = requiredSheetNames.filter(name => !sheetNames.includes(name));
    if (missingSheets.length > 0 || sheetNames.length < 3) {
        throw {
            status: 400,
            message: 'El archivo debe contener las siguientes hojas: "Asignaturas", "Prerrequisitos" y "Parametros".'
        };
    }

    // Validar hoja 1
    const dataSheet1 = XLSX.utils.sheet_to_json(workbook.Sheets["Asignaturas"], { defval: null });
    const firstRow = dataSheet1[0] || {};

    const requiredFieldsWithContent = ["codigo", "nombre", "creditos", "tipo"];
    const missingRequiredFields = requiredFieldsWithContent.filter(
        key => !firstRow[key]
    );

    const requiredHeadersOnly = ["periodo", "tel", "tasa"];
    const missingHeaders = requiredHeadersOnly.filter(
        key => !(key in firstRow)
    );
    if (missingRequiredFields.length > 0) {
        throw {
            status: 400,
            message: `Faltan datos en las siguientes columnas obligatorias: ${missingRequiredFields.join(", ")}.`
        };
    }

    if (missingHeaders.length > 0) {
        throw {
            status: 400,
            message: `Faltan las siguientes columnas en el encabezado: ${missingHeaders.join(", ")}.`
        };
    }

    // Validar hoja 2
    const dataSheet2 = XLSX.utils.sheet_to_json(workbook.Sheets["Prerrequisitos"], { defval: null });
    const row2 = dataSheet2[0] || {};

    const headerMissing = [];
    if (!("prerrequisito" in row2)) headerMissing.push("prerrequisito");
    if (!("curso" in row2)) headerMissing.push("curso");
    if (headerMissing.length > 0) {
        throw {
            status: 400,
            message: `La hoja de prerrequisitos no contiene las siguientes columnas requeridas: ${headerMissing.join(", ")}.`
        };
    }

    const tienePrerrequisito = !!row2.prerrequisito;
    const tieneCodigo = !!row2.curso;
    if ((tienePrerrequisito && !tieneCodigo) || (!tienePrerrequisito && tieneCodigo)) {
        throw {
            status: 400,
            message: `La hoja de prerrequisitos contiene una fila con datos incompletos.`
        };
    }

    // Validar hoja 3
    const dataSheet3 = XLSX.utils.sheet_to_json(workbook.Sheets["Parametros"]);
    const firstRow3 = dataSheet3[0] || {};
    if (!("parametro" in firstRow3) || !("valor" in firstRow3)) {
        throw {
            status: 400,
            message: 'La hoja de parámetros debe contener las columnas "parametro" y "valor".'
        };
    }

    const filaPeriodos = dataSheet3.find(row => row.parametro === "periodos");
    if (filaPeriodos.valor === undefined || filaPeriodos.valor === null || filaPeriodos.valor === "") {
        throw {
            status: 400,
            message: 'El número de periodos no está asignado.'
        };
    }

    const filaNombreCarrera = dataSheet3.find(row => row.parametro === "plan");
    if (!filaNombreCarrera || !filaNombreCarrera.valor || filaNombreCarrera.valor.trim() === "") {
        throw {
            status: 400,
            message: 'El nombre del plan de estudios no está asignado.'
        };
    }
}

// ========== Leer y escribir archivo ==========
exports.readCourses = (filePath) => {
    try {
        const workbook = XLSX.readFile(filePath);
        const dataSheet1 = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
        return dataSheet1;
    } catch (err) {
        throw err;
    }
}

exports.readPrerequisites = (filePath) => {
    try {
        const workbook = XLSX.readFile(filePath);
        const dataSheet2 = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[1]]);
        return dataSheet2;
    } catch (err) {
        throw err;
    }
}

exports.readParameters = (filePath) => {
    try {
        const workbook = XLSX.readFile(filePath);
        const dataSheet3 = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[2]]);
        return dataSheet3;
    } catch (err) {
        throw err;
    }
}


exports.readResultFile = async (filePath) => {
    try {
        const workbook = XLSX.readFile(filePath);
        const sheetNames = workbook.SheetNames;
        const hoja1 = XLSX.utils.sheet_to_json(workbook.Sheets[sheetNames[0]]);
        const hoja2 = XLSX.utils.sheet_to_json(workbook.Sheets[sheetNames[1]]);
        const hoja3 = XLSX.utils.sheet_to_json(workbook.Sheets[sheetNames[2]]);

        return {
            cursosAsignados: hoja1,
            prerrequisitos: hoja2,
            parametros: hoja3
        };
    } catch (error) {
        throw new Error('Archivo de resultados ilegible.');
    }
};



exports.writeFile = async (cursos, prerrequisitos, parametros, inputFile) => {
    try {
        const hojaCursos = XLSX.utils.json_to_sheet(cursos.map(c => ({
            codigo: c.codigo,
            creditos: c.creditos,
            periodo: c.periodo,
            tipo: c.tipo,
            nombre: c.nombre,
            tel: c.tel
        })));
        const hojaPrereq = XLSX.utils.json_to_sheet(prerrequisitos.map(p => ({
            prerrequisito: p.prerrequisito,
            curso: p.curso
        })));
        const hojaParametros = XLSX.utils.json_to_sheet(parametros.map(p => ({
            parametro: p.parametro,
            valor: p.valor
        })));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, hojaCursos);
        XLSX.utils.book_append_sheet(workbook, hojaPrereq);
        XLSX.utils.book_append_sheet(workbook, hojaParametros);

        XLSX.writeFile(workbook, inputFile);
    } catch (error) {
        throw { status: 500, message: 'Error al escribir en el archivo' };
    }
}

// ========== algoritmo NSGA-II ==========
exports.algorithmNSGAII = async (inputFile, outputFile) => {
    return new Promise((resolve, reject) => {
        exec(`Rscript "${ALGORITHM_DIR}" "${inputFile}" "${outputFile}"`, (error, stdout, stderr) => {
            if (error) {
                console.error('Error ejecutando R:', error);
                return reject({ status: 500, message: 'Error al ejecutar el script de R' });
            }
            if (stdout) console.log('stdout de R:', stdout);
            resolve({ status: 200, message: 'Algoritmo ejecutado correctamente' });
        });
    });
}