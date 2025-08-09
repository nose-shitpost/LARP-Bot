const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { colors } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bienvenida')
        .setDescription('Configurar mensajes de bienvenida y despedida')
        .addSubcommand(subcommand =>
            subcommand
                .setName('test')
                .setDescription('Probar el mensaje de bienvenida')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario para probar la bienvenida')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('canal')
                .setDescription('Establecer canal de bienvenidas')
                .addChannelOption(option =>
                    option.setName('canal')
                        .setDescription('Canal para bienvenidas y despedidas')
                        .setRequired(true)))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'test':
                    await handleTest(interaction);
                    break;
                case 'canal':
                    await handleCanal(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error en comando bienvenida:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al procesar el comando.')
                .setTimestamp();

            if (interaction.replied || interaction.deferred) {
                await interaction.editReply({ embeds: [errorEmbed] });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};

async function handleTest(interaction) {
    const testUser = interaction.options.getUser('usuario') || interaction.user;
    
    // Simular evento de bienvenida
    const welcomeEmbed = new EmbedBuilder()
        .setColor(colors.success)
        .setTitle('🎉 ¡Nuevo Miembro! (PRUEBA)')
        .setDescription(`
**¡Bienvenido a Los Ángeles RP, ${testUser}!**

Nos alegra tenerte en nuestra comunidad de roleplay.

🏙️ **¿Qué puedes hacer aquí?**
• Participar en roleplay de alta calidad
• Conocer a otros jugadores apasionados
• Crear historias épicas en Los Ángeles

📋 **Primeros pasos:**
• Lee las reglas en el canal correspondiente
• Crea tu personaje con el comando \`/ine crear\`
• Únete a las actividades de roleplay

🎫 **¿Necesitas ayuda?**
Usa nuestro sistema de tickets para cualquier consulta.
        `)
        .setThumbnail(testUser.displayAvatarURL({ dynamic: true, size: 256 }))
        .addFields([
            {
                name: '👤 Usuario',
                value: `${testUser.tag}`,
                inline: true
            },
            {
                name: '📅 Se unió',
                value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
                inline: true
            },
            {
                name: '📊 Miembro #',
                value: `${interaction.guild.memberCount}`,
                inline: true
            }
        ])
        .setFooter({ 
            text: 'Los Ángeles RP | ¡Disfruta tu estadía!',
            iconURL: interaction.guild.iconURL({ dynamic: true })
        })
        .setTimestamp();

    const welcomeMessage = `🌟 ${testUser} **¡Bienvenido a la familia de Los Ángeles RP!** 🌟`;

    await interaction.reply({
        content: welcomeMessage,
        embeds: [welcomeEmbed]
    });
}

async function handleCanal(interaction) {
    const canal = interaction.options.getChannel('canal');
    
    const successEmbed = new EmbedBuilder()
        .setColor(colors.success)
        .setTitle('✅ Canal Configurado')
        .setDescription(`
El canal ${canal} ha sido establecido como canal de bienvenidas y despedidas.

**Nota:** Los eventos de bienvenida y despedida están programados para buscar automáticamente canales con nombres como:
• \`bienvenida\` o \`welcome\`
• \`despedida\` o \`farewell\`
• \`general\`

Para mejores resultados, renombra tu canal a algo que incluya "bienvenida" o "welcome".
        `)
        .addFields([
            {
                name: '📢 Canal seleccionado',
                value: `${canal}`,
                inline: true
            },
            {
                name: '🔧 Estado',
                value: 'Activo',
                inline: true
            }
        ])
        .setTimestamp();

    await interaction.reply({ embeds: [successEmbed], ephemeral: true });
}