import express from 'express';
import { getScaleWeight } from '../controllers/scaleController.js';

const router = express.Router();

router.get('/weights', getScaleWeight);

router.get('/weights/:id', getScaleWeight);

export default router;