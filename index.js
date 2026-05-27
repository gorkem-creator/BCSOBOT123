require('dotenv').config();
const { 
    Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, 
    ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, InteractionType 
} = require('discord.js');
const { QuickDB } = require('quick.db');
const db = new QuickDB();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds, 
        GatewayIntentBits.GuildMembers, 
        GatewayIntentBits.GuildMessages, 
        GatewayIntentBits.MessageContent
    ]
});

// AYARLAR
const CADET_ROLE_ID = "1438149589579599958";
const KANALLAR = {
    MESAI_LOG: "⏰・ᴍᴇꜱᴀɪ-ʟᴏɢ",
    BASVURU_DURUM: "📚・ʙᴀşᴠᴜʀᴜ-ᴅᴜʀᴜᴍ",
    PANEL_FOTO: "https://media.discordapp.net/attachments/1498313566015717446/1498797722365460683/image.png?ex=6a1415e7&is=6a12c467&hm=b44f1946156353002d8bc2560f0d33a82802c86bf01830f07cf18011f417af2c"
};

client.once('ready', () => {
    console.log(`🟢 BCSO Profesyonel Denetim Sistemi Aktif: ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
    
    // --- 1. MODAL (FORM) GÖNDERİMİ ---
    if (interaction.type === InteractionType.ModalSubmit) {
        if (interaction.customId === 'basvuru_modal') {
            const ooc = interaction.fields.getTextInputValue('ooc_bilgi');
            const ic = interaction.fields.getTextInputValue('ic_bilgi');
            const aktiflik = interaction.fields.getTextInputValue('aktiflik');
            const neden = interaction.fields.getTextInputValue('neden_bcso');
            const bilgi = interaction.fields.getTextInputValue('polislik_bilgi');

            const durumKanali = interaction.guild.channels.cache.find(c => c.name === KANALLAR.BASVURU_TAKIP || c.name === KANALLAR.BASVURU_DURUM);
            
            const embed = new EmbedBuilder()
                .setTitle("📝 YENİ PERSONEL BAŞVURUSU")
                .setColor("Blue")
                .setThumbnail(interaction.user.displayAvatarURL())
                .addFields(
                    { name: "👤 Başvuran", value: `${interaction.user} (${interaction.user.id})` },
                    { name: "🌐 OOC İsim/Yaş", value: ooc },
                    { name: "🛡️ İC İsim/Yaş", value: ic },
                    { name: "⏳ Aktiflik Süresi", value: aktiflik },
                    { name: "❓ Neden BCSO?", value: neden },
                    { name: "📚 Polislik Bilgisi", value: `${bilgi}/10` }
                )
                .setFooter({ text: "Onaylamak veya reddetmek için aşağıdaki butonları kullanın." });

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`onayla_${interaction.user.id}`).setLabel("ONAYLA").setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId(`reddet_${interaction.user.id}`).setLabel("REDDET").setStyle(ButtonStyle.Danger)
            );

            if (durumKanali) await durumKanali.send({ embeds: [embed], components: [row] });
            return interaction.reply({ content: "✅ Başvuru formunuz başarıyla iletildi. Lütfen beklemede kalın.", ephemeral: true });
        }
    }

    // --- 2. BUTON ETKİLEŞİMLERİ ---
    if (interaction.isButton()) {
        
        // Başvuru Yap Butonu (Modal Açma)
        if (interaction.customId === "basvuru_yap") {
            const modal = new ModalBuilder().setCustomId('basvuru_modal').setTitle('BCSO Başvuru Formu');
            
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('ooc_bilgi').setLabel("OOC İsim Soyisim / Yaş").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('ic_bilgi').setLabel("İC İsim Soyisim / Yaş").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('aktiflik').setLabel("Aktiflik Süreniz").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('neden_bcso').setLabel("Neden Biz ve Neden BCSO").setStyle(TextInputStyle.Paragraph).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('polislik_bilgi').setLabel("Polislik Bilginiz (0-10)").setStyle(TextInputStyle.Short).setRequired(true))
            );
            return interaction.showModal(modal);
        }

        // Onaylama Butonu
        if (interaction.customId.startsWith("onayla_")) {
            const userId = interaction.customId.split("_")[1];
            const member = await interaction.guild.members.fetch(userId).catch(() => null);
            if (member) await member.roles.add(CADET_ROLE_ID);
            
            const editedEmbed = EmbedBuilder.from(interaction.message.embeds[0]).setColor("Green").setTitle("✅ BAŞVURU ONAYLANDI");
            await interaction.message.edit({ embeds: [editedEmbed], components: [] });
            return interaction.reply({ content: "Kullanıcı onaylandı ve Cadet rolü verildi.", ephemeral: true });
        }

        // Reddetme Butonu
        if (interaction.customId.startsWith("reddet_")) {
            const editedEmbed = EmbedBuilder.from(interaction.message.embeds[0]).setColor("Red").setTitle("❌ BAŞVURU REDDEDİLDİ");
            await interaction.message.edit({ embeds: [editedEmbed], components: [] });
            return interaction.reply({ content: "Başvuru reddedildi.", ephemeral: true });
        }

        // Mesai Giriş/Çıkış
        if (interaction.customId === "mesai_gir") {
            await db.set(`mesai_${interaction.user.id}`, Date.now());
            const logKanal = interaction.guild.channels.cache.find(c => c.name === KANALLAR.MESAI_LOG);
            if (logKanal) {
                const embed = new EmbedBuilder()
                    .setAuthor({ name: "BİLDİRİM !", iconURL: interaction.user.displayAvatarURL() })
                    .setColor("#3ba55c")
                    .addFields(
                        { name: "Personel:", value: `${interaction.user}`, inline: false },
                        { name: "Durum:", value: "MESAİYE BAŞLADI (10-41)", inline: false },
                        { name: "Saat:", value: `\`${new Date().toLocaleString("tr-TR")}\``, inline: false }
                    );
                await logKanal.send({ embeds: [embed] });
            }
            return interaction.reply({ content: "✅ Mesaiye giriş yapıldı. İyi çalışmalar.", ephemeral: true });
        }

        if (interaction.customId === "mesai_cik") {
            const start = await db.get(`mesai_${interaction.user.id}`);
            if (!start) return interaction.reply({ content: "❌ Aktif mesainiz bulunamadı.", ephemeral: true });
            
            const ms = Date.now() - start;
            const dakika = Math.floor(ms / 60000);
            await db.add(`toplam_${interaction.user.id}`, dakika);
            await db.delete(`mesai_${interaction.user.id}`);

            const logKanal = interaction.guild.channels.cache.find(c => c.name === KANALLAR.MESAI_LOG);
            if (logKanal) {
                const embed = new EmbedBuilder()
                    .setAuthor({ name: "BİLDİRİM !", iconURL: interaction.user.displayAvatarURL() })
                    .setColor("#ed4245")
                    .addFields(
                        { name: "Personel:", value: `${interaction.user}`, inline: false },
                        { name: "Durum:", value: "MESAİDEN AYRILDI (10-42)", inline: false },
                        { name: "Mesai Süresi:", value: `\`${dakika} Dakika\``, inline: false },
                        { name: "Saat:", value: `\`${new Date().toLocaleString("tr-TR")}\``, inline: false }
                    );
                await logKanal.send({ embeds: [embed] });
            }
            return interaction.reply({ content: `✅ Mesaiden çıkıldı. Süre: ${dakika} dakika.`, ephemeral: true });
        }
    }

    // --- 3. SLASH KOMUTLAR ---
    if (interaction.isChatInputCommand()) {
        const { commandName, options } = interaction;

        if (commandName === 'mesai-panel') {
            const embed = new EmbedBuilder()
                .setTitle("🚓 BCSO MESAİ GİRİŞ/ÇIKIŞ")
                .setDescription("Mesaide değilken botu açık bırakmanız mesainizin sıfırlanması ve strike 1 yemenizle sonuçlanır.")
                .setImage(KANALLAR.PANEL_FOTO)
                .setColor("#2b2d31");
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("mesai_gir").setLabel("GİRİŞ (10-41)").setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId("mesai_cik").setLabel("ÇIKIŞ (10-42)").setStyle(ButtonStyle.Danger)
            );
            return interaction.reply({ embeds: [embed], components: [row] });
        }

        if (commandName === 'basvuru-panel') {
            const embed = new EmbedBuilder()
                .setTitle("👮 BCSO PERSONEL ALIM")
                .setDescription(
                    "**Blaine County Sheriff Office Bünyesinde Görev Yapabilmek için Formu Eksiksiz ve Düzgün Şekilde Doldurmanız Gerekir.**\n\n" +
                    "⚠️ **NOT:** 5X Strike yemeniz durumunda ihraç edilirsiniz.\n\n" +
                    "ℹ️ **BİLGİ:** Bilgi fark etmeksizin istasyon hiyerarşisi sebepli herkes Deputy Cadet rütbesinden başlayacaktır."
                )
                .setImage(KANALLAR.PANEL_FOTO)
                .setColor("#2b2d31");
            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId("basvuru_yap").setLabel("BAŞVURU YAP").setStyle(ButtonStyle.Primary)
            );
            return interaction.reply({ embeds: [embed], components: [row] });
        }

        if (commandName === 'mesai-kontrol') {
            const user = options.getUser('uye');
            const total = await db.get(`toplam_${user.id}`) || 0;
            return interaction.reply({ content: `👤 ${user} toplam mesai süresi: **${total} dakika**.` });
        }

        if (commandName === 'mesai-ekle') {
            const user = options.getUser('uye');
            const dk = options.getInteger('dakika');
            await db.add(`toplam_${user.id}`, dk);
            return interaction.reply({ content: `✅ ${user} kullanıcısına **${dk}** dakika mesai eklendi.` });
        }

        if (commandName === 'mesai-sifirla') {
            const user = options.getUser('uye');
            await db.delete(`toplam_${user.id}`);
            return interaction.reply({ content: `✅ ${user} kullanıcısının tüm mesai verileri sıfırlandı.` });
        }
    }
});

client.login(process.env.TOKEN);