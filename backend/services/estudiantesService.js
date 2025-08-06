const path = require('path');
const fileService = require('./fileService');
const { MALLAS_DIR, STUDENTS_DIR } = require('../config/constants');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const fsp = require('fs/promises');

// === Get Malla ===
exports.getMallaEstudiantes = async (mallaID) => {
    try {
        const fileName = `${mallaID}.xlsx`;
        const filePath = path.join(MALLAS_DIR, fileName);
        if (!fs.existsSync(filePath)) {
            throw { status: 404, message: 'Archivo de entrada no encontrado' };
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
            message: error.message || 'Error al ejecutar NSGA'
        };
    }
}

// === Simulador de estudiantes ===
exports.studentsSimulator = async (mallaID, courses, semestres) => {
    const id = uuidv4();
    const inputFile = path.join(STUDENTS_DIR, `${id}.xlsx`);
    const outputFile = path.join(STUDENTS_DIR, `result_${id}.xlsx`);
    try {
        const fileName = `${mallaID}.xlsx`;
        const filePath = path.join(MALLAS_DIR, fileName);
        // Obtiene la información de la malla
        const cursos = await fileService.readCourses(filePath);
        const prerrequisitos = await fileService.readPrerequisites(filePath);
        const parametros = await fileService.readParameters(filePath);

        // Reemplaza el valor de 'p' en los parámetros y mantiene el resto
        const pIndex = parametros.findIndex(p => p.parametro === 'periodos');
        if (pIndex !== -1) {
            parametros[pIndex].valor = Number(semestres);
        } else {
            parametros.push({ parametro: 'periodos', valor: semestres });
        }

        // Obtiene la información de los cursos pendientes
        const cursosPendientes = courses.map(c => {
            const curso = cursos.find(m => String(m.codigo) === String(c));
            return {
                codigo: curso.codigo,
                creditos: curso.creditos,
                periodo: null,
                tipo: curso.tipo,
                nombre: curso.nombre,
                tel: curso.tel
            };
        });

        // Filtra los prerrequisitos para incluir solo aquellos que están en los cursos pendientes
        const codigosPendientes = new Set(cursosPendientes.map(c => String(c.codigo)));
        const prerrequisitosFiltrados = prerrequisitos.filter(pr =>
            codigosPendientes.has(String(pr.curso)) &&
            codigosPendientes.has(String(pr.prerrequisito))
        );

        // Escribe el archivo de entrada 
        await fileService.writeFile(cursosPendientes, prerrequisitosFiltrados, parametros, inputFile);

        // Ejecuta el algoritmo NSGA-II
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
        throw { status: 500, message: 'Error al simular estudiantes' };
    }
}

