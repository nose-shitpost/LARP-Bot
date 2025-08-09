const { Events, REST, Routes } = require('discord.js');

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`✅ Bot conectado como ${client.user.tag}`);
        
        // Registrar comandos slash
        try {
            const commands = [];
            
            console.log(`📝 Comandos cargados: ${client.commands.size}`);
            client.commands.forEach(command => {
                console.log(`  • ${command.data.name}`);
                commands.push(command.data.toJSON());
            });

            const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN || 'YOUR_DISCORD_TOKEN');
            
            const clientId = client.user.id;
            const guildId = process.env.GUILD_ID;

            if (guildId) {
                // Registrar comandos para un servidor específico (más rápido para desarrollo)
                await rest.put(
                    Routes.applicationGuildCommands(clientId, guildId),
                    { body: commands }
                );
                console.log(`✅ ${commands.length} comandos registrados para el servidor ${guildId}`);
            } else {
                // Registrar comandos globalmente (puede tardar hasta 1 hora)
                await rest.put(
                    Routes.applicationCommands(clientId),
                    { body: commands }
                );
                console.log(`✅ ${commands.length} comandos registrados globalmente (puede tardar hasta 1 hora)`);
            }
        } catch (error) {
            console.error('Error al registrar comandos:', error);
        }

        // Establecer estado del bot
        client.user.setActivity('🎫 Sistema de Tickets | CDMX-EDOMEX', { type: 'WATCHING' });
    }
};
