import express from 'express';
import { getScaleWeight, getScaleStatus } from '../controllers/scaleHIDController.js';

const router = express.Router();

router.get('/weights', getScaleWeight);
router.get('/weights/:id', getScaleWeight);
router.get('/status', getScaleStatus);

export default router;
