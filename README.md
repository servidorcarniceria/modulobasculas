# Backend Carnicería Digital

"Este es el backend para una carnicería digital, gestiona usuarios (con roles), productos, y la interacción con básculas HID para el pesaje."

## Instalacion

Ejecutar el siguiente comando para instalar y ejecutar los componentes.

    npm install concurrently --save-dev
    npm run dev

## evitar error de cache al levantar front

solución más fiable es asegurarte de que tanto las dependencias como la caché de npm estén limpias en el directorio del frontend.

Asegúrate de estar en el directorio raíz del frontend:

    cd basculas_digital_front/basculas_digital_front

Limpia la caché de npm y borra las dependencias:

    npm cache clean --force
    rm -rf node_modules
    rm package-lock.json

Vuelve a instalar las dependencias con la versión correcta de Node:
Asegúrate de que estás usando la versión LTS de Node.js.

    nvm use --lts
    npm install

Regresa al directorio principal y ejecuta dev de nuevo:

    cd ..
    cd ..
    npm run dev
