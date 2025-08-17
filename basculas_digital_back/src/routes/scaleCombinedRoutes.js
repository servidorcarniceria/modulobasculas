import express from 'express';
import { getLatestWeights as getSerialWeights } from '../services/scaleService.js';
import { getLatestWeightsHID } from '../services/scaleServicesHID.js';

const router = express.Router();

router.get('/latest', (req, res) => {
  const serialWeights = getSerialWeights();
  const hidWeights = getLatestWeightsHID();

  const allWeights = {
    ...serialWeights,
    ...hidWeights,
  };

  res.json(allWeights);
});

export default router;
