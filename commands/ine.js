const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { createINE, getINEByUserId, deleteINE } = require('../database');
const { colors } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ine')
        .setDescription('Gestión de documentos de identidad')
        .addSubcommand(subcommand =>
            subcommand
                .setName('crear')
                .setDescription('Crear un nuevo registro de identidad')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario para el que crear el documento')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('nombre')
                        .setDescription('Nombre de la persona')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('apellido')
                        .setDescription('Apellido de la persona')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('ciudad')
                        .setDescription('Distrito de Los Angeles')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('edad')
                        .setDescription('Edad de la persona')
                        .setRequired(true)
                        .setMinValue(18)
                        .setMaxValue(100))
                .addStringOption(option =>
                    option.setName('foto_roblox')
                        .setDescription('URL de la foto de Roblox')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('ver')
                .setDescription('Ver información de identidad de un usuario')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario del que ver la información')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('borrar')
                .setDescription('Borrar registro de identidad de un usuario')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario del que borrar el registro')
                        .setRequired(true)))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'crear':
                    await handleCrear(interaction);
                    break;
                case 'ver':
                    await handleVer(interaction);
                    break;
                case 'borrar':
                    await handleBorrar(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error en comando INE:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setColor(colors.error)
                .setTitle('❌ Error')
                .setDescription('Ocurrió un error al procesar el comando. Por favor, inténtalo de nuevo.')
                .setTimestamp();

            if (interaction.replied || interaction.deferred) {
                await interaction.editReply({ embeds: [errorEmbed] });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};

async function handleCrear(interaction) {
    const usuario = interaction.options.getUser('usuario');
    const nombre = interaction.options.getString('nombre');
    const apellido = interaction.options.getString('apellido');
    const ciudad = interaction.options.getString('ciudad');
    const edad = interaction.options.getInteger('edad');
    const fotoRoblox = interaction.options.getString('foto_roblox');

    // Verificar si ya existe un registro
    const existingINE = await getINEByUserId(usuario.id);
    if (existingINE) {
        const errorEmbed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('⚠️ Registro Existente')
            .setDescription(`El usuario ${usuario} ya tiene un registro. Usa el comando \`/ine borrar\` primero si deseas crear uno nuevo.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const ineData = {
        user_id: usuario.id,
        nombre: nombre,
        apellido: apellido,
        ciudad: ciudad,
        edad: edad,
        foto_roblox: fotoRoblox || null,
        created_by: interaction.user.id
    };

    await createINE(ineData);

    const successEmbed = new EmbedBuilder()
        .setColor(colors.success)
        .setTitle('✅ Documento de Identidad Creado')
        .setDescription(`Se ha creado el registro para ${usuario}`)
        .addFields([
            { name: '👤 Nombre', value: nombre, inline: true },
            { name: '👤 Apellido', value: apellido, inline: true },
            { name: '🏙️ Distrito', value: ciudad, inline: true },
            { name: '🎂 Edad', value: edad.toString(), inline: true },
            { name: '🎮 Foto Roblox', value: fotoRoblox || 'No especificado', inline: true },
            { name: '👮 Creado por', value: `<@${interaction.user.id}>`, inline: true }
        ])
        .setTimestamp();

    if (fotoRoblox) {
        successEmbed.setThumbnail(fotoRoblox);
    }

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleVer(interaction) {
    const usuario = interaction.options.getUser('usuario');
    
    const ineData = await getINEByUserId(usuario.id);
    
    if (!ineData) {
        const notFoundEmbed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('❌ No Encontrado')
            .setDescription(`No se encontró ningún registro para ${usuario}.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [notFoundEmbed], ephemeral: true });
    }

    const infoEmbed = new EmbedBuilder()
        .setColor(colors.info)
        .setTitle('📄 Información de Identidad')
        .setDescription(`Registro de identidad de ${usuario}`)
        .addFields([
            { name: '👤 Nombre', value: ineData.nombre, inline: true },
            { name: '👤 Apellido', value: ineData.apellido, inline: true },
            { name: '🏙️ Distrito', value: ineData.ciudad, inline: true },
            { name: '🎂 Edad', value: ineData.edad ? ineData.edad.toString() : 'No especificado', inline: true },
            { name: '🎮 Foto Roblox', value: ineData.foto_roblox || 'No especificado', inline: true },
            { name: '👮 Creado por', value: `<@${ineData.created_by}>`, inline: true },
            { name: '📅 Fecha de creación', value: new Date(ineData.created_at).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' }), inline: true }
        ])
        .setTimestamp();

    if (ineData.foto_roblox) {
        infoEmbed.setThumbnail(ineData.foto_roblox);
    }

    await interaction.reply({ embeds: [infoEmbed] });
}

async function handleBorrar(interaction) {
    const usuario = interaction.options.getUser('usuario');
    
    const ineData = await getINEByUserId(usuario.id);
    
    if (!ineData) {
        const notFoundEmbed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('❌ No Encontrado')
            .setDescription(`No se encontró ningún registro para ${usuario}.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [notFoundEmbed], ephemeral: true });
    }

    const deletedRows = await deleteINE(usuario.id);
    
    if (deletedRows > 0) {
        const successEmbed = new EmbedBuilder()
            .setColor(colors.success)
            .setTitle('✅ Registro Eliminado')
            .setDescription(`Se ha eliminado exitosamente el registro de ${usuario}.`)
            .addFields([
                { name: '👮 Eliminado por', value: `<@${interaction.user.id}>`, inline: true },
                { name: '📅 Fecha de eliminación', value: new Date().toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles' }), inline: true }
            ])
            .setTimestamp();

        await interaction.reply({ embeds: [successEmbed] });
    } else {
        const errorEmbed = new EmbedBuilder()
            .setColor(colors.error)
            .setTitle('❌ Error')
            .setDescription('No se pudo eliminar el registro. Por favor, inténtalo de nuevo.')
            .setTimestamp();

        await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }
}
