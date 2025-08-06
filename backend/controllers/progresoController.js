const progresoService = require('../services/progresoService');

// ========== Subir archivo ==========
exports.uploadFileProgress = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No se subió ningún archivo' });
        }
        const filePath = req.file.path;
        const result = await progresoService.uploadFileProgress(filePath);
        return res.status(200).json(result);
    } catch (error) {
        return res.status(error.status || 500).json({
            message: error.message || 'Error al procesar el archivo',
        });
    }
};

// =========== Simular progreso ===========
exports.progressSimulator = async (req, res) => {
    const { cursos, prerrequisitos, totalPeriodos, cantidad } = req.body;
    if (!Array.isArray(cursos) || cursos.length === 0 || !Array.isArray(prerrequisitos) || !totalPeriodos || !cantidad) {
        return res.status(400).json({
            message: 'Faltan parámetros requeridos: cursos, prerrequisitos, totalPeriodos o cantidad.'
        });
    }
    try {
        const result = await progresoService.progressSimulator(cursos, prerrequisitos, totalPeriodos, cantidad);
        return res.status(200).json(result);
    } catch (error) {
        return res.status(error.status || 500).json({
            message: error.message || 'Error al simular el progreso'
        });
    }
}
