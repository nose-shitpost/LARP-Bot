const { Events, EmbedBuilder } = require('discord.js');
const { createTicketChannel, hasOpenTicket } = require('../utils/tickets');
const { updateTicketActivity } = require('../database');
const { colors } = require('../config');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction) {
        // Manejar comandos slash
        if (interaction.isChatInputCommand()) {
            const command = interaction.client.commands.get(interaction.commandName);

            if (!command) {
                console.error(`No se encontró el comando ${interaction.commandName}.`);
                return;
            }

            try {
                await command.execute(interaction);
            } catch (error) {
                console.error('Error ejecutando comando:', error);
                
                const errorEmbed = new EmbedBuilder()
                    .setColor(colors.error)
                    .setTitle('❌ Error')
                    .setDescription('Ocurrió un error al ejecutar este comando.')
                    .setTimestamp();

                if (interaction.replied || interaction.deferred) {
                    await interaction.editReply({ embeds: [errorEmbed] });
                } else {
                    await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
                }
            }
        }

        // Manejar botones de tickets
        if (interaction.isButton()) {
            if (interaction.customId.startsWith('ticket_')) {
                await handleTicketButton(interaction);
            } else if (interaction.customId === 'close_ticket') {
                await handleCloseTicket(interaction);
            }
        }

        // Actualizar actividad del ticket si la interacción es en un canal de ticket
        if (interaction.channel && interaction.channel.name && interaction.channel.name.startsWith('ticket-')) {
            const ticketId = interaction.channel.name.replace('ticket-', '');
            try {
                await updateTicketActivity(ticketId);
            } catch (error) {
                console.error('Error actualizando actividad del ticket:', error);
            }
        }
    }
};

async function handleTicketButton(interaction) {
    try {
        const category = interaction.customId.replace('ticket_', '');
        const userId = interaction.user.id;

        // Verificar si el usuario ya tiene un ticket abierto
        if (await hasOpenTicket(interaction.guild, userId)) {
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.warning)
                .setTitle('⚠️ Ticket Existente')
                .setDescription('Ya tienes un ticket abierto. Por favor, ciérralo antes de crear uno nuevo.')
                .setTimestamp();

            return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        await interaction.deferReply({ ephemeral: true });

        // Crear canal de ticket
        const ticketChannel = await createTicketChannel(interaction.guild, interaction.user, category);

        if (ticketChannel) {
            const successEmbed = new EmbedBuilder()
                .setColor(colors.success)
                .setTitle('✅ Ticket Creado')
                .setDescription(`Tu ticket ha sido creado: ${ticketChannel}`)
                .setTimestamp();

            await interaction.editReply({ embeds: [successEmbed] });
        } else {
            throw new Error('No se pudo crear el canal del ticket');
        }

    } catch (error) {
        console.error('Error creando ticket:', error);
        
        const errorEmbed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Error')
            .setDescription('No se pudo crear el ticket. Por favor, contacta con un administrador.')
            .setTimestamp();

        if (interaction.deferred) {
            await interaction.editReply({ embeds: [errorEmbed] });
        } else {
            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
}

async function handleCloseTicket(interaction) {
    try {
        if (!interaction.channel.name.startsWith('ticket-')) {
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Este comando solo se puede usar en canales de tickets.')
                .setTimestamp();

            return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }

        await interaction.deferReply();

        const { closeTicketChannel } = require('../utils/tickets');
        await closeTicketChannel(interaction.channel, interaction.user);

        const closeEmbed = new EmbedBuilder()
            .setColor(colors.info)
            .setTitle('🔒 Cerrando Ticket')
            .setDescription('Este ticket se cerrará en 5 segundos...')
            .addFields([
                { name: '👮 Cerrado por', value: `<@${interaction.user.id}>`, inline: true },
                { name: '📅 Fecha de cierre', value: new Date().toLocaleDateString('es-MX'), inline: true }
            ])
            .setTimestamp();

        await interaction.editReply({ embeds: [closeEmbed] });

        // Eliminar canal después de 5 segundos
        setTimeout(async () => {
            try {
                await interaction.channel.delete('Ticket cerrado');
            } catch (error) {
                console.error('Error eliminando canal de ticket:', error);
            }
        }, 5000);

    } catch (error) {
        console.error('Error cerrando ticket:', error);
        
        const errorEmbed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Error')
            .setDescription('No se pudo cerrar el ticket.')
            .setTimestamp();

        await interaction.editReply({ embeds: [errorEmbed] });
    }
}
