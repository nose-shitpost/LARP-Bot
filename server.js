const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// Endpoint para que UptimeRobot pueda hacer ping
app.get('/', (req, res) => {
    res.json({
        status: 'online',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        message: 'Los Ángeles RP Bot está funcionando correctamente'
    });
});

// Endpoint de salud
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString()
    });
});

// Iniciar servidor web
app.listen(port, '0.0.0.0', () => {
    console.log(`🌐 Servidor web funcionando en puerto ${port}`);
    console.log(`📡 URL para UptimeRobot: https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`);
});

module.exports = app;