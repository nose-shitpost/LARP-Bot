const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { colors } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('cerrar-servidor')
        .setDescription('Cerrar el servidor de roleplay (Solo LARP|STAFF)')
        .addStringOption(option =>
            option.setName('motivo')
                .setDescription('Motivo del cierre del servidor')
                .setRequired(false))
        .addIntegerOption(option =>
            option.setName('duracion')
                .setDescription('Duración del cierre en horas (opcional)')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(168))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        try {
            // Verificar rol específico LARP|STAFF
            const hasStaffRole = interaction.member.roles.cache.some(role => 
                role.name === 'LARP|STAFF'
            );

            if (!hasStaffRole) {
                const embed = new EmbedBuilder()
                    .setColor(colors.error)
                    .setTitle('❌ Sin Permisos')
                    .setDescription('Solo los miembros con rol **LARP|STAFF** pueden usar este comando.')
                    .setTimestamp();

                return await interaction.reply({ embeds: [embed], ephemeral: true });
            }

            const motivo = interaction.options.getString('motivo') || 'Mantenimiento programado del servidor';
            const duracion = interaction.options.getInteger('duracion');

            // Crear embed de cierre
            const embed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('🔴 SERVIDOR CERRADO')
                .setDescription(`
**El servidor de Los Ángeles RP está ahora CERRADO**

⛔ **Acceso Restringido**
El servidor no está disponible para roleplay en este momento.

**📝 Motivo:** ${motivo}
**👮 Cerrado por:** <@${interaction.user.id}>
**📅 Fecha:** ${new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })}
**🕐 Hora:** ${new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })}
${duracion ? `**⏰ Duración:** ${duracion} hora(s)` : '**⏰ Duración:** Sin especificar'}

${duracion ? `**🔓 Reapertura estimada:** ${new Date(Date.now() + duracion * 60 * 60 * 1000).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })}` : ''}

**¡Gracias por su comprensión!** 🙏
                `)
                .setFooter({ text: 'Los Ángeles RP | Sistema de Staff' })
                .setTimestamp();

            // Buscar canal de anuncios
            const announcementChannel = interaction.guild.channels.cache.find(
                channel => 
                    channel.name.includes('anuncios') || 
                    channel.name.includes('announcements') ||
                    channel.name.includes('general') ||
                    channel.name.includes('servidor')
            );

            // Enviar anuncio público
            if (announcementChannel) {
                await announcementChannel.send({ 
                    embeds: [embed],
                    content: '@everyone'
                });
            }

            // Responder al staff
            const staffEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('✅ Servidor Cerrado Exitosamente')
                .setDescription(`El servidor ha sido cerrado y el anuncio fue enviado${announcementChannel ? ` a ${announcementChannel}` : ''}.`)
                .addFields([
                    { name: '📝 Motivo', value: motivo, inline: false },
                    { name: '👮 Staff', value: `<@${interaction.user.id}>`, inline: true },
                    { name: '📅 Hora', value: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' }), inline: true },
                    ...(duracion ? [{ name: '⏰ Duración', value: `${duracion} hora(s)`, inline: true }] : [])
                ])
                .setTimestamp();

            await interaction.reply({ embeds: [staffEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error en comando cerrar-servidor:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al cerrar el servidor.')
                .setTimestamp();

            if (interaction.replied) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};