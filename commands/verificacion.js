const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, PermissionFlagsBits } = require('discord.js');
const { colors } = require('../config');
const { createVerificacion, getVerificacionByUserId, getPendingVerificaciones, updateVerificacionEstado } = require('../database');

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

module.exports = {
    data: new SlashCommandBuilder()
        .setName('verificacion')
        .setDescription('Sistema de verificación para nuevos miembros')
        .addSubcommand(subcommand =>
            subcommand
                .setName('iniciar')
                .setDescription('Iniciar proceso de verificación'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('revisar')
                .setDescription('Revisar verificaciones pendientes (Solo Staff)')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario a revisar (opcional)')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('aprobar')
                .setDescription('Aprobar verificación (Solo Staff)')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario a aprobar')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('rechazar')
                .setDescription('Rechazar verificación (Solo Staff)')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario a rechazar')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('razon')
                        .setDescription('Razón del rechazo')
                        .setRequired(true)))
        .setDefaultMemberPermissions(null),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'iniciar':
                    await handleIniciar(interaction);
                    break;
                case 'revisar':
                    await handleRevisar(interaction);
                    break;
                case 'aprobar':
                    await handleAprobar(interaction);
                    break;
                case 'rechazar':
                    await handleRechazar(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error en comando verificación:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al procesar la verificación.')
                .setTimestamp();

            if (interaction.replied) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};

async function handleIniciar(interaction) {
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

    // Crear embed de bienvenida
    const welcomeEmbed = new EmbedBuilder()
        .setColor(colors.primary)
        .setTitle('🔍 Sistema de Verificación - Los Ángeles RP')
        .setDescription(`
**¡Bienvenido al proceso de verificación!**

Para formar parte de nuestra comunidad, necesitamos conocerte mejor. El proceso incluye:

📝 **Información personal**
🎭 **Preguntas sobre roleplay (10 preguntas)**
🎮 **Tu experiencia en otros servidores**
🔗 **Tu perfil de Roblox**

**¿Estás listo para comenzar?**
        `)
        .addFields([
            {
                name: '⏰ Tiempo estimado',
                value: '5-10 minutos',
                inline: true
            },
            {
                name: '📋 Requisitos',
                value: 'Responder todas las preguntas honestamente',
                inline: true
            }
        ])
        .setFooter({ text: 'Los Ángeles RP | Sistema de Verificación' })
        .setTimestamp();

    const button = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('verificacion_start')
                .setLabel('Comenzar Verificación')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🚀')
        );

    await interaction.reply({ 
        embeds: [welcomeEmbed], 
        components: [button],
        ephemeral: true 
    });
}

