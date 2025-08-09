const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { colors } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('abrir-servidor')
        .setDescription('Abrir el servidor de roleplay (Solo LARP|STAFF)')
        .addStringOption(option =>
            option.setName('motivo')
                .setDescription('Motivo de apertura del servidor')
                .setRequired(false))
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

            const motivo = interaction.options.getString('motivo') || 'Apertura programada del servidor';

            // Crear embed de apertura
            const embed = new EmbedBuilder()
                .setColor(colors.success)
                .setTitle('🟢 SERVIDOR ABIERTO')
                .setDescription(`
**El servidor de Los Ángeles RP está ahora ABIERTO**

🎭 **¡Es hora del roleplay!**
Todos los ciudadanos pueden conectarse y participar en las actividades del servidor.

**📝 Motivo:** ${motivo}
**👮 Abierto por:** <@${interaction.user.id}>
**📅 Fecha:** ${new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })}
**🕐 Hora:** ${new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' })}

**¡Que comience la diversión!** 🎉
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
                .setColor(colors.success)
                .setTitle('✅ Servidor Abierto Exitosamente')
                .setDescription(`El servidor ha sido abierto y el anuncio fue enviado${announcementChannel ? ` a ${announcementChannel}` : ''}.`)
                .addFields([
                    { name: '📝 Motivo', value: motivo, inline: false },
                    { name: '👮 Staff', value: `<@${interaction.user.id}>`, inline: true },
                    { name: '📅 Hora', value: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles' }), inline: true }
                ])
                .setTimestamp();

            await interaction.reply({ embeds: [staffEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error en comando abrir-servidor:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al abrir el servidor.')
                .setTimestamp();

            if (interaction.replied) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};