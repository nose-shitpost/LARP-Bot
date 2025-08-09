const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');
const { colors } = require('../config');

// Map para almacenar votaciones activas
const votacionesActivas = new Map();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('votacion')
        .setDescription('Crear una votación para la comunidad (Solo LARP|STAFF)')
        .addStringOption(option =>
            option.setName('pregunta')
                .setDescription('Pregunta o tema de la votación')
                .setRequired(true)
                .setMaxLength(200))
        .addStringOption(option =>
            option.setName('opcion1')
                .setDescription('Primera opción')
                .setRequired(true)
                .setMaxLength(80))
        .addStringOption(option =>
            option.setName('opcion2')
                .setDescription('Segunda opción')
                .setRequired(true)
                .setMaxLength(80))
        .addStringOption(option =>
            option.setName('opcion3')
                .setDescription('Tercera opción (opcional)')
                .setRequired(false)
                .setMaxLength(80))
        .addStringOption(option =>
            option.setName('opcion4')
                .setDescription('Cuarta opción (opcional)')
                .setRequired(false)
                .setMaxLength(80))
        .addIntegerOption(option =>
            option.setName('duracion')
                .setDescription('Duración de la votación en minutos (por defecto: 60)')
                .setRequired(false)
                .setMinValue(5)
                .setMaxValue(1440))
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

            const pregunta = interaction.options.getString('pregunta');
            const opcion1 = interaction.options.getString('opcion1');
            const opcion2 = interaction.options.getString('opcion2');
            const opcion3 = interaction.options.getString('opcion3');
            const opcion4 = interaction.options.getString('opcion4');
            const duracion = interaction.options.getInteger('duracion') || 60;

            // Crear array de opciones
            const opciones = [opcion1, opcion2];
            if (opcion3) opciones.push(opcion3);
            if (opcion4) opciones.push(opcion4);

            // Crear ID único para la votación
            const votacionId = `votacion_${Date.now()}`;

            // Inicializar votación
            votacionesActivas.set(votacionId, {
                pregunta,
                opciones,
                votos: {},
                creador: interaction.user.id,
                creadaEn: Date.now(),
                duracion: duracion * 60 * 1000,
                activa: true
            });

            // Crear embed de votación
            const embed = new EmbedBuilder()
                .setColor(colors.primary)
                .setTitle('🗳️ VOTACIÓN COMUNITARIA')
                .setDescription(`
**📋 Pregunta:**
${pregunta}

**📊 Opciones disponibles:**
${opciones.map((opcion, index) => `${['🅰️', '🅱️', '🅲️', '🅳️'][index]} ${opcion}`).join('\n')}

**👥 Votos actuales:** 0
**⏰ Duración:** ${duracion} minutos
**👮 Creado por:** <@${interaction.user.id}>

**¡Haz clic en los botones para votar!**
                `)
                .setFooter({ text: 'Los Ángeles RP | Votación Comunitaria' })
                .setTimestamp();

            // Crear botones
            const botones = opciones.map((opcion, index) => 
                new ButtonBuilder()
                    .setCustomId(`${votacionId}_${index}`)
                    .setLabel(opcion)
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji(['🅰️', '🅱️', '🅲️', '🅳️'][index])
            );

            const actionRow = new ActionRowBuilder().addComponents(botones);

            // Buscar canal de votaciones o general
            const votingChannel = interaction.guild.channels.cache.find(
                channel => 
                    channel.name.includes('votaciones') || 
                    channel.name.includes('voting') ||
                    channel.name.includes('anuncios') ||
                    channel.name.includes('general')
            );

            // Enviar votación pública
            if (votingChannel) {
                const mensaje = await votingChannel.send({ 
                    embeds: [embed], 
                    components: [actionRow],
                    content: '@everyone'
                });

                // Guardar ID del mensaje para actualizaciones
                votacionesActivas.get(votacionId).mensajeId = mensaje.id;
                votacionesActivas.get(votacionId).canalId = votingChannel.id;
            }

            // Configurar timer para cerrar votación
            setTimeout(async () => {
                await cerrarVotacion(votacionId, interaction.guild);
            }, duracion * 60 * 1000);

            // Responder al staff
            const staffEmbed = new EmbedBuilder()
                .setColor(colors.success)
                .setTitle('✅ Votación Creada Exitosamente')
                .setDescription(`La votación ha sido creada y publicada${votingChannel ? ` en ${votingChannel}` : ''}.`)
                .addFields([
                    { name: '📋 Pregunta', value: pregunta, inline: false },
                    { name: '📊 Opciones', value: opciones.join(', '), inline: false },
                    { name: '⏰ Duración', value: `${duracion} minutos`, inline: true },
                    { name: '👮 Creador', value: `<@${interaction.user.id}>`, inline: true }
                ])
                .setTimestamp();

            await interaction.reply({ embeds: [staffEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error en comando votación:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al crear la votación.')
                .setTimestamp();

            if (interaction.replied) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};

async function cerrarVotacion(votacionId, guild) {
    try {
        const votacion = votacionesActivas.get(votacionId);
        
        if (!votacion || !votacion.activa) return;

        votacion.activa = false;

        // Calcular resultados
        const resultados = votacion.opciones.map((opcion, index) => ({
            opcion,
            votos: Object.values(votacion.votos).filter(voto => voto === index).length
        }));

        const totalVotos = Object.keys(votacion.votos).length;
        const ganador = resultados.reduce((max, actual) => actual.votos > max.votos ? actual : max);

        // Crear embed de resultados
        const embed = new EmbedBuilder()
            .setColor(colors.info)
            .setTitle('📊 RESULTADOS DE VOTACIÓN')
            .setDescription(`
**📋 Pregunta:**
${votacion.pregunta}

**🏆 Ganador:** ${ganador.opcion} (${ganador.votos} votos)

**📊 Resultados detallados:**
${resultados.map((resultado, index) => {
                const porcentaje = totalVotos > 0 ? Math.round((resultado.votos / totalVotos) * 100) : 0;
                const barras = '█'.repeat(Math.floor(porcentaje / 5));
                return `${['🅰️', '🅱️', '🅲️', '🅳️'][index]} ${resultado.opcion}: ${resultado.votos} votos (${porcentaje}%)\n${barras}`;
            }).join('\n\n')}

**👥 Total de votos:** ${totalVotos}
**⏰ Votación cerrada automáticamente**
            `)
            .setFooter({ text: 'Los Ángeles RP | Votación Finalizada' })
            .setTimestamp();

        // Actualizar mensaje original
        if (votacion.canalId && votacion.mensajeId) {
            const canal = guild.channels.cache.get(votacion.canalId);
            if (canal) {
                try {
                    const mensaje = await canal.messages.fetch(votacion.mensajeId);
                    await mensaje.edit({ embeds: [embed], components: [] });
                } catch (error) {
                    console.error('Error actualizando mensaje de votación:', error);
                }
            }
        }

        // Limpiar votación de memoria
        setTimeout(() => {
            votacionesActivas.delete(votacionId);
        }, 24 * 60 * 60 * 1000); // Mantener 24 horas para referencia

    } catch (error) {
        console.error('Error cerrando votación:', error);
    }
}

// Exportar funciones para manejo de botones
module.exports.manejarVoto = async function(interaction) {
    try {
        const [votacionId, opcionIndex] = interaction.customId.split('_');
        const fullVotacionId = `${votacionId}_${opcionIndex.split('_')[0]}`;
        const opcionSeleccionada = parseInt(opcionIndex.split('_')[1]);
        
        const votacion = votacionesActivas.get(fullVotacionId);
        
        if (!votacion || !votacion.activa) {
            return await interaction.reply({ 
                content: '❌ Esta votación ya no está activa.', 
                ephemeral: true 
            });
        }

        // Verificar si ya votó
        if (votacion.votos[interaction.user.id] !== undefined) {
            return await interaction.reply({ 
                content: '⚠️ Ya has votado en esta votación. Solo puedes votar una vez.', 
                ephemeral: true 
            });
        }

        // Registrar voto
        votacion.votos[interaction.user.id] = opcionSeleccionada;

        await interaction.reply({ 
            content: `✅ Tu voto por "${votacion.opciones[opcionSeleccionada]}" ha sido registrado.`, 
            ephemeral: true 
        });

        // Actualizar embed con conteo actual
        const totalVotos = Object.keys(votacion.votos).length;
        const resultados = votacion.opciones.map((opcion, index) => ({
            opcion,
            votos: Object.values(votacion.votos).filter(voto => voto === index).length
        }));

        const embed = new EmbedBuilder()
            .setColor(colors.primary)
            .setTitle('🗳️ VOTACIÓN COMUNITARIA')
            .setDescription(`
**📋 Pregunta:**
${votacion.pregunta}

**📊 Opciones disponibles:**
${votacion.opciones.map((opcion, index) => `${['🅰️', '🅱️', '🅲️', '🅳️'][index]} ${opcion}`).join('\n')}

**👥 Votos actuales:** ${totalVotos}
**⏰ Tiempo restante:** ${Math.ceil((votacion.creadaEn + votacion.duracion - Date.now()) / (60 * 1000))} minutos
**👮 Creado por:** <@${votacion.creador}>

**¡Haz clic en los botones para votar!**
            `)
            .setFooter({ text: 'Los Ángeles RP | Votación Comunitaria' })
            .setTimestamp();

        // Actualizar mensaje si es posible
        if (votacion.canalId && votacion.mensajeId) {
            try {
                const canal = interaction.guild.channels.cache.get(votacion.canalId);
                const mensaje = await canal.messages.fetch(votacion.mensajeId);
                await mensaje.edit({ embeds: [embed] });
            } catch (error) {
                console.error('Error actualizando conteo de votación:', error);
            }
        }

    } catch (error) {
        console.error('Error manejando voto:', error);
        await interaction.reply({ 
            content: '❌ Error al procesar tu voto.', 
            ephemeral: true 
        });
    }
};

module.exports.votacionesActivas = votacionesActivas;