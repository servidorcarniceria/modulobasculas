import {
  getLatestWeightsHID,
  getWeightHIDById,
  getScaleStatusHID,
} from '../services/scaleServicesHID.js';

import { successResponse, errorResponse } from '../utils/response.js';

export const getScaleWeight = (req, res) => {
  try {
    const { id } = req.params;
    const debug = req.query.debug === 'true';

    if (id) {
      const weight = getWeightHIDById(id);

      if (weight && weight.value !== null) {
        if (debug) console.log(`[ScaleController] ✅ Peso encontrado para ${id}:`, weight);
        return successResponse(res, weight);
      }

      const statuses = getScaleStatusHID();
      const scaleInfo = statuses[id];

      if (scaleInfo) {
        if (debug) console.warn(`[ScaleController] ⚠️ Báscula ${id} conectada pero sin datos.`);
        return errorResponse(
          res,
          `La báscula con ID '${id}' existe, pero no está disponible.`,
          503,
          {
            status: scaleInfo.status,
            error: scaleInfo.error || null,
            reconnectAttempts: scaleInfo.reconnectAttempts || 0,
            lastStateChange: scaleInfo.lastStateChange || null,
          }
        );
      }

      if (debug) console.warn(`[ScaleController] ❌ No se encontró báscula con ID '${id}'.`);
      return errorResponse(res, `No se encontró ninguna báscula con el ID '${id}'.`, 404);
    }

    const allWeights = getLatestWeightsHID();

    if (Object.keys(allWeights).length > 0) {
      if (debug) console.log(`[ScaleController] ✅ Pesos actuales:`, allWeights);
      return successResponse(res, allWeights);
    }

    const status = getScaleStatusHID();
    if (debug) console.warn(`[ScaleController] ⚠️ No hay pesos disponibles. Estado:`, status);

    return errorResponse(res, 'No hay básculas conectadas o disponibles actualmente.', 503);
  } catch (err) {
    console.error(`[ScaleController] ❌ Error inesperado:`, err);
    return errorResponse(
      res,
      'Error interno al procesar la solicitud.',
      500,
      { message: err.message, stack: err.stack }
    );
  }
};

export const getScaleStatus = (req, res) => {
  try {
    const status = getScaleStatusHID();
    return successResponse(res, status);
  } catch (err) {
    console.error(`[ScaleController] ❌ Error al obtener estado de básculas:`, err);
    return errorResponse(res, 'Error interno al obtener el estado de las básculas.', 500, { message: err.message });
  }
};
