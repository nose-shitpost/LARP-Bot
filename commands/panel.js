const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');
const { colors, ticketCategories } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('panel')
        .setDescription('Crear panel de tickets con botones interactivos')
        .addChannelOption(option =>
            option.setName('canal')
                .setDescription('Canal donde enviar el panel (opcional)')
                .setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

    async execute(interaction) {
        try {
            const targetChannel = interaction.options.getChannel('canal') || interaction.channel;

            // Crear embed del panel
            const panelEmbed = new EmbedBuilder()
                .setColor(colors.primary)
                .setTitle('🎫 Panel de Tickets - Los Ángeles RP')
                .setDescription(`
**¡Bienvenido al sistema de tickets!**

Selecciona el tipo de ticket que necesitas crear haciendo clic en uno de los botones de abajo.

📋 **Categorías disponibles:**
${Object.values(ticketCategories).map(cat => `${cat.emoji} **${cat.name}** - ${cat.description}`).join('\n')}

⚠️ **Importante:**
• Solo puedes tener un ticket abierto a la vez
• Los tickets inactivos se cerrarán automáticamente después de 24 horas
• Usa los tickets responsablemente
                `)
                .setThumbnail('https://cdn.discordapp.com/emojis/123456789012345678.png?v=1') // Placeholder
                .setFooter({ text: 'Sistema de Tickets | Los Ángeles RP' })
                .setTimestamp();

            // Crear botones
            const buttons = [];
            const categoriesArray = Object.entries(ticketCategories);
            
            // Crear filas de botones (máximo 5 botones por fila)
            for (let i = 0; i < categoriesArray.length; i += 5) {
                const row = new ActionRowBuilder();
                const rowCategories = categoriesArray.slice(i, i + 5);
                
                for (const [key, category] of rowCategories) {
                    const button = new ButtonBuilder()
                        .setCustomId(`ticket_${key}`)
                        .setLabel(category.name)
                        .setEmoji(category.emoji)
                        .setStyle(ButtonStyle.Primary);
                    
                    row.addComponents(button);
                }
                
                buttons.push(row);
            }

            // Enviar panel al canal especificado
            await targetChannel.send({
                embeds: [panelEmbed],
                components: buttons
            });

            // Respuesta de confirmación
            const confirmEmbed = new EmbedBuilder()
                .setColor(colors.success)
                .setTitle('✅ Panel Creado')
                .setDescription(`El panel de tickets ha sido enviado a ${targetChannel}.`)
                .setTimestamp();

            await interaction.reply({ embeds: [confirmEmbed], ephemeral: true });

        } catch (error) {
            console.error('Error al crear panel:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al crear el panel de tickets.')
                .setTimestamp();

            await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
        }
    }
};
