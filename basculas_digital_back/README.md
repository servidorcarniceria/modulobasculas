# Backend Carnicería Digital 

"Este es el backend para una carnicería digital, gestiona usuarios (con roles), productos, y la interacción con básculas HID para el pesaje."

## Características (Features)

Gestión de Usuarios con roles (cliente, empleado, administrador).

Autenticación de usuarios (registro y login).

CRUD completo para Productos (crear, leer, actualizar, eliminar).

Integración con básculas HID para lectura de peso en tiempo real (manejo de múltiples básculas y parsing de datos hexadecimales).

Base de datos SQLite para persistencia de usuarios y productos.

## Tecnologías Utilizadas

Node.js

Express.js

SQLite3 (y el paquete sqlite para Promises)

Bcrypt (para hash de contraseñas)

Node-HID (para comunicación con básculas HID)

## Requisitos Previos

Node.js (versión recomendada: v20.x o superior)

npm (o yarn)

Tus básculas HID conectadas (con sus vendorId y productId configurados).

## Configuración del Proyecto

Clonar el repositorio:


    git clone https://github.com/hector1489/basculas_digital_back
    cd basculas_digital_back

Instalar dependencias:


    npm install

Configurar IDs de Básculas HID:

Edita src/services/scaleService.js.

Actualiza el array SCALE_DEVICE_INFO con el vendorId y productId hexadecimales de tus básculas.

Importante: Para encontrar estos IDs, puedes usar el script temporal find_hid_devices.js (si lo tienes a mano o lo recreas) ejecutándolo:


    node path/to/find_hid_devices.js
    ADVERTENCIA: Ajusta la lógica de parseIncomingHidData en src/services/scaleService.js según el protocolo hexadecimal real de tus básculas para una lectura de peso precisa. El código actual contiene ejemplos que podrían necesitar ajustes.

## Ejecución del Servidor

    node app.js
    Verás mensajes en consola sobre la inicialización de bases de datos y básculas.

    El servidor se ejecutará en http://localhost:3000 (o el puerto que configures).

## Endpoints de la API

Usuarios (/api/users)
GET /api/users - Obtener todos los usuarios (sin hash de contraseña).

POST /api/users/register - Registrar un nuevo usuario.

Body: { "username": "...", "email": "...", "password": "...", "role": "cliente" | "empleado" | "administrador" } (el role es opcional, por defecto es cliente).

POST /api/users/login - Iniciar sesión.

Body: { "username": "...", "password": "..." }

PUT /api/users/:id/role - Actualizar el rol de un usuario específico.

Body: { "role": "cliente" | "empleado" | "administrador" }

Nota: Esta ruta debería estar protegida para uso exclusivo de administradores en un entorno real.

Productos (/api/products)
GET /api/products - Obtener todos los productos.

GET /api/products/:id - Obtener un producto por su ID.

POST /api/products - Crear un nuevo producto.

Body: { "name": "...", "description": "...", "priceRetail": ..., "stock": ..., ... } (todos los campos del modelo de producto, el id se genera automáticamente).

PUT /api/products/:id - Actualizar un producto existente por su ID.

Body: { "name": "nuevo nombre", "priceRetail": 999, ... } (campos a actualizar).

DELETE /api/products/:id - Eliminar un producto por su ID.

Básculas (/api/scale)
GET /api/scale/weights - Obtener los últimos pesos de todas las básculas conectadas.

GET /api/scale/weights/:id - Obtener el último peso de una báscula específica por su ID (ej. GET /api/scale/weights/1A2C).

## Estructura del Proyecto

    .
    ├── app.js
    ├── package.json
    ├── package-lock.json
    └── src/
        ├── controllers/
        │   ├── productController.js
        │   ├── scaleController.js
        │   └── userController.js
        ├── models/
        │   ├── productModel.js (products.db)
        │   ├── userModel.js (users.db)
        │   └── ... otros modelos
        ├── routes/
        │   ├── productRoutes.js
        │   ├── scaleRoutes.js
        │   └── userRoutes.js
        └── services/
            ├── scaleService.js
            └── ... otros servicios

## Notas Adicionales / Futuras Mejoras

Implementar autenticación JWT para proteger las rutas.

Añadir middleware de autorización basado en roles.

Manejo de errores más robusto.

Logging.