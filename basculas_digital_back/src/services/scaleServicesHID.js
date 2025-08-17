import HID from 'node-hid';
import EventEmitter from 'events';

const SCALE_DEVICE_INFO = [
  { vendorId: 0x1EA7, productId: 0x0066, usagePage: 0xFFB5, usage: 0x0001 },
];

const RECONNECT_BASE_INTERVAL = 5000;
const MAX_RECONNECT_ATTEMPTS = 5;
const INITIAL_READ_TIMEOUT = 5000;

export const scaleEvents = new EventEmitter();
const connectedScales = {};

scaleEvents.on('error', ({ id, error }) => {
  console.error(`[ScaleEvents ERROR] 🛑 Error no manejado para Báscula ID: ${id}, Error: ${error}`);
});

function updateScaleState(devicePath, status, extraData = {}) {
  const scale = connectedScales[devicePath];
  if (!scale) return;

  scale.status = status;
  if (extraData.error) scale.lastReadError = extraData.error;
  if (extraData.reconnectAttempts !== undefined) scale.reconnectAttempts = extraData.reconnectAttempts;
  if (extraData.latestWeight) scale.latestWeight = extraData.latestWeight;
  scale.lastStateChange = new Date().toISOString();

  scaleEvents.emit(status, { id: scale.scaleIdentifier, ...extraData });
}

function connectToScale(device, attempt = 0) {
  const { path: devicePath } = device;

  if (connectedScales[devicePath]?.status === 'connected' || connectedScales[devicePath]?.status === 'connecting') {
    console.log(`[HID] 🔄 Báscula en ${devicePath} ya está en proceso de conexión.`);
    return;
  }

  console.log(`[HID] Intentando conectar a la báscula en ${devicePath} (intento ${attempt + 1})...`);

  try {
    const hidDevice = new HID.HID(devicePath);
    const scaleId = `hid-${devicePath.split('#')[1]}-${devicePath.split('#')[2]}`;

    connectedScales[devicePath] = {
      device: hidDevice,
      status: 'connecting',
      scaleIdentifier: scaleId,
      latestWeight: { value: null, unit: 'kg', timestamp: null },
      reconnectAttempts: 0,
      reconnectTimer: null,
      lastReadError: null,
      lastStateChange: new Date().toISOString(),
      initialReadTimeout: null,
    };
    
    console.log(`[HID] ⏳ Conexión provisional establecida para la interfaz: ${scaleId}. Esperando datos...`);
    
    connectedScales[devicePath].initialReadTimeout = setTimeout(() => {
        if (connectedScales[devicePath]?.status === 'connecting') {
            console.warn(`[HID] ⚠️ Tiempo de espera agotado. La interfaz ${scaleId} en ${devicePath} no parece ser una báscula. Descartando.`);
            handleDisconnection(devicePath, 'No es una interfaz de báscula', false, 0);
            delete connectedScales[devicePath];
        }
    }, INITIAL_READ_TIMEOUT);


    hidDevice.on('data', (dataBuffer) => {
      // ✅ Logea el buffer de datos completo para debugging.
      console.log(`[HID Data DEBUG] 🔍 Datos recibidos de ${scaleId} en ${devicePath}: ${dataBuffer.toString('hex')}`);

      const parsed = parseIncomingHidData(dataBuffer);

      if (parsed.type === 'weightData') {
        if (connectedScales[devicePath]?.initialReadTimeout) {
            clearTimeout(connectedScales[devicePath].initialReadTimeout);
            connectedScales[devicePath].initialReadTimeout = null;
            console.log(`[HID] ✅ Interfaz de báscula confirmada y conectada: ${scaleId}`);
        }
        const newWeight = { ...parsed.data, timestamp: new Date().toISOString() };
        updateScaleState(devicePath, 'connected', { latestWeight: newWeight });
        scaleEvents.emit('weight-update', { id: scaleId, weight: newWeight });
      } else {
        console.warn(`[HID Data] 🤔 Datos no reconocidos de ${scaleId}: ${dataBuffer.toString('hex')}`);
      }
    });
    
    hidDevice.on('error', (err) => {
      console.error(`[HID] ❌ Error en lectura de ${devicePath}: ${err.message}`);
      if (connectedScales[devicePath]?.initialReadTimeout) {
        clearTimeout(connectedScales[devicePath].initialReadTimeout);
        connectedScales[devicePath].initialReadTimeout = null;
      }
      handleDisconnection(devicePath, err.message, true, attempt);
    });

  } catch (err) {
    console.error(`[HID] ❌ No se pudo conectar a ${devicePath}: ${err.message}`);
    handleDisconnection(devicePath, err.message, true, attempt);
  }
}

