const express = require('express');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());

const attendees = [];

app.post('/register', (req, res) => {
  try {
    const { nombre, email, empresa, experiencia, interes } = req.body;

    // Crear registro del asistente
    const attendee = {
      id: generateId(),
      nombre: nombre.trim(),
      email: email.toLowerCase(),
      empresa: empresa ? empresa.trim() : null,
      experiencia,
      interes,
      fechaRegistro: new Date().toISOString()
    };

    // Guardar asistente
    attendees.push(attendee);

    // Respuesta exitosa
    res.status(201).json({
      mensaje: 'Registro exitoso',
      data: attendee
    });

  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({
      error: 'Error interno del servidor'
    });
  }
});


app.get('/attendees', (req, res) => {
  res.json({
    total: attendees.length,
    data: attendees
  });
});

/**
 * GET /health
 * Verifica que el servidor está activo
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Función auxiliar para validar email
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Función auxiliar para generar ID único
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Manejo de errores 404
app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada'
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor de registro de eventos ejecutándose en puerto ${PORT}`);
  console.log(`POST /register - Registrar asistente`);
  console.log(`GET /attendees - Ver todos los registros`);
  console.log(`GET /health - Verificar estado`);
});
