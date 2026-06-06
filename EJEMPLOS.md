# Ejemplos de uso del endpoint POST /register

## 1. Registro exitoso

```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Juan García",
    "email": "juan@example.com",
    "empresa": "Tech Company Inc",
    "experiencia": "mid",
    "interes": ["React", "Node.js", "DevOps"]
  }'
```

**Respuesta (201 Created):**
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

## 2. Email duplicado

```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Pedro López",
    "email": "juan@example.com",
    "experiencia": "junior",
    "interes": ["Python"]
  }'
```

**Respuesta (409 Conflict):**
```json
{
  "error": "El email ya está registrado"
}
```

## 3. Validación: campo requerido faltante

```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "María López",
    "experiencia": "senior"
  }'
```

**Respuesta (400 Bad Request):**
```json
{
  "error": "El campo \"email\" es requerido y debe ser un email válido"
}
```

## 4. Validación: experiencia inválida

```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Carlos Pérez",
    "email": "carlos@example.com",
    "experiencia": "experto",
    "interes": ["Kubernetes"]
  }'
```

**Respuesta (400 Bad Request):**
```json
{
  "error": "El campo \"experiencia\" es requerido (junior|mid|senior)"
}
```

## 5. Ver todos los registros

```bash
curl http://localhost:3000/attendees
```

**Respuesta (200 OK):**
```json
{
  "total": 1,
  "data": [
    {
      "id": "abc123xyz",
      "nombre": "Juan García",
      "email": "juan@example.com",
      "empresa": "Tech Company Inc",
      "experiencia": "mid",
      "interes": ["React", "Node.js", "DevOps"],
      "fechaRegistro": "2026-06-06T10:30:00.000Z"
    }
  ]
}
```

## 6. Verificar estado del servidor

```bash
curl http://localhost:3000/health
```

**Respuesta (200 OK):**
```json
{
  "status": "ok"
}
```