function handleDisconnection(devicePath, errorMessage, forceReconnect = false, attempt = 0) {
  const scale = connectedScales[devicePath];
  if (!scale) return;

  if (scale.reconnectTimer) {
    clearTimeout(scale.reconnectTimer);
    scale.reconnectTimer = null;
  }
  if (scale.initialReadTimeout) {
    clearTimeout(scale.initialReadTimeout);
    scale.initialReadTimeout = null;
  }

  try {
    scale.device?.close();
    updateScaleState(devicePath, 'disconnected', { error: errorMessage });
  } catch (err) {
    console.warn(`[HID] ⚠️ Error al cerrar dispositivo ${devicePath}: ${err.message}`);
    updateScaleState(devicePath, 'disconnected', { error: err.message });
  }

  if (forceReconnect && scale.reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
    const nextAttempt = attempt + 1;
    const delay = RECONNECT_BASE_INTERVAL * Math.pow(2, nextAttempt);

    updateScaleState(devicePath, 'reconnecting', { reconnectAttempts: nextAttempt });
    console.log(`[HID] ⏳ Reintentando conexión en ${delay / 1000}s (intento ${nextAttempt}) para ${devicePath}`);

    scale.reconnectTimer = setTimeout(() => {
      const devices = HID.devices();
      const device = devices.find(d => d.path === devicePath);
      if (device) {
        connectToScale(device, nextAttempt);
      } else {
        console.warn(`[HID] 🔍 Dispositivo no encontrado para reconexión. Reintentando...`);
        handleDisconnection(devicePath, 'Dispositivo no encontrado', true, nextAttempt);
      }
    }, delay);
  } else if (scale.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    console.warn(`[HID] 🚫 Máximos intentos de reconexión alcanzados para ${devicePath}`);
    updateScaleState(devicePath, 'error', { error: 'Maximum reconnection attempts reached.' });
  }
}

function parseIncomingHidData(dataBuffer) {
  try {
    if (dataBuffer.length >= 6) {
      // ✅ Revisado para interpretar correctamente el buffer de datos de peso.
      const rawWeight = dataBuffer.readUInt16LE(4);
      const exponent = dataBuffer.readInt8(3);
      const weight = rawWeight * Math.pow(10, exponent);
      return { type: 'weightData', data: { value: weight, unit: 'kg' } };
    }
    throw new Error('Buffer length insufficient');
  } catch (err) {
    return { type: 'unknown', data: dataBuffer };
  }
}

export function initializeScaleHID() {
  console.log('🔍 Buscando básculas HID...');
  try {
    const devices = HID.devices();
    let foundAny = false;
    
    const uniqueDevicePaths = new Set();
    
    for (const device of devices) {
      const scaleInfo = SCALE_DEVICE_INFO.find(info =>
        info.vendorId === device.vendorId && 
        info.productId === device.productId &&
        info.usagePage === device.usagePage &&
        info.usage === device.usage
      );
      
      if (scaleInfo && !uniqueDevicePaths.has(device.path)) {
        foundAny = true;
        uniqueDevicePaths.add(device.path);
        connectToScale(device);
      }
    }
    if (!foundAny) {
      console.warn('⚠️ No se detectaron básculas HID que coincidan con la configuración.');
    }
  } catch (error) {
    console.error(`[HID] ❌ Error en inicialización: ${error.message}`);
  }
}

export function stopScaleHID() {
  console.log('🛑 Deteniendo básculas HID...');
  for (const path in connectedScales) {
    const scale = connectedScales[path];
    if (scale.reconnectTimer) clearTimeout(scale.reconnectTimer);
    if (scale.initialReadTimeout) clearTimeout(scale.initialReadTimeout);
    try {
      scale.device?.close();
      console.log(`[HID] Báscula ${path} cerrada correctamente.`);
    } catch (err) {
      console.error(`[HID] Error cerrando ${path}: ${err.message}`);
    }
    delete connectedScales[path];
  }
}

export function getLatestWeightsHID() {
  const weights = {};
  for (const path in connectedScales) {
    const scale = connectedScales[path];
    if (scale.status === 'connected' && scale.latestWeight.value !== null) {
      weights[scale.scaleIdentifier] = { ...scale.latestWeight, status: scale.status };
    }
  }
  return weights;
}

export function getScaleStatusHID() {
  const status = {};
  for (const path in connectedScales) {
    const scale = connectedScales[path];
    status[scale.scaleIdentifier] = {
      path,
      status: scale.status,
      error: scale.lastReadError,
      reconnectAttempts: scale.reconnectAttempts,
      lastStateChange: scale.lastStateChange
    };
  }
  return status;
}

export function forceReconnectScaleById(scaleIdentifier) {
  const entry = Object.entries(connectedScales).find(([, scale]) => scale.scaleIdentifier === scaleIdentifier);
  if (!entry) throw new Error(`Báscula con id ${scaleIdentifier} no encontrada`);
  const [devicePath] = entry;
  handleDisconnection(devicePath, 'Reconexión forzada por API', true, 0);
}

export function getWeightHIDById(id) {
  const weights = getLatestWeightsHID();
  return weights[id] || null;
}