const fileService = require('./fileService');

// ========== Subir archivo ==========
exports.uploadFileProgress = async (filePath) => {
    try {
        fileService.validateFile(filePath);
        const cursos = fileService.readCourses(filePath);
        const prerrequisitos = fileService.readPrerequisites(filePath);
        const parametros = fileService.readParameters(filePath);
        return {
            cursos,
            prerrequisitos,
            parametros
        };
    } catch (error) {
        throw error;
    }
};


// =========== Simular progreso ===========
exports.progressSimulator = async (cursos, prerrequisitos, totalNiveles, nEstudiantes) => {
    try {
        const estudiantes = Array.from({ length: nEstudiantes }, () => ({
            aprobados: new Set(),
            pendientes: new Set(),
            historia: []
        }));

        const prerreqMap = new Map();
        for (const { course, prerequisite } of prerrequisitos) {
            const courseStr = String(course);
            const prereqStr = String(prerequisite);
            if (!prerreqMap.has(courseStr)) prerreqMap.set(courseStr, []);
            prerreqMap.get(courseStr).push(prereqStr);
        }

        const resumenSemestres = [];

        for (let nivel = 1; nivel <= totalNiveles; nivel++) {
            const cursoStats = {};

            for (const est of estudiantes) {
                const resultadoNivel = { nivel, cursosTomados: [] };
                // Determinar todos los cursos disponibles para este estudiante
                const disponibles = cursos.filter(curso => {
                    const cod = String(curso.codigo);
                    const reqs = prerreqMap.get(cod) || [];
                    return (
                        reqs.every(r => est.aprobados.has(String(r))) &&
                        !est.aprobados.has(cod)
                    );
                });
                // Agrupar disponibles por nivel
                const disponiblesPorNivel = new Map();
                for (const curso of disponibles) {
                    const nivelCurso = parseInt(curso.periodo);
                    if (!disponiblesPorNivel.has(nivelCurso)) disponiblesPorNivel.set(nivelCurso, []);
                    disponiblesPorNivel.get(nivelCurso).push(curso);
                }

                const nivelesDisponibles = Array.from(disponiblesPorNivel.keys()).sort((a, b) => a - b);
                if (nivelesDisponibles.length === 0) continue;

                const nivelMin = nivelesDisponibles[0];
                let cursosTomables = [];
                if (nivelMin === nivel) {
                    // Va al día → solo puede tomar cursos del nivel actual
                    cursosTomables = disponiblesPorNivel.get(nivel) || [];
                } else {
                    // Está atrasado → debe tomar todos del nivel más bajo pendiente, más adicionales hasta (total + 1)
                    const obligatorios = disponiblesPorNivel.get(nivelMin);
                    const totalRamosNivel = cursos.filter(c => parseInt(c.periodo) === nivelMin).length;
                    const maxCursos = totalRamosNivel + 1;

                    const adicionales = nivelesDisponibles
                        .filter(n => n > nivelMin)
                        .flatMap(n => disponiblesPorNivel.get(n));

                    const adicionalesPermitidos = adicionales.slice(0, Math.max(0, maxCursos - obligatorios.length));
                    cursosTomables = [...obligatorios, ...adicionalesPermitidos];
                }

                for (const curso of cursosTomables) {
                    const codigo = String(curso.codigo);
                    const failRate = parseFloat(curso.tasa || 0);
                    const aprobado = Math.random() > failRate;

                    if (!cursoStats[codigo]) {
                        cursoStats[codigo] = {
                            nombre: curso.nombre,
                            total: 0,
                            aprobados: 0,
                            reprobados: 0
                        };
                    }

                    if (aprobado) {
                        est.aprobados.add(codigo);
                        est.pendientes.delete(codigo);
                        cursoStats[codigo].aprobados += 1;
                    } else {
                        est.pendientes.add(codigo);
                        cursoStats[codigo].reprobados += 1;
                    }
                    cursoStats[codigo].total += 1;
                    resultadoNivel.cursosTomados.push({ codigo, aprobado });
                }
                est.historia.push(resultadoNivel);
            }
            resumenSemestres.push({
                semestre: nivel,
                cursos: Object.entries(cursoStats).map(([codigo, datos]) => ({
                    codigo,
                    ...datos
                }))
            });
        }
        return { estudiantes, resumenSemestres };
    } catch (error) {
        throw { status: 500, message: 'Error al simular el progreso' };
    }
}