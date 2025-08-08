module.exports = {
    // Colores para embeds
    colors: {
        primary: '#3498db',
        success: '#2ecc71',
        warning: '#f39c12',
        error: '#e74c3c',
        info: '#9b59b6'
    },
    
    // Configuración de tickets
    tickets: {
        category: process.env.TICKETS_CATEGORY || 'TICKETS',
        inactiveTime: 24 * 60 * 60 * 1000, // 24 horas en milisegundos
        staffRole: process.env.STAFF_ROLE || 'Staff',
        logChannel: process.env.LOG_CHANNEL || null
    },
    
    // Categorías de tickets
    ticketCategories: {
        'soporte_general': {
            name: 'Soporte General',
            emoji: '🎫',
            description: 'Soporte técnico y consultas generales'
        },
        'reportes': {
            name: 'Reportes',
            emoji: '📋',
            description: 'Reportar problemas o infracciones'
        },
        'sugerencias': {
            name: 'Sugerencias',
            emoji: '💡',
            description: 'Comparte tus ideas y sugerencias'
        },
        'ine_ayuda': {
            name: 'Ayuda con INE',
            emoji: '📄',
            description: 'Asistencia con documentos INE'
        }
    }
};
