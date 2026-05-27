const { REST, Routes, SlashCommandBuilder } = require('discord.js');
require('dotenv').config();

const commands = [
    new SlashCommandBuilder().setName('mesai-panel').setDescription('Mesai giriş panelini gönderir.'),
    new SlashCommandBuilder().setName('basvuru-panel').setDescription('Başvuru panelini gönderir.'),
    new SlashCommandBuilder().setName('mesai-kontrol').setDescription('Kullanıcı mesaisini gösterir.')
        .addUserOption(o => o.setName('uye').setDescription('Üye seçin').setRequired(true)),
    new SlashCommandBuilder().setName('mesai-ekle').setDescription('Mesai süresi ekler.')
        .addUserOption(o => o.setName('uye').setDescription('Üye seçin').setRequired(true))
        .addIntegerOption(o => o.setName('dakika').setDescription('Dakika girin').setRequired(true)),
    new SlashCommandBuilder().setName('mesai-sifirla').setDescription('Kullanıcının mesaisini sıfırlar.')
        .addUserOption(o => o.setName('uye').setDescription('Üye seçin').setRequired(true))
];

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log('🔄 Slash komutları yükleniyor...');
        await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
        console.log('✅ Komutlar başarıyla kaydedildi!');
    } catch (error) {
        console.error(error);
    }
})();