async function handleRevisar(interaction) {
    // Verificar permisos de staff
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
        const embed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Sin Permisos')
            .setDescription('No tienes permisos para revisar verificaciones.')
            .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const usuario = interaction.options.getUser('usuario');

    if (usuario) {
        // Revisar verificación específica
        const verificacion = await getVerificacionByUserId(usuario.id);
        
        if (!verificacion) {
            const embed = new EmbedBuilder()
                .setColor(colors.warning)
                .setTitle('❌ No Encontrado')
                .setDescription(`${usuario} no tiene ninguna verificación registrada.`)
                .setTimestamp();

            return await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        await mostrarVerificacion(interaction, verificacion, usuario);
    } else {
        // Mostrar todas las verificaciones pendientes
        const verificacionesPendientes = await getPendingVerificaciones();
        
        if (verificacionesPendientes.length === 0) {
            const embed = new EmbedBuilder()
                .setColor(colors.info)
                .setTitle('✅ Sin Verificaciones Pendientes')
                .setDescription('No hay verificaciones pendientes por revisar.')
                .setTimestamp();

            return await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        await mostrarListaVerificaciones(interaction, verificacionesPendientes);
    }
}

async function handleAprobar(interaction) {
    // Verificar permisos de staff
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
        const embed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Sin Permisos')
            .setDescription('No tienes permisos para aprobar verificaciones.')
            .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const usuario = interaction.options.getUser('usuario');
    const verificacion = await getVerificacionByUserId(usuario.id);

    if (!verificacion) {
        const embed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('❌ No Encontrado')
            .setDescription(`${usuario} no tiene ninguna verificación registrada.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (verificacion.estado !== 'pendiente') {
        const embed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('⚠️ Estado Inválido')
            .setDescription(`La verificación de ${usuario} ya fue procesada (${verificacion.estado}).`)
            .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // Actualizar estado
    await updateVerificacionEstado(usuario.id, 'aprobada', interaction.user.id);

    // Buscar rol de verificado
    const rolVerificado = interaction.guild.roles.cache.find(role => 
        role.name.toLowerCase().includes('verificado') || 
        role.name.toLowerCase().includes('verified') ||
        role.name.toLowerCase().includes('miembro')
    );

    if (rolVerificado) {
        try {
            const member = await interaction.guild.members.fetch(usuario.id);
            await member.roles.add(rolVerificado);
        } catch (error) {
            console.error('Error al asignar rol:', error);
        }
    }

    const embed = new EmbedBuilder()
        .setColor(colors.success)
        .setTitle('✅ Verificación Aprobada')
        .setDescription(`La verificación de ${usuario} ha sido aprobada exitosamente.`)
        .addFields([
            { name: '👮 Aprobado por', value: `<@${interaction.user.id}>`, inline: true },
            { name: '📅 Fecha', value: new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' }), inline: true }
        ])
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    // Notificar al usuario
    try {
        const dmEmbed = new EmbedBuilder()
            .setColor(colors.success)
            .setTitle('🎉 ¡Verificación Aprobada!')
            .setDescription(`
¡Felicidades! Tu verificación en **Los Ángeles RP** ha sido aprobada.

Ya puedes acceder a todos los canales del servidor y participar en el roleplay.

¡Bienvenido oficialmente a la comunidad! 🎭
            `)
            .setFooter({ text: 'Los Ángeles RP | Staff Team' })
            .setTimestamp();

        await usuario.send({ embeds: [dmEmbed] });
    } catch (error) {
        console.log(`No se pudo enviar DM a ${usuario.tag}`);
    }
}

async function handleRechazar(interaction) {
    // Verificar permisos de staff
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
        const embed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Sin Permisos')
            .setDescription('No tienes permisos para rechazar verificaciones.')
            .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const usuario = interaction.options.getUser('usuario');
    const razon = interaction.options.getString('razon');
    const verificacion = await getVerificacionByUserId(usuario.id);

    if (!verificacion) {
        const embed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('❌ No Encontrado')
            .setDescription(`${usuario} no tiene ninguna verificación registrada.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // Actualizar estado
    await updateVerificacionEstado(usuario.id, 'rechazada', interaction.user.id);

    const embed = new EmbedBuilder()
        .setColor(colors.error)
        .setTitle('❌ Verificación Rechazada')
        .setDescription(`La verificación de ${usuario} ha sido rechazada.`)
        .addFields([
            { name: '📝 Razón', value: razon, inline: false },
            { name: '👮 Rechazado por', value: `<@${interaction.user.id}>`, inline: true },
            { name: '📅 Fecha', value: new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' }), inline: true }
        ])
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    // Notificar al usuario
    try {
        const dmEmbed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Verificación Rechazada')
            .setDescription(`
Tu verificación en **Los Ángeles RP** ha sido rechazada por la siguiente razón:

**${razon}**

Puedes intentar verificarte nuevamente después de 24 horas, asegurándote de cumplir con todos los requisitos.
            `)
            .setFooter({ text: 'Los Ángeles RP | Staff Team' })
            .setTimestamp();

        await usuario.send({ embeds: [dmEmbed] });
    } catch (error) {
        console.log(`No se pudo enviar DM a ${usuario.tag}`);
    }
}

async function mostrarVerificacion(interaction, verificacion, usuario) {
    const respuestas = JSON.parse(verificacion.respuestas_rol);
    
    const embed = new EmbedBuilder()
        .setColor(colors.info)
        .setTitle(`📋 Verificación de ${usuario.tag}`)
        .setDescription(`
**📝 Información Personal:**
• **¿Cómo nos conociste?** ${verificacion.como_nos_conociste}
• **¿Has roleado antes?** ${verificacion.ha_roleado_antes}
• **Link de Roblox:** ${verificacion.link_roblox}

**🎭 Puntuación RP:** ${verificacion.puntuacion}/10
**📅 Enviado:** ${new Date(verificacion.created_at).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })}
        `)
        .setThumbnail(usuario.displayAvatarURL())
        .setTimestamp();

    // Agregar algunas respuestas de ejemplo
    const respuestasTexto = respuestas.slice(0, 3).map((resp, index) => 
        `**P${index + 1}:** ${preguntasCompletas[index]}\n**R:** ${resp}`
    ).join('\n\n');

    embed.addFields([
        { name: '📝 Respuestas de Roleplay (Muestra)', value: respuestasTexto || 'Sin respuestas', inline: false }
    ]);

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId(`aprobar_${usuario.id}`)
                .setLabel('Aprobar')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅'),
            new ButtonBuilder()
                .setCustomId(`rechazar_${usuario.id}`)
                .setLabel('Rechazar')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('❌'),
            new ButtonBuilder()
                .setCustomId(`ver_completa_${usuario.id}`)
                .setLabel('Ver Completa')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('👁️')
        );

    await interaction.reply({ embeds: [embed], components: [buttons], ephemeral: true });
}

async function mostrarListaVerificaciones(interaction, verificaciones) {
    const embed = new EmbedBuilder()
        .setColor(colors.info)
        .setTitle('📋 Verificaciones Pendientes')
        .setDescription(`Hay **${verificaciones.length}** verificaciones pendientes de revisión.`)
        .setTimestamp();

    const lista = verificaciones.slice(0, 10).map((v, index) => {
        return `${index + 1}. <@${v.user_id}> - Puntuación: ${v.puntuacion}/10 - ${new Date(v.created_at).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' })}`;
    }).join('\n');

    embed.addFields([
        { name: '👥 Lista de Usuarios', value: lista || 'Ninguna', inline: false }
    ]);

    if (verificaciones.length > 10) {
        embed.setFooter({ text: `Mostrando 10 de ${verificaciones.length} verificaciones` });
    }

    await interaction.reply({ embeds: [embed], ephemeral: true });
}

// Exportar también las preguntas para usar en el manejador de interacciones
module.exports.preguntasRol = preguntasRol;
module.exports.preguntasCompletas = preguntasCompletas;