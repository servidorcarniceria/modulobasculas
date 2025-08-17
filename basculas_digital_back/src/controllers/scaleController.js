import scaleService from '../services/scaleService.js';

export const getScaleWeight = (req, res) => {
  const { id } = req.params;

  console.log('Consulta peso báscula, latestState:', scaleService.getLatestState());

  const validScaleIds = ['SCALE_COM1'];
  if (id) {
    if (!validScaleIds.includes(id.toUpperCase())) {
      return res.status(404).json({ message: `Báscula con ID '${id}' no soportada.` });
    }
  }

  if (!scaleService.isConnected()) {
    return res.status(503).json({ message: 'Báscula no conectada.' });
  }

  const latestState = scaleService.getLatestState();

  if (latestState && latestState.data && typeof latestState.data.value === 'number') {
    if (id) {
      return res.json(latestState);
    } else {
      return res.json({ scale_com1: latestState });
    }
  }

  return res.json({ message: 'Báscula conectada, esperando datos de peso...' });
};
