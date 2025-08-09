const { EmbedBuilder } = require('discord.js');
const { colors } = require('../config');

/**
 * Crear embed de éxito
 */
function createSuccessEmbed(title, description, fields = []) {
    const embed = new EmbedBuilder()
        .setColor(colors.success)
        .setTitle(`✅ ${title}`)
        .setDescription(description)
        .setTimestamp();

    if (fields.length > 0) {
        embed.addFields(fields);
    }

    return embed;
}

/**
 * Crear embed de error
 */
function createErrorEmbed(title, description, fields = []) {
    const embed = new EmbedBuilder()
        .setColor(colors.error)
        .setTitle(`❌ ${title}`)
        .setDescription(description)
        .setTimestamp();

    if (fields.length > 0) {
        embed.addFields(fields);
    }

    return embed;
}

/**
 * Crear embed de advertencia
 */
function createWarningEmbed(title, description, fields = []) {
    const embed = new EmbedBuilder()
        .setColor(colors.warning)
        .setTitle(`⚠️ ${title}`)
        .setDescription(description)
        .setTimestamp();

    if (fields.length > 0) {
        embed.addFields(fields);
    }

    return embed;
}

/**
 * Crear embed de información
 */
function createInfoEmbed(title, description, fields = []) {
    const embed = new EmbedBuilder()
        .setColor(colors.info)
        .setTitle(`ℹ️ ${title}`)
        .setDescription(description)
        .setTimestamp();

    if (fields.length > 0) {
        embed.addFields(fields);
    }

    return embed;
}

/**
 * Crear embed de ticket
 */
function createTicketEmbed(user, category, categoryData) {
    return new EmbedBuilder()
        .setColor(colors.primary)
        .setTitle(`🎫 Ticket de ${categoryData.name}`)
        .setDescription(`
**Hola ${user}!**

Tu ticket ha sido creado exitosamente. Un miembro del staff te atenderá pronto.

**Información del ticket:**
${categoryData.emoji} **Categoría:** ${categoryData.name}
📝 **Descripción:** ${categoryData.description}
⏰ **Creado:** ${new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })}

**¿Qué hacer mientras esperas?**
• Describe tu problema o consulta de manera clara
• Proporciona toda la información necesaria
• Ten paciencia, nuestro staff te atenderá lo antes posible

**Nota:** Los tickets inactivos se cerrarán automáticamente después de 24 horas.
        `)
        .setThumbnail(user.displayAvatarURL())
        .setFooter({ text: 'Sistema de Tickets | Los Ángeles RP' })
        .setTimestamp();
}

module.exports = {
    createSuccessEmbed,
    createErrorEmbed,
    createWarningEmbed,
    createInfoEmbed,
    createTicketEmbed
};
