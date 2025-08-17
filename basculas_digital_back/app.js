import express from 'express';
import cors from 'cors';
import {
  initializeUserDb,
} from './src/models/userModel.js';
import {
  initializeProductDb,
} from './src/models/productModel.js';
import {
  initializeScaleHID,
  stopScaleHID,
  getLatestWeightsHID,
  scaleEvents,
} from './src/services/scaleServicesHID.js';

import scaleRoutes from './src/routes/scaleRoutes.js';
import scaleHIDRoutes from './src/routes/scaleHIDRoutes.js';
import productRoutes from './src/routes/productRoutes.js';
import userRoutes from './src/routes/userRoutes.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

app.use('/api/scale', scaleRoutes);
app.use('/api/scale/hid', scaleHIDRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);

app.get('/', (req, res) => {
  res.send('¡Bienvenido a tu backend con báscula serial activa!');
});

scaleEvents.on('connected', ({ id }) => {
  console.log(`[ScaleEvents] ✅ Báscula ID: ${id} se ha conectado.`);
});

scaleEvents.on('disconnected', ({ id }) => {
  console.log(`[ScaleEvents] ⚠️ Báscula ID: ${id} se ha desconectado.`);
});

scaleEvents.on('reconnecting', ({ id }) => {
  console.log(`[ScaleEvents] 🔄 Intentando reconectar a la báscula ID: ${id}.`);
});

scaleEvents.on('error', ({ id, error }) => {
  console.error(`[ScaleEvents ERROR] 🛑 Báscula ID: ${id}, Error: ${error}`);
});

const dbPromises = [
  initializeUserDb(),
  initializeProductDb(),
];

Promise.all(dbPromises)
  .then(() => {
    console.log('✅ Bases de datos inicializadas correctamente.');
    
    initializeScaleHID();

    const weights = getLatestWeightsHID();
    console.log('🛠 Básculas detectadas al iniciar:', weights);

    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('¡ERROR FATAL! No se pudo inicializar una o más bases de datos:', err);
    process.exit(1);
  });

process.on('SIGINT', () => {
  console.log('\n🚪 Cerrando servidor y desconectando báscula serial...');
  stopScaleHID();
  process.exit();
});