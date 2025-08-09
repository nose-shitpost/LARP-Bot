const { Events, EmbedBuilder } = require('discord.js');
const { colors } = require('../config');

module.exports = {
    name: Events.GuildMemberRemove,
    async execute(member) {
        try {
            // Buscar canal de despedidas (puede ser el mismo de bienvenidas)
            const farewellChannel = member.guild.channels.cache.find(
                channel => channel.name.includes('despedida') || 
                          channel.name.includes('farewell') ||
                          channel.name.includes('bienvenida') ||
                          channel.name.includes('welcome') ||
                          channel.name.includes('general')
            );

            if (!farewellChannel) {
                console.log('No se encontró canal de despedidas');
                return;
            }

            // Calcular tiempo en el servidor
            const joinedDate = member.joinedAt;
            const timeInServer = joinedDate ? Math.floor((Date.now() - joinedDate.getTime()) / (1000 * 60 * 60 * 24)) : 0;

            // Embed de despedida
            const farewellEmbed = new EmbedBuilder()
                .setColor(colors.warning)
                .setTitle('👋 Miembro se fue')
                .setDescription(`
**${member.user.tag}** ha dejado Los Ángeles RP.

Esperamos que haya disfrutado su tiempo en nuestra comunidad de roleplay.

¡Las puertas siempre estarán abiertas para su regreso! 🚪
                `)
                .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
                .addFields([
                    {
                        name: '👤 Usuario',
                        value: `${member.user.tag}`,
                        inline: true
                    },
                    {
                        name: '⏰ Tiempo en el servidor',
                        value: timeInServer > 0 ? `${timeInServer} días` : 'Menos de 1 día',
                        inline: true
                    },
                    {
                        name: '📊 Miembros restantes',
                        value: `${member.guild.memberCount}`,
                        inline: true
                    }
                ])
                .setFooter({ 
                    text: 'Los Ángeles RP | ¡Gracias por formar parte de nosotros!',
                    iconURL: member.guild.iconURL({ dynamic: true })
                })
                .setTimestamp();

            await farewellChannel.send({ embeds: [farewellEmbed] });

            console.log(`${member.user.tag} dejó el servidor`);

        } catch (error) {
            console.error('Error en evento de despedida:', error);
        }
    }
};