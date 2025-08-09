const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { colors } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('reglas')
        .setDescription('Mostrar las reglas del servidor')
        .addChannelOption(option =>
            option.setName('canal')
                .setDescription('Canal donde enviar las reglas (opcional)')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    async execute(interaction) {
        try {
            const targetChannel = interaction.options.getChannel('canal') || interaction.channel;

            // Embed principal de reglas
            const reglasEmbed = new EmbedBuilder()
                .setColor(colors.primary)
                .setTitle('📜 Reglas del Servidor - Los Ángeles RP')
                .setDescription(`
**¡Bienvenido a Los Ángeles RP!**
Para mantener un ambiente agradable y organizado, te pedimos que respetes las siguientes reglas:
                `)
                .addFields([
                    {
                        name: '1️⃣ Respeto Mutuo',
                        value: 'Trata a todos los miembros con respeto. No se toleran insultos, discriminación o acoso.',
                        inline: false
                    },
                    {
                        name: '2️⃣ No Spam',
                        value: 'Evita enviar mensajes repetitivos, exceso de mayúsculas o contenido innecesario.',
                        inline: false
                    },
                    {
                        name: '3️⃣ Canales Correctos',
                        value: 'Usa cada canal para su propósito específico. Lee las descripciones de los canales.',
                        inline: false
                    },
                    {
                        name: '4️⃣ No Contenido NSFW',
                        value: 'Prohibido compartir contenido sexual, violento o inapropiado.',
                        inline: false
                    },
                    {
                        name: '5️⃣ Nombres Apropiados',
                        value: 'Mantén un nombre de usuario y avatar apropiados. Los nombres ofensivos serán cambiados.',
                        inline: false
                    },
                    {
                        name: '6️⃣ No Publicidad',
                        value: 'No promociones otros servidores o productos sin autorización del staff.',
                        inline: false
                    }
                ])
                .setThumbnail('https://cdn.discordapp.com/icons/123456789012345678/abcdef1234567890abcdef1234567890.png')
                .setFooter({ text: 'Los Ángeles RP | Cumple las reglas para disfrutar' })
                .setTimestamp();

            // Embed de reglas RP
            const rpEmbed = new EmbedBuilder()
                .setColor(colors.warning)
                .setTitle('🎭 Reglas de Roleplay')
                .addFields([
                    {
                        name: '7️⃣ IC vs OOC',
                        value: 'Mantén separado el roleplay (IC) de la vida real (OOC). No mezcles información.',
                        inline: false
                    },
                    {
                        name: '8️⃣ No Metagaming',
                        value: 'No uses información obtenida fuera del roleplay dentro del juego.',
                        inline: false
                    },
                    {
                        name: '9️⃣ Roleplay de Calidad',
                        value: 'Esfuérzate por crear historias interesantes y realistas.',
                        inline: false
                    },
                    {
                        name: '🔟 Respeta la Muerte RP',
                        value: 'Si tu personaje muere en RP, respeta las consecuencias.',
                        inline: false
                    }
                ])
                .setFooter({ text: 'Los Ángeles RP | Roleplay de Calidad' })
                .setTimestamp();

            // Embed de sanciones
            const sancionesEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('⚠️ Sistema de Sanciones')
                .setDescription(`
**El incumplimiento de las reglas resultará en:**

🟡 **Primera vez:** Advertencia verbal
🟠 **Segunda vez:** Advertencia oficial + timeout
🔴 **Tercera vez:** Kick temporal
⚫ **Reincidencia:** Ban permanente

**Infracciones graves** (como spam masivo, raid, etc.) pueden resultar en ban inmediato.
                `)
                .addFields([
                    {
                        name: '📞 ¿Necesitas ayuda?',
                        value: 'Si tienes dudas sobre las reglas o necesitas reportar algo, usa el sistema de tickets.',
                        inline: false
                    }
                ])
                .setFooter({ text: 'Los Ángeles RP | Staff Team' })
                .setTimestamp();

            // Enviar reglas al canal especificado
            await targetChannel.send({
                embeds: [reglasEmbed, rpEmbed, sancionesEmbed]
            });

            // Respuesta de confirmación
            const confirmEmbed = new EmbedBuilder()
                .setColor(colors.success)
                .setTitle('✅ Reglas Enviadas')
                .setDescription(`Las reglas han sido enviadas a ${targetChannel}.`)
                .setTimestamp();

            await interaction.reply({ embeds: [confirmEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error al enviar reglas:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al enviar las reglas.')
                .setTimestamp();

            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};