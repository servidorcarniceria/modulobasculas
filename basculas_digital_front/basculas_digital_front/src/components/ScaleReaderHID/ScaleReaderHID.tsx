import { useEffect, useState, useCallback } from 'react';
import styles from './ScaleReaderHID.module.css';

const API_BASE_URL = 'http://localhost:3000';

interface ScaleReaderHIDProps {
  onWeightUpdate: (weight: number | null) => void;
  onConnectionStatusChange: (isConnected: boolean, deviceName: string | null, error: string | null) => void;
  showUI?: boolean;
}

function ScaleReaderHID({ onWeightUpdate, onConnectionStatusChange, showUI = true }: ScaleReaderHIDProps) {
  const [weight, setWeight] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const deviceName = 'Báscula HID';

  const fetchWeight = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/scale/weights`);
      if (!response.ok) {
        throw new Error('Error al obtener el peso de la báscula.');
      }
      const data = await response.json();
      
      const scaleInfo = data['scale_hid_1'];

      if (scaleInfo) {
        setIsConnected(true);
        setError(null);
        onConnectionStatusChange(true, deviceName, null);

        if (scaleInfo.type === 'weightData' && typeof scaleInfo.data?.value === 'number') {
          setWeight(scaleInfo.data.value);
          onWeightUpdate(scaleInfo.data.value);
        } else if (scaleInfo.type === 'power_on') {
          setWeight(null);
          onWeightUpdate(null);
          setError('Báscula conectada, pero esperando peso.');
        } else {
          setWeight(null);
          onWeightUpdate(null);
          setError('Báscula conectada, pero sin datos de peso.');
        }
      } else {
        setIsConnected(false);
        setWeight(null);
        onWeightUpdate(null);
        const errMsg = 'Báscula HID no encontrada o no conectada en el backend.';
        setError(errMsg);
        onConnectionStatusChange(false, null, errMsg);
      }
    } catch (err) {
      const errMsg = 'No se pudo conectar con el servidor o la báscula no está disponible.';
      setError(errMsg);
      console.error('Error fetching weight:', err);
      setWeight(null);
      onWeightUpdate(null);
      setIsConnected(false);
      onConnectionStatusChange(false, null, errMsg);
    } finally {
      setLoading(false);
    }
  }, [onWeightUpdate, onConnectionStatusChange, deviceName]);

  useEffect(() => {
    fetchWeight();
    const intervalId = setInterval(fetchWeight, 1000);
    return () => clearInterval(intervalId);
  }, [fetchWeight]);

  if (!showUI) return null;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Lector de Báscula</h1>

        {error && <p className={styles.errorMessage}>{error}</p>}

        {loading && <p className={styles.statusMessage}>Conectando con el servidor...</p>}

        <div className={styles.buttonsContainer}>
          <button onClick={fetchWeight} disabled={loading} className={styles.button}>
            {loading ? 'Obteniendo...' : 'Actualizar Peso'}
          </button>
        </div>

        {isConnected && !error && (
          <p className={`${styles.statusMessage} ${styles.connected}`}>
            Servidor y báscula conectados.
          </p>
        )}
        {!isConnected && !error && (
          <p className={`${styles.statusMessage} ${styles.disconnected}`}>
            Desconectado del servidor.
          </p>
        )}

        {weight !== null ? (
          <p className={styles.weightDisplay}>
            Peso actual: {weight} kg
          </p>
        ) : (
          isConnected && !loading && !error && <p className={styles.statusMessage}>Esperando peso...</p>
        )}
      </div>
    </div>
  );
}

export default ScaleReaderHID;