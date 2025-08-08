const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { createINE, getINEByUserId, deleteINE } = require('../database');
const { colors } = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ine')
        .setDescription('Gestión de datos INE')
        .addSubcommand(subcommand =>
            subcommand
                .setName('crear')
                .setDescription('Crear un nuevo registro INE')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario para el que crear el INE')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('nombre')
                        .setDescription('Nombre completo')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('curp')
                        .setDescription('CURP (Clave Única de Registro de Población)')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('clave_elector')
                        .setDescription('Clave de elector')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('vigencia')
                        .setDescription('Fecha de vigencia (DD/MM/YYYY)')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('estado')
                        .setDescription('Estado de residencia')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Ciudad de México', value: 'CDMX' },
                            { name: 'Estado de México', value: 'EDOMEX' }
                        ))
                .addStringOption(option =>
                    option.setName('municipio')
                        .setDescription('Municipio o alcaldía')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('ver')
                .setDescription('Ver información INE de un usuario')
                .addUserOption(option =>
                    option.setName('usuario')
                        .setDescription('Usuario del que ver la información')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('borrar')
                .setDescription('Borrar registro INE de un usuario')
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
    const curp = interaction.options.getString('curp');
    const claveElector = interaction.options.getString('clave_elector');
    const vigencia = interaction.options.getString('vigencia');
    const estado = interaction.options.getString('estado');
    const municipio = interaction.options.getString('municipio');

    // Verificar si ya existe un registro
    const existingINE = await getINEByUserId(usuario.id);
    if (existingINE) {
        const errorEmbed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('⚠️ Registro Existente')
            .setDescription(`El usuario ${usuario} ya tiene un registro INE. Usa el comando \`/ine borrar\` primero si deseas crear uno nuevo.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const ineData = {
        user_id: usuario.id,
        name: nombre,
        curp: curp || null,
        clave_elector: claveElector || null,
        vigencia: vigencia || null,
        estado: estado || null,
        municipio: municipio || null,
        created_by: interaction.user.id
    };

    await createINE(ineData);

    const successEmbed = new EmbedBuilder()
        .setColor(colors.success)
        .setTitle('✅ INE Creado Exitosamente')
        .setDescription(`Se ha creado el registro INE para ${usuario}`)
        .addFields([
            { name: '👤 Nombre', value: nombre, inline: true },
            { name: '📄 CURP', value: curp || 'No especificado', inline: true },
            { name: '🗳️ Clave Elector', value: claveElector || 'No especificado', inline: true },
            { name: '📅 Vigencia', value: vigencia || 'No especificado', inline: true },
            { name: '🏛️ Estado', value: estado || 'No especificado', inline: true },
            { name: '🏘️ Municipio', value: municipio || 'No especificado', inline: true },
            { name: '👮 Creado por', value: `<@${interaction.user.id}>`, inline: true }
        ])
        .setTimestamp();

    await interaction.reply({ embeds: [successEmbed] });
}

async function handleVer(interaction) {
    const usuario = interaction.options.getUser('usuario');
    
    const ineData = await getINEByUserId(usuario.id);
    
    if (!ineData) {
        const notFoundEmbed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('❌ No Encontrado')
            .setDescription(`No se encontró ningún registro INE para ${usuario}.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [notFoundEmbed], ephemeral: true });
    }

    const infoEmbed = new EmbedBuilder()
        .setColor(colors.info)
        .setTitle('📄 Información INE')
        .setDescription(`Registro INE de ${usuario}`)
        .addFields([
            { name: '👤 Nombre', value: ineData.name, inline: true },
            { name: '📄 CURP', value: ineData.curp || 'No especificado', inline: true },
            { name: '🗳️ Clave Elector', value: ineData.clave_elector || 'No especificado', inline: true },
            { name: '📅 Vigencia', value: ineData.vigencia || 'No especificado', inline: true },
            { name: '🏛️ Estado', value: ineData.estado || 'No especificado', inline: true },
            { name: '🏘️ Municipio', value: ineData.municipio || 'No especificado', inline: true },
            { name: '👮 Creado por', value: `<@${ineData.created_by}>`, inline: true },
            { name: '📅 Fecha de creación', value: new Date(ineData.created_at).toLocaleDateString('es-MX'), inline: true }
        ])
        .setTimestamp();

    await interaction.reply({ embeds: [infoEmbed] });
}

async function handleBorrar(interaction) {
    const usuario = interaction.options.getUser('usuario');
    
    const ineData = await getINEByUserId(usuario.id);
    
    if (!ineData) {
        const notFoundEmbed = new EmbedBuilder()
            .setColor(colors.warning)
            .setTitle('❌ No Encontrado')
            .setDescription(`No se encontró ningún registro INE para ${usuario}.`)
            .setTimestamp();

        return await interaction.reply({ embeds: [notFoundEmbed], ephemeral: true });
    }

    const deletedRows = await deleteINE(usuario.id);
    
    if (deletedRows > 0) {
        const successEmbed = new EmbedBuilder()
            .setColor(colors.success)
            .setTitle('✅ Registro Eliminado')
            .setDescription(`Se ha eliminado exitosamente el registro INE de ${usuario}.`)
            .addFields([
                { name: '👮 Eliminado por', value: `<@${interaction.user.id}>`, inline: true },
                { name: '📅 Fecha de eliminación', value: new Date().toLocaleDateString('es-MX'), inline: true }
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
