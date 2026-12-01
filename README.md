# Ledger & Transfers Engine

Motor contable de doble entrada (*Double-Entry Ledger*) para billeteras virtuales, diseñado para garantizar **integridad transaccional**, **idempotencia** y **control de concurrencia** en operaciones financieras.

---

## Arquitectura

El proyecto sigue una arquitectura de **Monolito Modular** organizada por dominios funcionales dentro de NestJS:

* **`accounts/`**: Gestión de cuentas, creación y consulta de saldos calculados a partir de los movimientos.
* **`ledger/`**: Núcleo contable. Registra transacciones y sus respectivos asientos inmutables (*debits* / *credits*), asegurando que la suma de cada operación sea cero.
* **`transfers/`**: Orquestación de depósitos y transferencias atómicas entre cuentas, aplicando bloqueos pesimistas y validación de idempotencia.
* **`common/`**: Interceptores de idempotencia, filtros de excepciones globales y utilidades compartidas.

### Flujo de una transferencia

1. El cliente envía `POST /transfers` con el header `Idempotency-Key`.
2. **Redis** verifica si la clave ya fue procesada; si existe, devuelve la respuesta cacheada sin re-ejecutar la operación.
3. **PostgreSQL** inicia una transacción `ACID` y aplica un bloqueo pesimista (`SELECT ... FOR UPDATE`) sobre las cuentas involucradas (ordenadas por ID para evitar *deadlocks*).
4. Se valida el saldo disponible, se generan los asientos de débito y crédito en el ledger y se confirma el `COMMIT`.
5. Se guarda el resultado en Redis asociado a la `Idempotency-Key` y se responde al cliente.

---

## Decisiones técnicas (Por qué cada tecnología)

| Tecnología | Rol | Por qué se eligió |
| :--- | :--- | :--- |
| **NestJS + TypeScript** | Framework Backend | Aporta una estructura modular estricta, inyección de dependencias nativa y tipado fuerte para evitar errores en lógica financiera. |
| **PostgreSQL** | Base de datos principal | Garantiza cumplimiento **ACID** real y soporte nativo para bloqueos a nivel de fila (`FOR UPDATE`), indispensable para evitar condiciones de carrera y saldos negativos. |
| **TypeORM** | ORM / Acceso a datos | Facilita el manejo de transacciones explícitas (`QueryRunner`), migraciones y mapeo limpio de entidades contables. |
| **Redis (`ioredis`)** | Caché e Idempotencia | Lectura/escritura en memoria con latencia sub-milisegundo y soporte nativo de `TTL`, ideal para almacenar `Idempotency-Key` y bloquear reintentos duplicados. |
| **Docker Compose** | Entorno local | Permite levantar exactamente las mismas versiones de PostgreSQL y Redis con un solo comando, eliminando problemas de configuración entre máquinas. |
| **Swagger (OpenAPI)** | Documentación | Genera documentación interactiva directamente desde los DTOs para probar los endpoints sin depender de clientes externos. |
| **Jest** | Testing | Permite escribir tests unitarios y de integración (incluyendo pruebas de concurrencia real contra la base de datos). |

---

## Requisitos previos

* **Node.js** v20 o superior
* **Docker** y **Docker Compose**
* **Git**

---

## Instalación y ejecución en local

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/tu-usuario/ledger-engine.git](https://github.com/tu-usuario/ledger-engine.git)
   cd ledger-engine
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Copiá el archivo de ejemplo y ajustá los valores si es necesario:
   ```bash
   cp .env.example .env
   ```

4. **Levantar PostgreSQL y Redis con Docker:**
   ```bash
   docker compose up -d
   ```
   *(Podés verificar que ambos servicios estén saludables con `docker compose ps`)*

5. **Iniciar la aplicación en modo desarrollo:**
   ```bash
   npm run start:dev
   ```

---

## Documentación de la API

Una vez levantado el servidor, accedé a la interfaz interactiva de Swagger en:

* `http://localhost:3000/docs`

---

## Tests

Para ejecutar la suite de tests unitarios y de integración:

```bash
# Tests unitarios
npm run test

# Tests de integración / e2e (requiere Docker levantado)
npm run test:e2e
```