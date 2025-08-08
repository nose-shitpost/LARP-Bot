const { ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { createTicket, closeTicket, getInactiveTickets } = require('../database');
const { createTicketEmbed, createWarningEmbed } = require('./embeds');
const { tickets: ticketsConfig, ticketCategories, colors } = require('../config');

/**
 * Verificar si un usuario tiene un ticket abierto
 */
async function hasOpenTicket(guild, userId) {
    const channels = guild.channels.cache.filter(channel => 
        channel.name.startsWith('ticket-') && 
        channel.name.includes(userId.slice(-4))
    );
    
    return channels.size > 0;
}

/**
 * Crear canal de ticket
 */
async function createTicketChannel(guild, user, categoryKey) {
    try {
        const category = ticketCategories[categoryKey];
        if (!category) {
            throw new Error('Categoría de ticket no válida');
        }

        // Buscar o crear categoría de tickets
        let ticketCategory = guild.channels.cache.find(
            c => c.type === ChannelType.GuildCategory && 
            c.name.toLowerCase() === ticketsConfig.category.toLowerCase()
        );

        if (!ticketCategory) {
            ticketCategory = await guild.channels.create({
                name: ticketsConfig.category,
                type: ChannelType.GuildCategory,
                permissionOverwrites: [
                    {
                        id: guild.roles.everyone,
                        deny: [PermissionFlagsBits.ViewChannel]
                    }
                ]
            });
        }

        // Crear ID único para el ticket
        const ticketId = `${user.id.slice(-4)}-${Date.now().toString().slice(-6)}`;
        const channelName = `ticket-${ticketId}`;

        // Crear canal de ticket
        const ticketChannel = await guild.channels.create({
            name: channelName,
            type: ChannelType.GuildText,
            parent: ticketCategory.id,
            permissionOverwrites: [
                {
                    id: guild.roles.everyone,
                    deny: [PermissionFlagsBits.ViewChannel]
                },
                {
                    id: user.id,
                    allow: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.SendMessages,
                        PermissionFlagsBits.ReadMessageHistory
                    ]
                }
            ]
        });

        // Agregar permisos para el rol de staff si existe
        const staffRole = guild.roles.cache.find(role => 
            role.name.toLowerCase() === ticketsConfig.staffRole.toLowerCase()
        );
        
        if (staffRole) {
            await ticketChannel.permissionOverwrites.create(staffRole, {
                ViewChannel: true,
                SendMessages: true,
                ManageMessages: true,
                ReadMessageHistory: true
            });
        }

        // Crear embed de bienvenida
        const welcomeEmbed = createTicketEmbed(user, categoryKey, category);

        // Crear botón de cerrar ticket
        const closeButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('close_ticket')
                    .setLabel('Cerrar Ticket')
                    .setEmoji('🔒')
                    .setStyle(ButtonStyle.Danger)
            );

        // Enviar mensaje de bienvenida
        await ticketChannel.send({
            content: `${user} ${staffRole ? `|| ${staffRole}` : ''}`,
            embeds: [welcomeEmbed],
            components: [closeButton]
        });

        // Guardar ticket en la base de datos
        await createTicket({
            id: ticketId,
            user_id: user.id,
            channel_id: ticketChannel.id,
            category: categoryKey
        });

        return ticketChannel;

    } catch (error) {
        console.error('Error creando canal de ticket:', error);
        return null;
    }
}

/**
 * Cerrar canal de ticket
 */
async function closeTicketChannel(channel, closedBy) {
    try {
        if (!channel.name.startsWith('ticket-')) {
            throw new Error('No es un canal de ticket válido');
        }

        const ticketId = channel.name.replace('ticket-', '');
        
        // Marcar ticket como cerrado en la base de datos
        await closeTicket(ticketId);

        // Log del cierre si hay canal de logs configurado
        const logChannelId = ticketsConfig.logChannel;
        if (logChannelId) {
            const logChannel = channel.guild.channels.cache.get(logChannelId);
            if (logChannel) {
                const logEmbed = createWarningEmbed(
                    'Ticket Cerrado',
                    `El ticket \`${channel.name}\` ha sido cerrado.`,
                    [
                        { name: '👮 Cerrado por', value: `<@${closedBy.id}>`, inline: true },
                        { name: '📅 Fecha', value: new Date().toLocaleString('es-MX'), inline: true },
                        { name: '🆔 ID del Ticket', value: ticketId, inline: true }
                    ]
                );

                await logChannel.send({ embeds: [logEmbed] });
            }
        }

        console.log(`Ticket ${ticketId} cerrado por ${closedBy.tag}`);

    } catch (error) {
        console.error('Error cerrando ticket:', error);
        throw error;
    }
}

/**
 * Verificar y cerrar tickets inactivos
 */
async function checkInactiveTickets(client) {
    try {
        const hoursLimit = ticketsConfig.inactiveTime / (60 * 60 * 1000); // Convertir a horas
        const inactiveTickets = await getInactiveTickets(hoursLimit);

        for (const ticket of inactiveTickets) {
            const guild = client.guilds.cache.first(); // Asumiendo un solo servidor
            if (!guild) continue;

            const channel = guild.channels.cache.get(ticket.channel_id);
            if (!channel) {
                // Canal ya eliminado, marcar ticket como cerrado
                await closeTicket(ticket.id);
                continue;
            }

            try {
                // Enviar mensaje de advertencia antes de cerrar
                const warningEmbed = createWarningEmbed(
                    'Ticket Inactivo',
                    `Este ticket será cerrado automáticamente en 5 minutos por inactividad (24+ horas sin mensajes).`
                );

                await channel.send({ embeds: [warningEmbed] });

                // Cerrar ticket después de 5 minutos
                setTimeout(async () => {
                    try {
                        await closeTicket(ticket.id);
                        await channel.delete('Ticket cerrado por inactividad');
                        console.log(`Ticket ${ticket.id} cerrado automáticamente por inactividad`);
                    } catch (error) {
                        console.error(`Error cerrando ticket inactivo ${ticket.id}:`, error);
                    }
                }, 5 * 60 * 1000);

            } catch (error) {
                console.error(`Error procesando ticket inactivo ${ticket.id}:`, error);
            }
        }

        if (inactiveTickets.length > 0) {
            console.log(`Procesados ${inactiveTickets.length} tickets inactivos`);
        }

    } catch (error) {
        console.error('Error verificando tickets inactivos:', error);
    }
}

module.exports = {
    hasOpenTicket,
    createTicketChannel,
    closeTicketChannel,
    checkInactiveTickets
};
