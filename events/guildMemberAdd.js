const { Events, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { colors } = require('../config');

module.exports = {
    name: Events.GuildMemberAdd,
    async execute(member) {
        try {
            // Buscar canal de bienvenidas
            const welcomeChannel = member.guild.channels.cache.find(
                channel => channel.name.includes('bienvenida') || 
                          channel.name.includes('welcome') ||
                          channel.name.includes('general')
            );

            if (!welcomeChannel) {
                console.log('No se encontró canal de bienvenidas');
                return;
            }

            // Embed de bienvenida
            const welcomeEmbed = new EmbedBuilder()
                .setColor(colors.success)
                .setTitle('🎉 ¡Nuevo Miembro!')
                .setDescription(`
**¡Bienvenido a Los Ángeles RP, ${member}!**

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
                .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
                .addFields([
                    {
                        name: '👤 Usuario',
                        value: `${member.user.tag}`,
                        inline: true
                    },
                    {
                        name: '📅 Se unió',
                        value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>`,
                        inline: true
                    },
                    {
                        name: '📊 Miembro #',
                        value: `${member.guild.memberCount}`,
                        inline: true
                    }
                ])
                .setFooter({ 
                    text: 'Los Ángeles RP | ¡Disfruta tu estadía!',
                    iconURL: member.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            // Mensaje de bienvenida
            const welcomeMessage = `🌟 ${member} **¡Bienvenido a la familia de Los Ángeles RP!** 🌟`;

            await welcomeChannel.send({
                content: welcomeMessage,
                embeds: [welcomeEmbed]
            });

            // Intentar enviar mensaje privado de bienvenida
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor(colors.primary)
                    .setTitle('¡Bienvenido a Los Ángeles RP!')
                    .setDescription(`
Hola ${member.user.username}, ¡gracias por unirte a nuestro servidor!

🎭 **Los Ángeles RP** es una comunidad dedicada al roleplay de calidad donde puedes:
• Crear personajes únicos e interesantes
• Participar en historias épicas
• Conocer a jugadores apasionados por el RP

📚 **Para empezar:**
1. Lee nuestras reglas
2. Crea tu personaje con \`/ine crear\`
3. ¡Únete al roleplay!

Si tienes alguna pregunta, no dudes en usar nuestro sistema de tickets.

¡Esperamos verte pronto en el roleplay! 🎬
                    `)
                    .setThumbnail(member.guild.iconURL({ dynamic: true }))
                    .setFooter({ text: 'Los Ángeles RP | Staff Team' })
                    .setTimestamp();

                await member.send({ embeds: [dmEmbed] });
                console.log(`Mensaje de bienvenida privado enviado a ${member.user.tag}`);
            } catch (dmError) {
                console.log(`No se pudo enviar DM a ${member.user.tag}: ${dmError.message}`);
            }

            console.log(`${member.user.tag} se unió al servidor`);

        } catch (error) {
            console.error('Error en evento de bienvenida:', error);
        }
    }
};