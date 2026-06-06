# Event Registration API

API REST para registrar asistentes a eventos tech, construida con Node.js y Express.

## 🚀 Características

- ✅ Endpoint POST `/register` para registrar asistentes
- ✅ Almacenamiento en memoria (preparado para base de datos)
- ✅ Respuestas HTTP estándar con códigos de estado apropiados

## 📋 Requisitos

- Node.js 14+ 
- npm o yarn

## 🔧 Instalación

```bash
# Instalar dependencias
npm install
```

## 🏃 Ejecución

### Modo desarrollo (con hot reload)
```bash
npm run dev
```

### Modo producción
```bash
npm start
```

El servidor se ejecutará en `http://localhost:3000`

## 📝 Endpoint: POST /register

### Descripción
Registra un nuevo asistente a un evento tech.

### Request Body
```json
{
  "nombre": "Juan García",
  "email": "juan@example.com",
  "empresa": "Tech Company Inc",
  "experiencia": "mid",
  "interes": ["React", "Node.js", "DevOps"]
}
```

### Parámetros
| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `nombre` | string | ✅ | Nombre del asistente |
| `email` | string | ✅ | Email único del asistente |
| `empresa` | string | ❌ | Empresa del asistente |
| `experiencia` | enum | ✅ | Nivel: `junior`, `mid`, `senior` |
| `interes` | array | ✅ | Array de tópicos de interés (no vacío) |

### Respuestas

#### ✅ 201 Created - Registro exitoso
```json
{
  "mensaje": "Registro exitoso",
  "data": {
    "id": "abc123xyz",
    "nombre": "Juan García",
    "email": "juan@example.com",
    "empresa": "Tech Company Inc",
    "experiencia": "mid",
    "interes": ["React", "Node.js", "DevOps"],
    "fechaRegistro": "2026-06-06T10:30:00.000Z"
  }
}
```

#### ❌ 400 Bad Request - Validación fallida
```json
{
  "error": "El campo \"email\" es requerido y debe ser un email válido"
}
```

#### ❌ 409 Conflict - Email duplicado
```json
{
  "error": "El email ya está registrado"
}
```

#### ❌ 500 Internal Server Error
```json
{
  "error": "Error interno del servidor"
}
```

## 🔗 Otros Endpoints

- **GET** `/attendees` - Lista todos los asistentes registrados
- **GET** `/health` - Verifica el estado del servidor

## 📖 Ejemplos de Uso

Consulta el archivo [EJEMPLOS.md](EJEMPLOS.md) para ver ejemplos completos de `curl`.

### Ejemplo rápido con curl
```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Juan García",
    "email": "juan@example.com",
    "empresa": "Tech Company",
    "experiencia": "mid",
    "interes": ["React", "Node.js"]
  }'
```

## 🏗️ Estructura del Proyecto

```
.
├── index.js          # Servidor principal y rutas
├── package.json      # Dependencias y scripts
├── .gitignore        # Archivos ignorados por git
├── README.md         # Este archivo
└── EJEMPLOS.md       # Ejemplos de uso del API
```

## 🔄 Próximas Mejoras

- [ ] Integrar con base de datos (MongoDB, PostgreSQL)
- [ ] Autenticación y autorización
- [ ] Paginación en endpoint `/attendees`
- [ ] Filtrado y búsqueda de asistentes
- [ ] Notificaciones por email
- [ ] Documentación OpenAPI/Swagger
- [ ] Tests unitarios e integración

## 📄 Licencia

ISC