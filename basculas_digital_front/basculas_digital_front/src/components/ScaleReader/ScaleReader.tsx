import { useEffect } from 'react';

interface ScaleReaderProps {
  onWeightUpdate: (weight: number | null) => void;
  onConnectionStatusChange?: (isConnected: boolean, deviceName: string | null, error: string | null) => void;
}

const API_URL = 'http://localhost:3000/api/scale/weights';

function ScaleReader({ onWeightUpdate, onConnectionStatusChange }: ScaleReaderProps) {
  useEffect(() => {
    const fetchWeight = async () => {
      try {
        const response = await fetch(API_URL);
        
        if (!response.ok) {
          throw new Error(`Error en la respuesta del servidor: ${response.statusText}`);
        }

        const data = await response.json();
        const scaleInfo = data['scale_com1'];

        if (scaleInfo) {
          const deviceName = 'Báscula COM1';
          
          const receivedData = scaleInfo.data;
          
          if (typeof receivedData === 'object' && receivedData !== null) {
            const parsedWeight = receivedData.value;
            if (scaleInfo.type === 'weightData' && typeof parsedWeight === 'number') {
              onConnectionStatusChange?.(true, deviceName, null);
              onWeightUpdate(parsedWeight);
            } else {
              const errMsg = "Báscula conectada, pero datos inválidos.";
              onConnectionStatusChange?.(true, deviceName, errMsg);
              onWeightUpdate(null);
            }
          } else if (typeof receivedData === 'string' && receivedData.trim().toUpperCase() === 'ENCENDIDO') {
            const statusMsg = "Báscula encendida, esperando peso...";
            onConnectionStatusChange?.(true, deviceName, statusMsg);
            onWeightUpdate(null);
          } else {
            const statusMsg = "Báscula conectada, pero sin peso disponible.";
            onConnectionStatusChange?.(true, deviceName, statusMsg);
            onWeightUpdate(null);
          }
        } else {
          const errMsg = "Báscula no encontrada o no conectada en el backend.";
          onConnectionStatusChange?.(false, null, errMsg);
          onWeightUpdate(null);
        }
      } catch (err) {
        const errMsg = (err as Error).message;
        console.error('Error al obtener el peso del backend:', errMsg);
        onConnectionStatusChange?.(false, null, errMsg);
        onWeightUpdate(null);
      }
    };

    const intervalId = setInterval(fetchWeight, 500);

    return () => clearInterval(intervalId);
  }, [onWeightUpdate, onConnectionStatusChange]);

  return null;
}

export default ScaleReader;