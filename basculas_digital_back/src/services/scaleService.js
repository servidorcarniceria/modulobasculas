import { SerialPort } from 'serialport';
import EventEmitter from 'events';

const SCALE_PORT = 'COM1';
const SCALE_PORT_OPTIONS = {
  baudRate: 9600,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
};

const RECONNECT_DELAY = 5000;
const MAX_RECONNECT_ATTEMPTS = 10;
const TEST_TIMEOUT_MS = 8000;

class ScaleService extends EventEmitter {
  constructor() {
    super();
    this.port = null;
    this.latestState = {
      type: 'unknown',
      data: null,
      timestamp: null,
      rawLine: null,
    };
    this.lastValidWeight = null;
    this.lastReadError = null;
    this.reconnectAttempts = 0;
    this.isManuallyClosed = false;
    this.testPassed = false;
  }

  async initialize() {
    if (this.port && this.port.isOpen) {
      console.log('Báscula ya conectada.');
      return;
    }

    this.isManuallyClosed = false;

    try {
      const ports = await SerialPort.list();
      const scalePortInfo = ports.find(p => p.path === SCALE_PORT);

      if (!scalePortInfo) {
        console.error(`❌ Puerto serial ${SCALE_PORT} no encontrado.`);
        this.emit('error', new Error(`Puerto ${SCALE_PORT} no encontrado.`));
        return;
      }

      this.port = new SerialPort({ path: SCALE_PORT, ...SCALE_PORT_OPTIONS, autoOpen: false });

      this._setupEventListeners();

      console.log(`Abriendo puerto serial ${SCALE_PORT}...`);
      await this._openPort();
    } catch (err) {
      console.error('Error al inicializar báscula:', err.message);
      this.emit('error', err);
    }
  }

  _setupEventListeners() {
    if (!this.port) return;

    this.port.on('open', () => {
      console.log(`Puerto ${SCALE_PORT} abierto.`);
      this.reconnectAttempts = 0;
      this.emit('connected');
    });

    this.port.on('error', err => {
      console.error(`Error en puerto ${SCALE_PORT}:`, err.message);
      this.lastReadError = err.message;
      this.emit('error', err);
    });

    this.port.on('close', () => {
      console.warn(`Puerto ${SCALE_PORT} cerrado.`);
      this.emit('disconnected');
      this.port = null;
      if (!this.isManuallyClosed) {
        this._attemptReconnect();
      }
    });

    let bufferAccumulator = '';

    this.port.on('data', (data) => {
      const asciiChunk = data.toString('ascii').replace(/[^\x20-\x7E]+/g, '');
      bufferAccumulator += asciiChunk;

      const weightRegex = /(\d+(?:\.\d+)?)\s*(kg|g)?/i;
      const match = bufferAccumulator.match(weightRegex);

      if (match) {
        let value = parseFloat(match[1]);
        let unit = match[2] ? match[2].toLowerCase() : 'kg';

        if (unit === 'g') {
          value /= 1000;
          unit = 'kg';
        }

        const timestamp = new Date().toISOString();

        const prevValue = this.lastValidWeight?.value;
        if (prevValue !== value) {
          const rawLine = bufferAccumulator.trim();

          this.latestState = {
            type: 'weightData',
            data: { value, unit },
            timestamp,
            rawLine,
          };

          this.lastValidWeight = { value, unit, timestamp, rawLine };
          this.testPassed = true;

          this.emit('weight', { value, unit, timestamp });
          console.log(`⚖️ Peso recibido: ${value} ${unit}`);
        }

        bufferAccumulator = '';
      } else {
        if (bufferAccumulator.length > 100) {
          bufferAccumulator = '';
        }
      }
    });
  }

  async _openPort() {
    return new Promise((resolve, reject) => {
      if (!this.port) return reject(new Error('Puerto serial no inicializado.'));
      this.port.open(err => (err ? reject(err) : resolve()));
    });
  }

  _attemptReconnect() {
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.error(`Máximo de intentos de reconexión alcanzado (${MAX_RECONNECT_ATTEMPTS}).`);
      this.emit('reconnect_failed');
      return;
    }

    this.reconnectAttempts++;
    console.log(`Intento de reconexión #${this.reconnectAttempts} en ${RECONNECT_DELAY / 1000}s...`);

    setTimeout(() => this.initialize(), RECONNECT_DELAY);
  }

  stop() {
    this.isManuallyClosed = true;
    if (this.port && this.port.isOpen) {
      this.port.close(err => {
        if (err) console.error(`Error al cerrar puerto ${SCALE_PORT}:`, err.message);
        else console.log(`Báscula en ${SCALE_PORT} desconectada.`);
      });
    }
  }

  getLatestState() {
    if (this.lastValidWeight) {
      const lastTime = new Date(this.lastValidWeight.timestamp);
      const now = new Date();
      const diffMs = now - lastTime;

      if (diffMs < 10000) {
        return {
          type: 'weightData',
          data: {
            value: this.lastValidWeight.value,
            unit: this.lastValidWeight.unit,
          },
          timestamp: this.lastValidWeight.timestamp,
          rawLine: this.lastValidWeight.rawLine,
        };
      }
    }
    return this.latestState;
  }

  isConnected() {
    return this.port && this.port.isOpen;
  }

  async testConnection() {
    this.testPassed = false;

    try {
      await this.initialize();

      if (!this.isConnected()) {
        throw new Error('No se pudo abrir puerto');
      }

      return await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          if (this.testPassed) {
            resolve('Test OK: Peso recibido correctamente.');
          } else {
            reject(new Error('Timeout: No se recibió peso en el tiempo esperado.'));
          }
        }, TEST_TIMEOUT_MS);

        this.once('weight', () => {
          this.testPassed = true;
          clearTimeout(timeout);
          resolve('Test OK: Peso recibido correctamente.');
        });

        this.once('error', (err) => {
          clearTimeout(timeout);
          reject(err);
        });
      });

    } catch (err) {
      throw err;
    }
  }
}

const scaleService = new ScaleService();
export default scaleService;
