import HID from 'node-hid';

const SCALE_DEVICE_INFO = [
  { vendorId: 0x1EA7, productId: 0x0066 },
];

const SCALE_KEYWORDS = ['scale', 'weight', 'bascula', 'balance'];

const SCALE_USAGE_PAGES = [0xFF00, 0x0080];

/**
 * @param {object} device 
 * @returns {boolean}
 */
const isKnownScale = (device) => {
  return SCALE_DEVICE_INFO.some(
    (scale) => scale.vendorId === device.vendorId && scale.productId === device.productId
  );
};

/**
 * @param {object} device 
 * @returns {boolean}
 */
const hasScaleKeywords = (device) => {
  const combined = ((device.manufacturer || '') + ' ' + (device.product || '')).toLowerCase();
  return SCALE_KEYWORDS.some(keyword => combined.includes(keyword));
};

/**
 * @param {object} device 
 * @returns {boolean}
 */
const hasScaleUsagePage = (device) => {
  return SCALE_USAGE_PAGES.includes(device.usagePage);
};

console.log("Listando dispositivos HID conectados...");

const devices = HID.devices();

if (devices.length === 0) {
  console.log("No se encontraron dispositivos HID. Asegúrate de que tu báscula esté conectada.");
} else {
  const possibleScales = [];

  devices.forEach((device, index) => {
    const knownScale = isKnownScale(device);
    const keywordDetected = hasScaleKeywords(device);
    const usagePageDetected = hasScaleUsagePage(device);

    const isScale = knownScale || keywordDetected || usagePageDetected;

    console.log(`\n--- Dispositivo ${index + 1} ---`);
    console.log(`  Path: ${device.path}`);
    console.log(`  Vendor ID (dec): ${device.vendorId} (hex: 0x${device.vendorId.toString(16).padStart(4, '0').toUpperCase()})`);
    console.log(`  Product ID (dec): ${device.productId} (hex: 0x${device.productId.toString(16).padStart(4, '0').toUpperCase()})`);
    console.log(`  Manufacturer: ${device.manufacturer || 'N/A'}`);
    console.log(`  Product: ${device.product || 'N/A'}`);
    console.log(`  Usage Page (hex): 0x${device.usagePage?.toString(16).padStart(4, '0').toUpperCase() || 'N/A'}`);
    console.log(`  Usage (hex): 0x${device.usage?.toString(16).padStart(4, '0').toUpperCase() || 'N/A'}`);
    console.log(`  Coincide con lista conocida: ${knownScale ? 'Sí ✅' : 'No ❌'}`);
    console.log(`  Detectado por palabra clave: ${keywordDetected ? 'Sí ✅' : 'No ❌'}`);
    console.log(`  Detectado por Usage Page: ${usagePageDetected ? 'Sí ✅' : 'No ❌'}`);
    console.log(`  --> ¿Posible báscula? ${isScale ? 'Sí ✅' : 'No ❌'}`);

    if (isScale) {
      possibleScales.push(device);
    }
  });

  if (possibleScales.length === 0) {
    console.log("\n⚠️ No se detectaron básculas HID entre los dispositivos conectados.");
  } else {
    console.log(`\n✅ Se detectaron ${possibleScales.length} dispositivo(s) que podrían ser básculas.`);
  }
}
