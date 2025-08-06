const planificadorService = require('../services/planificadorService');

// ========== Subir archivo ==========
exports.uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No se subió ningún archivo' });
        }
        const filePath = req.file.path;
        const fileName = req.file.filename; 

        await planificadorService.uploadFile(filePath);
        return res.status(200).json({
            filename: fileName
        });
    } catch (error) {
        return res.status(error.status || 500).json({
            message: error.message || 'Error al procesar el archivo',
        });
    }
};

// ========== Leer archivo upload ==========
exports.getMalla = async (req, res) => {
    try {
        const fileName = req.params.IDfile;;
        const malla = await planificadorService.getMalla(fileName);
        return res.status(200).json(malla);
    } catch (error) {
        return res.status(error.status || 500).json({ message: error.message || 'Error al obtener la malla' });
    }
};

// ========== Ingreso manual ==========
exports.saveFile = async (req, res) => {
    try {
        const { cursos, prerrequisitos, parametros } = req.body;
        const fileName = req.params.IDfile;
        console.log("Saving file with name:", fileName);
        if (!cursos || !prerrequisitos || !parametros) {
            return res.status(400).json({ message: 'Faltan datos para guardar' });
        }
        const result = await planificadorService.saveFile(fileName, cursos, prerrequisitos, parametros);
        return res.status(200).json(result);
    } catch (error) {
        return res.status(error.status || 500).json({ message: error.message || 'Error al guardar el archivo' });
    }
};

exports.runNSGA = async (req, res) => {
    try {
        const fileName = req.params.IDfile;
        const result = await planificadorService.runNSGA(fileName);
        return res.status(200).json(result);
    } catch (error) {
        return res.status(error.status || 500).json({ message: error.message || 'Error al ejecutar NSGA' });
    }
}