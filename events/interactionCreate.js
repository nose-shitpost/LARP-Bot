const { Events, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { createTicketChannel, hasOpenTicket } = require('../utils/tickets');
const { updateTicketActivity, createVerificacion, getVerificacionByUserId } = require('../database');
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
            } else if (interaction.customId === 'verificacion_start') {
                await handleVerificacionStart(interaction);
            } else if (interaction.customId === 'continuar_preguntas') {
                await handleContinuarPreguntas(interaction);
            } else if (interaction.customId.startsWith('aprobar_') || interaction.customId.startsWith('rechazar_') || interaction.customId.startsWith('ver_completa_')) {
                await handleVerificacionStaff(interaction);
            } else if (interaction.customId.startsWith('votacion_')) {
                const { manejarVoto } = require('../commands/votacion');
                await manejarVoto(interaction);
            }
        }

        // Manejar modales de verificación
        if (interaction.isModalSubmit()) {
            if (interaction.customId === 'verificacion_modal_1') {
                await handleVerificacionModal1(interaction);
            } else if (interaction.customId === 'verificacion_modal_2') {
                await handleVerificacionModal2(interaction);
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

// Variables temporales para almacenar respuestas de verificación en progreso
const verificacionesEnProgreso = new Map();

// Preguntas de roleplay (labels cortos para Discord)
const preguntasRol = [
    "Pregunta 1: ¿Qué es el metagaming?",
    "Pregunta 2: Tu personaje muere en RP",
    "Pregunta 3: ¿Qué es romper el rol?",
    "Pregunta 4: Diferencia entre IC y OOC",
    "Pregunta 5: Jugador rompe reglas RP",
    "Pregunta 6: Desarrollar historias",
    "Pregunta 7: ¿Qué es powergaming?",
    "Pregunta 8: Conflicto entre personajes",
    "Pregunta 9: Coherencia del personaje",
    "Pregunta 10: Ambiente RP positivo"
];

// Preguntas completas (para placeholders)
const preguntasCompletas = [
    "¿Qué es el metagaming y por qué está prohibido en el roleplay?",
    "¿Cómo reaccionarías si tu personaje muere en roleplay?",
    "¿Qué significa 'romper el rol' (break character) y cómo lo evitas?",
    "¿Cómo describirías la diferencia entre IC (In Character) y OOC (Out of Character)?",
    "¿Qué harías si otro jugador no respeta las reglas del roleplay?",
    "¿Cómo desarrollarías una historia colaborativa con otros personajes?",
    "¿Qué es el powergaming y cómo lo evitarías en tus interacciones?",
    "¿Cómo manejarías un conflicto entre tu personaje y otro jugador?",
    "¿Por qué es importante mantener la coherencia del personaje en todo momento?",
    "¿Cómo contribuirías a crear un ambiente de roleplay positivo y respetuoso?"
];

async function handleVerificacionStart(interaction) {
    try {
        // Verificar si ya tiene una verificación
        const verificacionExistente = await getVerificacionByUserId(interaction.user.id);
        
        if (verificacionExistente) {
            const embed = new EmbedBuilder()
                .setColor(colors.warning)
                .setTitle('⚠️ Verificación Existente')
                .setDescription(`Ya tienes una verificación con estado: **${verificacionExistente.estado}**`)
                .setTimestamp();

            return await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        // Crear modal para información básica
        const modal = new ModalBuilder()
            .setCustomId('verificacion_modal_1')
            .setTitle('Verificación - Información Personal');

        const comoNosConociste = new TextInputBuilder()
            .setCustomId('como_nos_conociste')
            .setLabel('¿Cómo nos conociste?')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Describe cómo llegaste a este servidor...')
            .setRequired(true)
            .setMaxLength(500);

        const haRoleado = new TextInputBuilder()
            .setCustomId('ha_roleado_antes')
            .setLabel('¿Has roleado antes en otro servidor?')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Comparte tu experiencia en roleplay...')
            .setRequired(true)
            .setMaxLength(500);

        const linkRoblox = new TextInputBuilder()
            .setCustomId('link_roblox')
            .setLabel('Link de tu perfil de Roblox')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('https://www.roblox.com/users/XXXXXX/profile')
            .setRequired(true);

        const row1 = new ActionRowBuilder().addComponents(comoNosConociste);
        const row2 = new ActionRowBuilder().addComponents(haRoleado);
        const row3 = new ActionRowBuilder().addComponents(linkRoblox);

        modal.addComponents(row1, row2, row3);

        await interaction.showModal(modal);

    } catch (error) {
        console.error('Error en verificación start:', error);
        
        const errorEmbed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Error')
            .setDescription('Ocurrió un error al iniciar la verificación.')
            .setTimestamp();

        await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
}

async function handleVerificacionModal1(interaction) {
    try {
        const comoNosConociste = interaction.fields.getTextInputValue('como_nos_conociste');
        const haRoleado = interaction.fields.getTextInputValue('ha_roleado_antes');
        const linkRoblox = interaction.fields.getTextInputValue('link_roblox');

        // Guardar información temporal
        verificacionesEnProgreso.set(interaction.user.id, {
            como_nos_conociste: comoNosConociste,
            ha_roleado_antes: haRoleado,
            link_roblox: linkRoblox,
            respuestas_rol: [],
            pregunta_actual: 0
        });

        // Responder al modal y luego mostrar confirmación
        const confirmEmbed = new EmbedBuilder()
            .setColor(colors.success)
            .setTitle('✅ Información Personal Registrada')
            .setDescription(`
¡Perfecto! Ahora comenzaremos con las 10 preguntas de roleplay.

**📝 Información registrada:**
• Cómo nos conociste: ✅
• Experiencia previa: ✅
• Link de Roblox: ✅

**🎭 Siguientes pasos:**
Responderás 10 preguntas sobre roleplay. Cada pregunta aparecerá en un modal separado.

**¡Empezamos!** 🚀
            `)
            .setFooter({ text: 'Los Ángeles RP | Verificación en progreso' })
            .setTimestamp();

        const continuarBtn = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('continuar_preguntas')
                    .setLabel('Comenzar Preguntas RP')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🎭')
            );

        await interaction.reply({ embeds: [confirmEmbed], components: [continuarBtn], ephemeral: true });

    } catch (error) {
        console.error('Error en modal 1:', error);
    }
}

async function mostrarPreguntaRoleplay(interaction, numeroPregunta) {
    const datosUsuario = verificacionesEnProgreso.get(interaction.user.id);
    
    if (!datosUsuario || numeroPregunta >= preguntasRol.length) {
        // Finalizar verificación
        await finalizarVerificacion(interaction);
        return;
    }

    const modal = new ModalBuilder()
        .setCustomId('verificacion_modal_2')
        .setTitle(`Pregunta de Roleplay ${numeroPregunta + 1}/10`);

    const preguntaInput = new TextInputBuilder()
        .setCustomId('respuesta_rol')
        .setLabel(preguntasRol[numeroPregunta])
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder(preguntasCompletas[numeroPregunta])
        .setRequired(true)
        .setMaxLength(1000);

    const row = new ActionRowBuilder().addComponents(preguntaInput);
    modal.addComponents(row);

    await interaction.showModal(modal);
}

async function handleVerificacionModal2(interaction) {
    try {
        const respuesta = interaction.fields.getTextInputValue('respuesta_rol');
        const datosUsuario = verificacionesEnProgreso.get(interaction.user.id);
        
        if (!datosUsuario) {
            const embed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Se perdió la información de verificación. Por favor, inicia de nuevo.')
                .setTimestamp();

            return await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        // Guardar respuesta
        datosUsuario.respuestas_rol.push(respuesta);
        datosUsuario.pregunta_actual++;

        // Calcular puntuación básica (longitud y calidad de respuesta)
        let puntuacionRespuesta = 0;
        if (respuesta.length > 50) puntuacionRespuesta += 0.3;
        if (respuesta.length > 100) puntuacionRespuesta += 0.4;
        if (respuesta.includes('roleplay') || respuesta.includes('personaje') || respuesta.includes('historia')) {
            puntuacionRespuesta += 0.3;
        }

        datosUsuario.puntuacion = (datosUsuario.puntuacion || 0) + Math.min(puntuacionRespuesta, 1);

        // Actualizar datos
        verificacionesEnProgreso.set(interaction.user.id, datosUsuario);

        if (datosUsuario.pregunta_actual < preguntasRol.length) {
            // Mostrar siguiente pregunta
            const nextEmbed = new EmbedBuilder()
                .setColor(colors.success)
                .setTitle(`✅ Pregunta ${datosUsuario.pregunta_actual}/10 Completada`)
                .setDescription('¡Bien! Continuemos con la siguiente pregunta.')
                .setTimestamp();

            const nextBtn = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('continuar_preguntas')
                        .setLabel(`Pregunta ${datosUsuario.pregunta_actual + 1}/10`)
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📝')
                );

            await interaction.reply({ embeds: [nextEmbed], components: [nextBtn], ephemeral: true });
        } else {
            // Finalizar verificación
            await finalizarVerificacion(interaction);
        }

    } catch (error) {
        console.error('Error en modal 2:', error);
    }
}

async function finalizarVerificacion(interaction) {
    try {
        const datosUsuario = verificacionesEnProgreso.get(interaction.user.id);
        
        if (!datosUsuario) {
            return;
        }

        // Calcular puntuación final
        const puntuacionFinal = Math.round(datosUsuario.puntuacion || 0);

        // Guardar en base de datos
        const verificacionData = {
            user_id: interaction.user.id,
            como_nos_conociste: datosUsuario.como_nos_conociste,
            ha_roleado_antes: datosUsuario.ha_roleado_antes,
            link_roblox: datosUsuario.link_roblox,
            respuestas_rol: JSON.stringify(datosUsuario.respuestas_rol),
            puntuacion: puntuacionFinal
        };

        await createVerificacion(verificacionData);

        // Limpiar datos temporales
        verificacionesEnProgreso.delete(interaction.user.id);

        // Crear embed de confirmación
        const embed = new EmbedBuilder()
            .setColor(colors.success)
            .setTitle('✅ Verificación Completada')
            .setDescription(`
¡Gracias por completar tu verificación!

**📊 Resumen:**
• Preguntas respondidas: 10/10
• Puntuación obtenida: ${puntuacionFinal}/10
• Estado: Pendiente de revisión

**⏳ Próximos pasos:**
Tu verificación será revisada por el staff en las próximas horas. Recibirás una notificación cuando sea aprobada o si necesita correcciones.

¡Gracias por tu paciencia! 🎭
            `)
            .setFooter({ text: 'Los Ángeles RP | Sistema de Verificación' })
            .setTimestamp();

        if (interaction.replied) {
            await interaction.followUp({ embeds: [embed], ephemeral: true });
        } else {
            await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        // Notificar al staff
        const staffChannel = interaction.guild.channels.cache.find(
            channel => channel.name.includes('staff') || 
                      channel.name.includes('verificaciones') ||
                      channel.name.includes('admin')
        );

        if (staffChannel) {
            const staffEmbed = new EmbedBuilder()
                .setColor(colors.info)
                .setTitle('📋 Nueva Verificación Pendiente')
                .setDescription(`${interaction.user} ha completado su verificación.`)
                .addFields([
                    { name: '👤 Usuario', value: `${interaction.user.tag}`, inline: true },
                    { name: '📊 Puntuación', value: `${puntuacionFinal}/10`, inline: true },
                    { name: '📅 Fecha', value: new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' }), inline: true }
                ])
                .setTimestamp();

            await staffChannel.send({ embeds: [staffEmbed] });
        }

    } catch (error) {
        console.error('Error finalizando verificación:', error);
    }
}

async function handleContinuarPreguntas(interaction) {
    try {
        const datosUsuario = verificacionesEnProgreso.get(interaction.user.id);
        
        if (!datosUsuario) {
            const embed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Se perdió la información de verificación. Por favor, inicia de nuevo.')
                .setTimestamp();

            return await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        await mostrarPreguntaRoleplay(interaction, datosUsuario.pregunta_actual);

    } catch (error) {
        console.error('Error en continuar preguntas:', error);
    }
}

async function handleVerificacionStaff(interaction) {
    // Esta función manejará los botones de staff para aprobar/rechazar
    // Se implementará usando los comandos existentes
    await interaction.reply({ content: 'Usa los comandos /verificacion aprobar o /verificacion rechazar', ephemeral: true });
}
