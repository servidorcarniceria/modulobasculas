import { SerialPort } from 'serialport';

const scalePort = 'COM1';

const port = new SerialPort({ path: scalePort, baudRate: 9600 });

port.on('open', () => {
  console.log(`✅ Conectado a la báscula serial en ${scalePort}`);
});

port.on('data', (data) => {
  console.log('📦 Datos recibidos:', data);
  console.log('Hex:', data.toString('hex').toUpperCase());
  console.log('ASCII:', data.toString('ascii').trim());

  // Extraer solo los números y kg
  const asciiData = data.toString('ascii').trim();
  const weightMatch = asciiData.match(/[\d.]+/); // Buscar solo números y puntos

  if (weightMatch) {
    let weight = weightMatch[0]; // Extraemos el primer número que encontramos
    weight = parseFloat(weight); // Convertirlo a número flotante
    console.log(`✅ Peso extraído: ${weight} kg`);
  } else {
    console.log('⚠️ No se encontró peso en los datos recibidos.');
  }
});

port.on('error', (err) => {
  console.error(`❌ Error en la báscula serial: ${err.message}`);
});

process.on('SIGINT', () => {
  port.close(() => {
    console.log('✅ Báscula serial desconectada.');
    process.exit();
  });
});
