const estudiantesService = require('../services/estudiantesService');

// ========== Leer archivo mallas ==========
exports.getMallaEstudiantes = async (req, res) => {
    const { mallaID } = req.params;
    try {
        const malla = await estudiantesService.getMallaEstudiantes(mallaID);
        return res.status(200).json(malla);
    } catch (error) {
        return res.status(error.status || 500).json({ message: error.message || 'Error al obtener la malla' });
    }
}

// ========== Simulador de estudiantes ==========
exports.studentsSimulator = async (req, res) => {
    const { mallaID } = req.params;
    const { cursos, semestres } = req.body;
    if (!mallaID || !Array.isArray(cursos) || cursos.length === 0 || !semestres) {
        return res.status(400).json({
            message: 'Faltan parámetros requeridos: mallaID, cursos o semestres.'
        });
    }
    try {
        const result = await estudiantesService.studentsSimulator(mallaID, cursos, semestres);
        return res.status(200).json(result);
    } catch (error) {
         return res.status(error.status || 500).json({
            message: error.message || 'Error al exportar cursos pendientes'
        });
    }
};