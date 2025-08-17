import React, { useState, useEffect, useCallback } from 'react';
import styles from './SyncDevices.module.css';
//import ScaleReaderHID from '../ScaleReaderHID/ScaleReaderHID';
import ScaleReader from '../ScaleReader/ScaleReader';

interface Device {
  id: string;
  name: string;
  type: 'manual' | 'wifi';
  lastSync?: string;
}

interface ScaleStatus {
  isConnected: boolean;
  deviceName: string | null;
  error: string | null;
}

const API_BASE_URL = 'http://localhost:3000';

const SyncDevices: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [syncingDeviceId, setSyncingDeviceId] = useState<string | null>(null);

  const [hidScaleWeight, /*setHidScaleWeight*/] = useState<number | null>(null);
  //const [hidScaleStatus, setHidScaleStatus] = useState<ScaleStatus>({ isConnected: false, deviceName: null, error: null });

  const [comScaleWeight, setComScaleWeight] = useState<number | null>(null);
  const [comScaleStatus, setComScaleStatus] = useState<ScaleStatus>({ isConnected: false, deviceName: null, error: null });

  const fetchDevices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/devices`);
      if (!response.ok) {
        throw new Error('Error al obtener la lista de dispositivos.');
      }
      const data: Device[] = await response.json();
      setDevices(data);
    } catch (err) {
      setError((err as Error).message);
      console.error('Error fetching devices:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  /*const handleHidWeightUpdate = (weight: number | null) => {
    setHidScaleWeight(weight);
  };

  const handleHidConnectionStatusChange = (isConnected: boolean, deviceName: string | null, error: string | null) => {
    setHidScaleStatus({ isConnected, deviceName, error });
  };*/

  const handleComWeightUpdate = (weight: number | null) => {
    setComScaleWeight(weight);
  };

  const handleComConnectionStatusChange = (isConnected: boolean, deviceName: string | null, error: string | null) => {
    setComScaleStatus({ isConnected, deviceName, error });
  };


  const handleSyncDevice = async (deviceId: string) => {
    setSyncingDeviceId(deviceId);
    try {
      const response = await fetch(`${API_BASE_URL}/api/devices/${deviceId}/sync`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al sincronizar el dispositivo.');
      }

      await fetchDevices();
      alert(`¡Dispositivo sincronizado con éxito!`);

    } catch (err) {
      setError((err as Error).message);
      console.error('Error syncing device:', err);
      alert(`Error al sincronizar: ${error}`);
    } finally {
      setSyncingDeviceId(null);
    }
  };

  const finalWeight = hidScaleWeight !== null ? hidScaleWeight : comScaleWeight;

  return (
    <div className={styles.syncDevicesContainer}>
      <h2>Administrador de Balanzas</h2>
      <p>Conecta y gestiona tus básculas USB y Wi-Fi. También puedes sincronizar manualmente los dispositivos registrados.</p>

     {/* <div className={styles.scaleSection}>
        <h3>Báscula HID (USB)</h3>
        <ScaleReaderHID
          onWeightUpdate={handleHidWeightUpdate}
          onConnectionStatusChange={handleHidConnectionStatusChange}
          showUI={true}
        />
        {hidScaleStatus.isConnected && (
          <p className={styles.currentReadout}>
            Peso HID: **{hidScaleWeight !== null ? `${hidScaleWeight} kg` : '---'}**
          </p>
        )}
        {hidScaleStatus.error && (
          <p className={styles.errorMessage}>{hidScaleStatus.error}</p>
        )}
      </div>*/}

      <hr className={styles.divider} />

      <div className={styles.scaleSection}>
        <h3>Báscula Serial (COM1)</h3>
        <ScaleReader
          onWeightUpdate={handleComWeightUpdate}
          onConnectionStatusChange={handleComConnectionStatusChange}
        />
        {comScaleStatus.isConnected && (
          <p className={styles.currentReadout}>
            Peso Serial: **{comScaleWeight !== null ? `${comScaleWeight} kg` : '---'}**
          </p>
        )}
        {comScaleStatus.error && (
          <p className={styles.errorMessage}>{comScaleStatus.error}</p>
        )}
      </div>

      <hr className={styles.divider} />

      <h3 className={styles.sectionTitle}>Dispositivos Registrados</h3>
      {loading ? (
        <p>Cargando dispositivos...</p>
      ) : error ? (
        <p className={styles.errorMessage}>Error: {error}</p>
      ) : devices.length === 0 ? (
        <p className={styles.noDevicesMessage}>No hay dispositivos disponibles para sincronizar.</p>
      ) : (
        <ul className={styles.deviceList}>
          {devices.map(device => (
            <li
              key={device.id}
              className={`${styles.deviceItem} ${syncingDeviceId === device.id ? styles.syncing : ''}`}
            >
              <span className={styles.deviceName}>
                {device.name}
              </span>
              <div className={styles.deviceActions}>
                {syncingDeviceId === device.id ? (
                  <span className={styles.syncingStatus}>Sincronizando...</span>
                ) : (
                  <>
                    {device.lastSync && (
                      <span className={styles.lastSyncInfo}>
                        Última sincronización: {device.lastSync}
                      </span>
                    )}
                    {device.type === 'manual' && (
                      <button
                        onClick={() => handleSyncDevice(device.id)}
                        className={styles.syncButton}
                        disabled={syncingDeviceId !== null}
                      >
                        Sincronizar
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className={styles.overallWeightDisplay}>
        <h4>Peso General Actual:</h4>
        {finalWeight !== null ? (
          <p className={styles.finalWeight}>**{finalWeight} kg**</p>
        ) : (
          <p className={styles.finalWeight}>--.-- kg</p>
        )}
      </div>
    </div>
  );
};

export default SyncDevices;