/* pw-names.js — генератор логінів і ніків: власний словник-переклад (українська, англійська, французька, німецька, іспанська) з родом для узгодження прикметника й іменника, транслітерація за КМУ 2010, логіни з імені й прізвища, довжина, роздільник, цифри; залежить від pw-data.js (randInt) */
(() => {
  const root = typeof window !== "undefined" ? window : globalThis, P = root.Pw;
  const { randInt, pick } = P;
  const LANGS = ["uk", "en", "fr", "de", "es"];

  // ---------------------------------------------------------------- словник
  // прикметник: uk (чоловічий рід; жіночий і середній утворюються) | en | fr (ч/ж; ^ — стоїть перед іменником) | de (чоловічий рід без артикля на -er) | es (ч/ж; ^ — перед іменником)
  const ADJ_RAW = `Швидкий|Swift|Rapide|Schneller|Veloz
Тихий|Silent|Silencieux/Silencieuse|Stiller|Silencioso/Silenciosa
Сміливий|Bold|Audacieux/Audacieuse|Kühner|Audaz
Хитрий|Cunning|Rusé/Rusée|Listiger|Astuto/Astuta
Дикий|Wild|Sauvage|Wilder|Salvaje
Мудрий|Wise|Sage|Weiser|Sabio/Sabia
Яскравий|Bright|Éclatant/Éclatante|Heller|Vivo/Viva
Сонячний|Sunny|Ensoleillé/Ensoleillée|Sonniger|Soleado/Soleada
Морозний|Frosty|Givré/Givrée|Frostiger|Escarchado/Escarchada
Золотий|Golden|Doré/Dorée|Goldener|Dorado/Dorada
Срібний|Silver|Argenté/Argentée|Silberner|Plateado/Plateada
Грозовий|Stormy|Orageux/Orageuse|Gewittriger|Tormentoso/Tormentosa
Північний|Northern|Boréal/Boréale|Nördlicher|Boreal
Далекий|Distant|Lointain/Lointaine|Ferner|Lejano/Lejana
Вільний|Free|Libre|Freier|Libre
Веселий|Jolly|Joyeux/Joyeuse|Fröhlicher|Alegre
Сонний|Sleepy|Endormi/Endormie|Schläfriger|Dormilón/Dormilona
Нічний|Night|Nocturne|Nächtlicher|Nocturno/Nocturna
Місячний|Moonlit|Lunaire|Mondheller|Lunar
Зоряний|Starry|Étoilé/Étoilée|Sternklarer|Estrellado/Estrellada
Кришталевий|Crystal|Cristallin/Cristalline|Kristallener|Cristalino/Cristalina
Вогняний|Fiery|Ardent/Ardente|Feuriger|Ardiente
Крижаний|Icy|Glacial/Glaciale|Eisiger|Gélido/Gélida
Таємничий|Mysterious|Mystérieux/Mystérieuse|Geheimnisvoller|Misterioso/Misteriosa
Стрімкий|Rapid|Fulgurant/Fulgurante|Rasanter|Raudo/Rauda
Відважний|Valiant|Vaillant/Vaillante|Tapferer|Valiente
Спокійний|Calm|Calme|Ruhiger|Tranquilo/Tranquila
Гордий|Proud|Fier/Fière|Stolzer|Orgulloso/Orgullosa
Бистрий|Quick|Leste|Flinker|Presto/Presta
Чарівний|Enchanted|Enchanté/Enchantée|Verzauberter|Encantado/Encantada
Невидимий|Invisible|Invisible|Unsichtbarer|Invisible
Рудий|Russet|Roux/Rousse|Fuchsroter|Rojizo/Rojiza
Білий|White|Blanc/Blanche|Weißer|Blanco/Blanca
Чорний|Black|Noir/Noire|Schwarzer|Negro/Negra
Червоний|Red|Rouge|Roter|Rojo/Roja
Блакитний|Azure|Azuré/Azurée|Himmelblauer|Celeste
Грізний|Fearsome|Redoutable|Gefürchteter|Temible
Щасливий|Lucky|Chanceux/Chanceuse|Glücklicher|Afortunado/Afortunada
Гарячий|Hot|Brûlant/Brûlante|Heißer|Caliente
Космічний|Cosmic|Cosmique|Kosmischer|Cósmico/Cósmica
Електричний|Electric|Électrique|Elektrischer|Eléctrico/Eléctrica
Цифровий|Digital|Numérique|Digitaler|Digital
Пухнастий|Fluffy|Duveteux/Duveteuse|Flauschiger|Esponjoso/Esponjosa
Кумедний|Funny|Drôle|Lustiger|Gracioso/Graciosa
Допитливий|Curious|Curieux/Curieuse|Neugieriger|Curioso/Curiosa
Невтомний|Tireless|Infatigable|Unermüdlicher|Incansable
Сильний|Strong|Fort/Forte|Starker|Fuerte
Могутній|Mighty|Puissant/Puissante|Mächtiger|Poderoso/Poderosa
Хоробрий|Brave|Courageux/Courageuse|Mutiger|Valeroso/Valerosa
Спритний|Nimble|Agile|Gewandter|Ágil
Жвавий|Lively|Vif/Vive|Munterer|Vivaz
Гучний|Loud|Bruyant/Bruyante|Lauter|Ruidoso/Ruidosa
Лагідний|Gentle|Doux/Douce|Sanfter|Apacible
Дивний|Strange|Étrange|Seltsamer|Extraño/Extraña
Загадковий|Enigmatic|Énigmatique|Rätselhafter|Enigmático/Enigmática
Мрійливий|Dreamy|Rêveur/Rêveuse|Verträumter|Soñador/Soñadora
Задумливий|Pensive|Pensif/Pensive|Nachdenklicher|Pensativo/Pensativa
Кмітливий|Clever|Malin/Maligne|Kluger|Listo/Lista
Зухвалий|Daring|Insolent/Insolente|Frecher|Atrevido/Atrevida
Завзятий|Zealous|Zélé/Zélée|Eifriger|Tenaz
Безстрашний|Fearless|Intrépide|Furchtloser|Intrépido/Intrépida
Незламний|Unbreakable|Inébranlable|Unerschütterlicher|Inquebrantable
Вірний|Loyal|Fidèle|Treuer|Leal
Шляхетний|Noble|Noble|Edler|Noble
Древній|Ancient|Antique|Uralter|Antiguo/Antigua
Вічний|Eternal|Éternel/Éternelle|Ewiger|Eterno/Eterna
Безмежний|Boundless|Infini/Infinie|Grenzenloser|Infinito/Infinita
Туманний|Misty|Brumeux/Brumeuse|Nebliger|Brumoso/Brumosa
Дощовий|Rainy|Pluvieux/Pluvieuse|Regnerischer|Lluvioso/Lluviosa
Сніжний|Snowy|Neigeux/Neigeuse|Verschneiter|Nevado/Nevada
Вітряний|Windy|Venteux/Venteuse|Windiger|Ventoso/Ventosa
Осінній|Autumn|Automnal/Automnale|Herbstlicher|Otoñal
Весняний|Vernal|Printanier/Printanière|Frühlingshafter|Primaveral
Літній|Summer|Estival/Estivale|Sommerlicher|Veraniego/Veraniega
Зимовий|Winter|Hivernal/Hivernale|Winterlicher|Invernal
Ранковий|Morning|Matinal/Matinale|Morgendlicher|Matutino/Matutina
Вечірній|Evening|Vespéral/Vespérale|Abendlicher|Vespertino/Vespertina
Сутінковий|Twilight|Crépusculaire|Dämmriger|Crepuscular
Смарагдовий|Emerald|Émeraude|Smaragdgrüner|Esmeralda
Мідний|Copper|Cuivré/Cuivrée|Kupferner|Cobrizo/Cobriza
Мармуровий|Marble|Marbré/Marbrée|Marmorner|Marmóreo/Marmórea
Оксамитовий|Velvet|Velouté/Veloutée|Samtener|Aterciopelado/Aterciopelada
Шовковий|Silky|Soyeux/Soyeuse|Seidiger|Sedoso/Sedosa
Пурпуровий|Purple|Pourpre|Purpurner|Púrpura
Зелений|Green|Vert/Verte|Grüner|Verde
Синій|Blue|Bleu/Bleue|Blauer|Azul
Сірий|Grey|Gris/Grise|Grauer|Gris
Фіолетовий|Violet|Violet/Violette|Violetter|Violeta
Райдужний|Iridescent|Irisé/Irisée|Schillernder|Irisado/Irisada
Полум'яний|Blazing|Flamboyant/Flamboyante|Lodernder|Llameante
Блискучий|Shiny|Brillant/Brillante|Glänzender|Brillante
Променистий|Radiant|Radieux/Radieuse|Strahlender|Radiante
Іскристий|Sparkling|Pétillant/Pétillante|Funkelnder|Chispeante
Летючий|Flying|Volant/Volante|Fliegender|Volador/Voladora
Крилатий|Winged|Ailé/Ailée|Geflügelter|Alado/Alada
Бойовий|Fighting|Guerrier/Guerrière|Kämpferischer|Guerrero/Guerrera
Тіньовий|Shadow|Obscur/Obscure|Schattenhafter|Sombrío/Sombría
Примарний|Phantom|Fantomatique|Geisterhafter|Fantasmal
Магічний|Magic|Magique|Magischer|Mágico/Mágica
Містичний|Mystic|Mystique|Mystischer|Místico/Mística
Легендарний|Legendary|Légendaire|Legendärer|Legendario/Legendaria
Героїчний|Heroic|Héroïque|Heldenhafter|Heroico/Heroica
Атомний|Atomic|Atomique|Atomarer|Atómico/Atómica
Пустотливий|Mischievous|Espiègle|Verschmitzter|Travieso/Traviesa
Грайливий|Playful|Joueur/Joueuse|Verspielter|Juguetón/Juguetona
Добрий|Kind|^Bon/Bonne|Guter|Bondadoso/Bondadosa
Мирний|Peaceful|Paisible|Friedlicher|Pacífico/Pacífica
Затишний|Cozy|Douillet/Douillette|Gemütlicher|Acogedor/Acogedora
Дзвінкий|Resonant|Sonore|Klingender|Sonoro/Sonora
Щедрий|Generous|Généreux/Généreuse|Großzügiger|Generoso/Generosa
Славний|Glorious|Glorieux/Glorieuse|Ruhmreicher|Glorioso/Gloriosa
Морський|Sea|Marin/Marine|Maritimer|Marino/Marina
Гірський|Alpine|Alpin/Alpine|Alpiner|Alpino/Alpina
Небесний|Celestial|Céleste|Himmlischer|Celestial
Підземний|Underground|Souterrain/Souterraine|Unterirdischer|Subterráneo/Subterránea
Королівський|Royal|Royal/Royale|Königlicher|Regio/Regia
Шалений|Crazy|Fou/Folle|Verrückter|Loco/Loca
Відчайдушний|Reckless|Téméraire|Waghalsiger|Temerario/Temeraria
Великий|Great|^Grand/Grande|Großer|^Gran
Малий|Little|^Petit/Petite|Kleiner|Pequeño/Pequeña
Молодий|Young|^Jeune|Junger|Joven
Темний|Dark|Sombre|Dunkler|Oscuro/Oscura
Чесний|Honest|Honnête|Ehrlicher|Honesto/Honesta`;

  // іменник: uk:рід | en | fr:рід | de:рід | es:рід (m — чоловічий, f — жіночий, n — середній)
  const NOUN_RAW = {
    animals: `Лис:m|Fox|Renard:m|Fuchs:m|Zorro:m
Вовк:m|Wolf|Loup:m|Wolf:m|Lobo:m
Ведмідь:m|Bear|Ours:m|Bär:m|Oso:m
Сова:f|Owl|Chouette:f|Eule:f|Lechuza:f
Яструб:m|Hawk|Épervier:m|Habicht:m|Gavilán:m
Тигр:m|Tiger|Tigre:m|Tiger:m|Tigre:m
Видра:f|Otter|Loutre:f|Otter:m|Nutria:f
Ворон:m|Raven|Corbeau:m|Rabe:m|Cuervo:m
Рись:f|Lynx|Lynx:m|Luchs:m|Lince:m
Борсук:m|Badger|Blaireau:m|Dachs:m|Tejón:m
Дельфін:m|Dolphin|Dauphin:m|Delfin:m|Delfín:m
Орел:m|Eagle|Aigle:m|Adler:m|Águila:f
Лось:m|Moose|Élan:m|Elch:m|Alce:m
Бобер:m|Beaver|Castor:m|Biber:m|Castor:m
Зубр:m|Bison|Bison:m|Wisent:m|Bisonte:m
Журавель:m|Crane|Grue:f|Kranich:m|Grulla:f
Кіт:m|Cat|Chat:m|Kater:m|Gato:m
Лисиця:f|Vixen|Renarde:f|Füchsin:f|Raposa:f
Білка:f|Squirrel|Écureuil:m|Eichhörnchen:n|Ardilla:f
Лелека:f|Stork|Cigogne:f|Storch:m|Cigüeña:f
Лев:m|Lion|Lion:m|Löwe:m|León:m
Леопард:m|Leopard|Léopard:m|Leopard:m|Leopardo:m
Ягуар:m|Jaguar|Jaguar:m|Jaguar:m|Jaguar:m
Пантера:f|Panther|Panthère:f|Panther:m|Pantera:f
Гепард:m|Cheetah|Guépard:m|Gepard:m|Guepardo:m
Койот:m|Coyote|Coyote:m|Kojote:m|Coyote:m
Шакал:m|Jackal|Chacal:m|Schakal:m|Chacal:m
Зебра:f|Zebra|Zèbre:m|Zebra:n|Cebra:f
Жирафа:f|Giraffe|Girafe:f|Giraffe:f|Jirafa:f
Верблюд:m|Camel|Chameau:m|Kamel:n|Camello:m
Лама:f|Llama|Lama:m|Lama:n|Llama:f
Їжак:m|Hedgehog|Hérisson:m|Igel:m|Erizo:m
Заєць:m|Hare|Lièvre:m|Hase:m|Liebre:f
Кролик:m|Rabbit|Lapin:m|Kaninchen:n|Conejo:m
Тхір:m|Polecat|Putois:m|Iltis:m|Turón:m
Горностай:m|Ermine|Hermine:f|Hermelin:n|Armiño:m
Морж:m|Walrus|Morse:m|Walross:n|Morsa:f
Тюлень:m|Seal|Phoque:m|Robbe:f|Foca:f
Пінгвін:m|Penguin|Pingouin:m|Pinguin:m|Pingüino:m
Пелікан:m|Pelican|Pélican:m|Pelikan:m|Pelícano:m
Папуга:f|Parrot|Perroquet:m|Papagei:m|Loro:m
Лебідь:m|Swan|Cygne:m|Schwan:m|Cisne:m
Сокіл:m|Falcon|Faucon:m|Falke:m|Halcón:m
Горобець:m|Sparrow|Moineau:m|Spatz:m|Gorrión:m
Чапля:f|Heron|Héron:m|Reiher:m|Garza:f
Ластівка:f|Swallow|Hirondelle:f|Schwalbe:f|Golondrina:f
Акула:f|Shark|Requin:m|Hai:m|Tiburón:m
Кит:m|Whale|Baleine:f|Wal:m|Ballena:f
Черепаха:f|Turtle|Tortue:f|Schildkröte:f|Tortuga:f
Олень:m|Stag|Cerf:m|Hirsch:m|Ciervo:m`,
    nature: `Річка:f|River|Rivière:f|Fluss:m|Río:m
Гора:f|Mountain|Montagne:f|Berg:m|Montaña:f
Ліс:m|Forest|Forêt:f|Wald:m|Bosque:m
Океан:m|Ocean|Océan:m|Ozean:m|Océano:m
Каньйон:m|Canyon|Canyon:m|Canyon:m|Cañón:m
Луг:m|Meadow|Pré:m|Wiese:f|Prado:m
Грім:m|Thunder|Tonnerre:m|Donner:m|Trueno:m
Вітер:m|Wind|Vent:m|Wind:m|Viento:m
Льодовик:m|Glacier|Glacier:m|Gletscher:m|Glaciar:m
Верба:f|Willow|Saule:m|Weide:f|Sauce:m
Клен:m|Maple|Érable:m|Ahorn:m|Arce:m
Кедр:m|Cedar|Cèdre:m|Zeder:f|Cedro:m
Буря:f|Storm|Tempête:f|Sturm:m|Tormenta:f
Долина:f|Valley|Vallée:f|Tal:n|Valle:m
Острів:m|Island|Île:f|Insel:f|Isla:f
Пустеля:f|Desert|Désert:m|Wüste:f|Desierto:m
Хмара:f|Cloud|Nuage:m|Wolke:f|Nube:f
Зоря:f|Dawn|Aube:f|Morgenrot:n|Alba:f
Криниця:f|Well|Puits:m|Brunnen:m|Pozo:m
Степ:m|Steppe|Steppe:f|Steppe:f|Estepa:f
Озеро:n|Lake|Lac:m|See:m|Lago:m
Струмок:m|Brook|Ruisseau:m|Bach:m|Arroyo:m
Водоспад:m|Waterfall|Cascade:f|Wasserfall:m|Cascada:f
Лагуна:f|Lagoon|Lagune:f|Lagune:f|Laguna:f
Хвиля:f|Wave|Vague:f|Welle:f|Ola:f
Дюна:f|Dune|Dune:f|Düne:f|Duna:f
Скеля:f|Cliff|Falaise:f|Klippe:f|Peñasco:m
Вершина:f|Summit|Sommet:m|Gipfel:m|Cumbre:f
Вулкан:m|Volcano|Volcan:m|Vulkan:m|Volcán:m
Печера:f|Cave|Grotte:f|Höhle:f|Cueva:f
Гай:m|Grove|Bosquet:m|Hain:m|Arboleda:f
Діброва:f|Oakwood|Chênaie:f|Eichenhain:m|Robledal:m
Тундра:f|Tundra|Toundra:f|Tundra:f|Tundra:f
Фіорд:m|Fjord|Fjord:m|Fjord:m|Fiordo:m
Сяйво:n|Aurora|Aurore:f|Polarlicht:n|Aurora:f
Блискавка:f|Lightning|Éclair:m|Blitz:m|Rayo:m
Заметіль:f|Blizzard|Blizzard:m|Schneesturm:m|Ventisca:f
Злива:f|Downpour|Averse:f|Regenguss:m|Aguacero:m
Туман:m|Fog|Brouillard:m|Nebel:m|Niebla:f
Роса:f|Dew|Rosée:f|Tau:m|Rocío:m
Іній:m|Frost|Givre:m|Raureif:m|Escarcha:f
Камінь:m|Stone|Pierre:f|Stein:m|Piedra:f
Сосна:f|Pine|Pin:m|Kiefer:f|Pino:m
Дуб:m|Oak|Chêne:m|Eiche:f|Roble:m
Береза:f|Birch|Bouleau:m|Birke:f|Abedul:m
Ялина:f|Spruce|Épicéa:m|Fichte:f|Abeto:m
Папороть:f|Fern|Fougère:f|Farn:m|Helecho:m
Мак:m|Poppy|Coquelicot:m|Mohn:m|Amapola:f
Пагорб:m|Hill|Colline:f|Hügel:m|Colina:f
Лотос:m|Lotus|Lotus:m|Lotus:m|Loto:m`,
    space: `Комета:f|Comet|Comète:f|Komet:m|Cometa:m
Галактика:f|Galaxy|Galaxie:f|Galaxie:f|Galaxia:f
Туманність:f|Nebula|Nébuleuse:f|Sternnebel:m|Nebulosa:f
Орбіта:f|Orbit|Orbite:f|Orbit:m|Órbita:f
Метеор:m|Meteor|Météore:m|Meteor:m|Meteoro:m
Пульсар:m|Pulsar|Pulsar:m|Pulsar:m|Púlsar:m
Квазар:m|Quasar|Quasar:m|Quasar:m|Cuásar:m
Ракета:f|Rocket|Fusée:f|Rakete:f|Cohete:m
Затемнення:n|Eclipse|Éclipse:f|Finsternis:f|Eclipse:m
Космос:m|Cosmos|Cosmos:m|Kosmos:m|Cosmos:m
Фотон:m|Photon|Photon:m|Photon:n|Fotón:m
Зореліт:m|Starship|Vaisseau:m|Raumschiff:n|Nave:f
Супутник:m|Satellite|Satellite:m|Satellit:m|Satélite:m
Астероїд:m|Asteroid|Astéroïde:m|Asteroid:m|Asteroide:m
Зеніт:m|Zenith|Zénith:m|Zenit:m|Cénit:m
Горизонт:m|Horizon|Horizon:m|Horizont:m|Horizonte:m
Місяць:m|Moon|Lune:f|Mond:m|Luna:f
Сузір'я:n|Constellation|Constellation:f|Sternbild:n|Constelación:f
Зірка:f|Star|Étoile:f|Stern:m|Estrella:f
Сонце:n|Sun|Soleil:m|Sonne:f|Sol:m
Планета:f|Planet|Planète:f|Planet:m|Planeta:m
Марс:m|Mars|Mars:m|Mars:m|Marte:m
Юпітер:m|Jupiter|Jupiter:m|Jupiter:m|Júpiter:m
Сатурн:m|Saturn|Saturne:m|Saturn:m|Saturno:m
Нептун:m|Neptune|Neptune:m|Neptun:m|Neptuno:m
Венера:f|Venus|Vénus:f|Venus:f|Venus:f
Меркурій:m|Mercury|Mercure:m|Merkur:m|Mercurio:m
Плутон:m|Pluto|Pluton:m|Pluto:m|Plutón:m
Андромеда:f|Andromeda|Andromède:f|Andromeda:f|Andrómeda:f
Оріон:m|Orion|Orion:m|Orion:m|Orión:m
Сіріус:m|Sirius|Sirius:m|Sirius:m|Sirio:m
Вега:f|Vega|Véga:f|Wega:f|Vega:f
Марсохід:m|Rover|Astromobile:m|Rover:m|Rover:m
Капсула:f|Capsule|Capsule:f|Kapsel:f|Cápsula:f
Модуль:m|Module|Module:m|Modul:n|Módulo:m
Шатл:m|Shuttle|Navette:f|Raumfähre:f|Lanzadera:f
Зонд:m|Probe|Sonde:f|Sonde:f|Sonda:f
Телескоп:m|Telescope|Télescope:m|Teleskop:n|Telescopio:m
Астронавт:m|Astronaut|Astronaute:m|Astronaut:m|Astronauta:m
Космонавт:m|Cosmonaut|Cosmonaute:m|Kosmonaut:m|Cosmonauta:m
Космодром:m|Spaceport|Cosmodrome:m|Kosmodrom:n|Cosmódromo:m
Кварк:m|Quark|Quark:m|Quark:n|Quark:m
Нейтрон:m|Neutron|Neutron:m|Neutron:n|Neutrón:m
Протон:m|Proton|Proton:m|Proton:n|Protón:m
Вихор:m|Vortex|Vortex:m|Wirbel:m|Vórtice:m
Магнетар:m|Magnetar|Magnétar:m|Magnetar:m|Magnetar:m
Екзопланета:f|Exoplanet|Exoplanète:f|Exoplanet:m|Exoplaneta:m
Корона:f|Corona|Couronne:f|Korona:f|Corona:f
Метеорит:m|Meteorite|Météorite:f|Meteorit:m|Meteorito:m
Світило:n|Luminary|Astre:m|Gestirn:n|Astro:m`,
    fantasy: `Дракон:m|Dragon|Dragon:m|Drache:m|Dragón:m
Чарівник:m|Wizard|Magicien:m|Zauberer:m|Hechicero:m
Лицар:m|Knight|Chevalier:m|Ritter:m|Caballero:m
Фенікс:m|Phoenix|Phénix:m|Phönix:m|Fénix:m
Гоблін:m|Goblin|Gobelin:m|Kobold:m|Trasgo:m
Чаклун:m|Sorcerer|Sorcier:m|Hexer:m|Brujo:m
Грифон:m|Griffin|Griffon:m|Greif:m|Grifo:m
Мольфар:m|Molfar|Molfar:m|Molfar:m|Molfar:m
Паладин:m|Paladin|Paladin:m|Paladin:m|Paladín:m
Ельф:m|Elf|Elfe:m|Elf:m|Elfo:m
Титан:m|Titan|Titan:m|Titan:m|Titán:m
Привид:m|Ghost|Fantôme:m|Geist:m|Fantasma:m
Відьма:f|Witch|Sorcière:f|Hexe:f|Bruja:f
Єдиноріг:m|Unicorn|Licorne:f|Einhorn:n|Unicornio:m
Вартовий:m|Sentinel|Sentinelle:f|Wächter:m|Centinela:m
Оракул:m|Oracle|Oracle:m|Orakel:n|Oráculo:m
Вікінг:m|Viking|Viking:m|Wikinger:m|Vikingo:m
Козак:m|Cossack|Cosaque:m|Kosak:m|Cosaco:m
Характерник:m|Kharakternyk|Kharakternyk:m|Kharakternyk:m|Kharakternyk:m
Опришок:m|Rebel|Rebelle:m|Rebell:m|Rebelde:m
Маг:m|Mage|Mage:m|Magier:m|Mago:m
Друїд:m|Druid|Druide:m|Druide:m|Druida:m
Шаман:m|Shaman|Chaman:m|Schamane:m|Chamán:m
Некромант:m|Necromancer|Nécromancien:m|Nekromant:m|Nigromante:m
Алхімік:m|Alchemist|Alchimiste:m|Alchemist:m|Alquimista:m
Чародій:m|Enchanter|Enchanteur:m|Hexenmeister:m|Encantador:m
Чарівниця:f|Sorceress|Magicienne:f|Zauberin:f|Hechicera:f
Фея:f|Fairy|Fée:f|Fee:f|Hada:f
Русалка:f|Mermaid|Ondine:f|Nixe:f|Ondina:f
Мавка:f|Mavka|Mavka:f|Mavka:f|Mavka:f
Перелесник:m|Perelesnyk|Perelesnyk:m|Perelesnyk:m|Perelesnyk:m
Домовик:m|Brownie|Lutin:m|Heinzelmann:m|Duende:m
Лісовик:m|Lisovyk|Lisovyk:m|Lisovyk:m|Lisovyk:m
Гном:m|Gnome|Gnome:m|Gnom:m|Gnomo:m
Троль:m|Troll|Troll:m|Troll:m|Trol:m
Велетень:m|Giant|Géant:m|Riese:m|Gigante:m
Голем:m|Golem|Golem:m|Golem:m|Gólem:m
Гідра:f|Hydra|Hydre:f|Hydra:f|Hidra:f
Кракен:m|Kraken|Kraken:m|Krake:m|Kraken:m
Василіск:m|Basilisk|Basilic:m|Basilisk:m|Basilisco:m
Химера:f|Chimera|Chimère:f|Chimäre:f|Quimera:f
Мінотавр:m|Minotaur|Minotaure:m|Minotaurus:m|Minotauro:m
Кентавр:m|Centaur|Centaure:m|Zentaur:m|Centauro:m
Циклоп:m|Cyclops|Cyclope:m|Zyklop:m|Cíclope:m
Пегас:m|Pegasus|Pégase:m|Pegasus:m|Pegaso:m
Вампір:m|Vampire|Vampire:m|Vampir:m|Vampiro:m
Перевертень:m|Werewolf|Garou:m|Werwolf:m|Licántropo:m
Сфінкс:m|Sphinx|Sphinx:m|Sphinx:f|Esfinge:f
Чугайстер:m|Chuhaister|Chuhaister:m|Chuhaister:m|Chuhaister:m
Сирена:f|Siren|Sirène:f|Sirene:f|Sirena:f`,
    history: `Спартанець:m|Spartan|Spartiate:m|Spartaner:m|Espartano:m
Гладіатор:m|Gladiator|Gladiateur:m|Gladiator:m|Gladiador:m
Фараон:m|Pharaoh|Pharaon:m|Pharao:m|Faraón:m
Центуріон:m|Centurion|Centurion:m|Zenturio:m|Centurión:m
Імператор:m|Emperor|Empereur:m|Kaiser:m|Emperador:m
Пірат:m|Pirate|Pirate:m|Pirat:m|Pirata:m
Хрестоносець:m|Crusader|Croisé:m|Kreuzritter:m|Cruzado:m
Тамплієр:m|Templar|Templier:m|Templer:m|Templario:m
Гусар:m|Hussar|Hussard:m|Husar:m|Húsar:m
Легіонер:m|Legionary|Légionnaire:m|Legionär:m|Legionario:m
Цитадель:f|Citadel|Citadelle:f|Zitadelle:f|Ciudadela:f
Колісниця:f|Chariot|Char:m|Streitwagen:m|Cuadriga:f
Піраміда:f|Pyramid|Pyramide:f|Pyramide:f|Pirámide:f
Колос:m|Colossus|Colosse:m|Koloss:m|Coloso:m
Трирема:f|Trireme|Trière:f|Triere:f|Trirreme:m
Бастіон:m|Bastion|Bastion:m|Bastion:f|Bastión:m
Хроніка:f|Chronicle|Chronique:f|Chronik:f|Crónica:f
Династія:f|Dynasty|Dynastie:f|Dynastie:f|Dinastía:f
Монарх:m|Monarch|Monarque:m|Monarch:m|Monarca:m
Гетьман:m|Hetman|Hetman:m|Hetman:m|Hetman:m
Султан:m|Sultan|Sultan:m|Sultan:m|Sultán:m
Хан:m|Khan|Khan:m|Khan:m|Kan:m
Барон:m|Baron|Baron:m|Baron:m|Barón:m
Герцог:m|Duke|Duc:m|Herzog:m|Duque:m
Князь:m|Prince|Prince:m|Fürst:m|Príncipe:m
Княгиня:f|Princess|Princesse:f|Fürstin:f|Princesa:f
Зброєносець:m|Squire|Écuyer:m|Knappe:m|Escudero:m
Глашатай:m|Herald|Héraut:m|Herold:m|Heraldo:m
Писар:m|Scribe|Scribe:m|Schreiber:m|Escriba:m
Лучник:m|Archer|Archer:m|Bogenschütze:m|Arquero:m
Мушкетер:m|Musketeer|Mousquetaire:m|Musketier:m|Mosquetero:m
Корсар:m|Corsair|Corsaire:m|Korsar:m|Corsario:m
Флібустьєр:m|Buccaneer|Flibustier:m|Freibeuter:m|Filibustero:m
Гопліт:m|Hoplite|Hoplite:m|Hoplit:m|Hoplita:m
Сенатор:m|Senator|Sénateur:m|Senator:m|Senador:m
Консул:m|Consul|Consul:m|Konsul:m|Cónsul:m
Яничар:m|Janissary|Janissaire:m|Janitschar:m|Jenízaro:m
Посол:m|Envoy|Émissaire:m|Gesandter:m|Emisario:m
Сотник:m|Captain|Capitaine:m|Hauptmann:m|Capitán:m
Булава:f|Mace|Masse:f|Streitkolben:m|Maza:f
Катапульта:f|Catapult|Catapulte:f|Katapult:n|Catapulta:f
Фортеця:f|Fortress|Forteresse:f|Festung:f|Fortaleza:f
Амфора:f|Amphora|Amphore:f|Amphore:f|Ánfora:f
Папірус:m|Papyrus|Papyrus:m|Papyrus:m|Papiro:m
Сувій:m|Scroll|Parchemin:m|Schriftrolle:f|Pergamino:m
Обеліск:m|Obelisk|Obélisque:m|Obelisk:m|Obelisco:m
Галеон:m|Galleon|Galion:m|Galeone:f|Galeón:m
Каравела:f|Caravel|Caravelle:f|Karavelle:f|Carabela:f
Меч:m|Sword|Épée:f|Schwert:n|Espada:f
Шабля:f|Saber|Sabre:m|Säbel:m|Sable:m`,
    tech: `Піксель:m|Pixel|Pixel:m|Pixel:n|Píxel:m
Байт:m|Byte|Octet:m|Byte:n|Byte:m
Шифр:m|Cipher|Chiffre:m|Chiffre:f|Cifrado:m
Матриця:f|Matrix|Matrice:f|Matrix:f|Matriz:f
Схема:f|Circuit|Circuit:m|Schaltkreis:m|Circuito:m
Ядро:n|Kernel|Noyau:m|Kern:m|Núcleo:m
Вектор:m|Vector|Vecteur:m|Vektor:m|Vector:m
Курсор:m|Cursor|Curseur:m|Cursor:m|Cursor:m
Скрипт:m|Script|Script:m|Skript:n|Script:m
Пакет:m|Packet|Paquet:m|Paket:n|Paquete:m
Роутер:m|Router|Routeur:m|Router:m|Router:m
Сигнал:m|Signal|Signal:m|Signal:n|Señal:f
Маяк:m|Beacon|Phare:m|Leuchtturm:m|Faro:m
Дрон:m|Drone|Drone:m|Drohne:f|Dron:m
Кіборг:m|Cyborg|Cyborg:m|Cyborg:m|Cíborg:m
Робот:m|Robot|Robot:m|Roboter:m|Robot:m
Лазер:m|Laser|Laser:m|Laser:m|Láser:m
Процесор:m|Processor|Processeur:m|Prozessor:m|Procesador:m
Алгоритм:m|Algorithm|Algorithme:m|Algorithmus:m|Algoritmo:m
Код:m|Code|Code:m|Code:m|Código:m
Сервер:m|Server|Serveur:m|Server:m|Servidor:m
Токен:m|Token|Jeton:m|Token:n|Token:m
Хеш:m|Hash|Hash:m|Hash:m|Hash:m
Компілятор:m|Compiler|Compilateur:m|Compiler:m|Compilador:m
Термінал:m|Terminal|Terminal:m|Terminal:n|Terminal:m
Консоль:f|Console|Console:f|Konsole:f|Consola:f
Віджет:m|Widget|Widget:m|Widget:n|Widget:m
Гаджет:m|Gadget|Gadget:m|Gadget:n|Gadget:m
Сенсор:m|Sensor|Capteur:m|Sensor:m|Sensor:m
Чип:m|Chip|Puce:f|Chip:m|Chip:m
Діод:m|Diode|Diode:f|Diode:f|Diodo:m
Транзистор:m|Transistor|Transistor:m|Transistor:m|Transistor:m
Модем:m|Modem|Modem:m|Modem:n|Módem:m
Кодек:m|Codec|Codec:m|Codec:m|Códec:m
Квант:m|Quantum|Quantum:m|Quant:n|Cuanto:m
Нейрон:m|Neuron|Neurone:m|Neuron:n|Neurona:f
Андроїд:m|Android|Androïde:m|Androide:m|Androide:m
Хакер:m|Hacker|Hacker:m|Hacker:m|Hacker:m
Кодер:m|Coder|Codeur:m|Coder:m|Programador:m
Гігабайт:m|Gigabyte|Gigaoctet:m|Gigabyte:n|Gigabyte:m
Нанобот:m|Nanobot|Nanobot:m|Nanobot:m|Nanobot:m
Голограма:f|Hologram|Hologramme:m|Hologramm:n|Holograma:m
Джойстик:m|Joystick|Joystick:m|Joystick:m|Joystick:m
Клавіатура:f|Keyboard|Clavier:m|Tastatur:f|Teclado:m
Протокол:m|Protocol|Protocole:m|Protokoll:n|Protocolo:m
Інтерфейс:m|Interface|Interface:f|Schnittstelle:f|Interfaz:f
Мережа:f|Network|Réseau:m|Netzwerk:n|Red:f
Антена:f|Antenna|Antenne:f|Antenne:f|Antena:f
Біт:m|Bit|Bit:m|Bit:n|Bit:m
Прошивка:f|Firmware|Firmware:m|Firmware:f|Firmware:m`
  };

  const GI = { m: 0, f: 1, n: 2 };
  const ukForms = (m) => { const st = m.slice(0, -2); if (m.endsWith("ій")) return [m, st + "я", st + "є"]; if (m.endsWith("ий")) return [m, st + "а", st + "е"]; throw new Error("pw-names: прикметник " + m); };
  const deForms = (m) => { if (!m.endsWith("er")) throw new Error("pw-names: de " + m); const st = m.slice(0, -2); return [m, st + "e", st + "es"]; };
  const mf = (t) => { const pre = t.charAt(0) === "^", [m, f] = (pre ? t.slice(1) : t).split("/"); return { f: [m, f || m], pre }; };
  const ADJ = ADJ_RAW.split("\n").map((line) => { const [uk, en, fr, de, es] = line.split("|"); return { uk: ukForms(uk), en, fr: mf(fr), de: deForms(de), es: mf(es) }; });
  const noun = (t) => { const [w, g] = t.split(":"); if (GI[g] === undefined) throw new Error("pw-names: рід " + t); return { w, g: GI[g] }; };
  const THEMES = ["animals", "nature", "space", "fantasy", "history", "tech"];
  const NOUNS = {};
  THEMES.forEach((k) => { NOUNS[k] = NOUN_RAW[k].split("\n").map((line) => { const [uk, en, fr, de, es] = line.split("|"); return { uk: noun(uk), en: { w: en, g: 0 }, fr: noun(fr), de: noun(de), es: noun(es) }; }); });
  // сумісність: списки, якими користуються логіни й тексти
  const EN_ADJ = ADJ.map((a) => a.en), UA_ADJ = ADJ.map((a) => a.uk);
  const EN_NOUNS = {}, UA_NOUNS = {};
  THEMES.forEach((k) => { EN_NOUNS[k] = NOUNS[k].map((n) => n.en.w); UA_NOUNS[k] = NOUNS[k].map((n) => n.uk); });

  // транслітерація за КМУ №55 (2010); початкові форми є, я, ї, й, ю, я; «зг» → zgh
  const T1 = { а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", ж: "zh", з: "z", и: "y", і: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ъ: "", ы: "y", э: "e", ё: "e", "'": "", "’": "", "ʼ": "" };
  const T_MID = { є: "ie", ї: "i", й: "i", ю: "iu", я: "ia" }, T_INI = { є: "ye", ї: "yi", й: "y", ю: "yu", я: "ya" };
  const isLet = (ch) => !!ch && /[\p{L}'’ʼ]/u.test(ch);
  function translit(str) {
    const s = Array.from(String(str)); let out = "";
    for (let i = 0; i < s.length; i++) {
      const ch = s[i], lo = ch.toLowerCase(), up = ch !== lo; let m;
      if (lo === "г" && i > 0 && s[i - 1].toLowerCase() === "з") m = "gh";
      else if (T_MID[lo] !== undefined) m = isLet(s[i - 1]) ? T_MID[lo] : T_INI[lo];
      else if (T1[lo] !== undefined) m = T1[lo];
      else m = ch;
      out += up && m ? m.charAt(0).toUpperCase() + m.slice(1) : m;
    }
    return out;
  }
  // латиниця без діакритики: у німецькій (і в іменах для логіна) умлаути як ae/oe/ue, ß → ss; в інших мовах знаки просто без наголосів
  const plain = (t, lang) => (lang && lang !== "de" ? String(t) : String(t).replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss")).replace(/œ/g, "oe").replace(/Œ/g, "Oe").replace(/æ/g, "ae").normalize("NFD").replace(/[̀-ͯ]/g, "");
  // ім'я для логіна: латиниця без діакритики, малі літери й цифри
  const loginPart = (t) => plain(translit(t), "de").toLowerCase().replace(/[^a-z0-9]/g, "");

  const themeKeys = (theme) => (theme && theme !== "all" && NOUNS[theme] ? [theme] : THEMES);
  const conceptPool = (theme) => [].concat(...themeKeys(theme).map((k) => NOUNS[k]));
  const nounPool = (lang, theme) => conceptPool(theme).map((n) => (lang === "uk" ? n.uk : n.en.w));
  const digitsStr = (n) => { let s = ""; for (let i = 0; i < n; i++) s += String(randInt(10)); return s; };
  // випадковий набір понять за структурою: an — прикметник + іменник, n — іменник, nn — два іменники, aan — два прикметники + іменник
  function pickWords(theme, shape) {
    const pool = conceptPool(theme), n = pick(pool), adjs = [], nouns = [n];
    if (shape === "nn") { let n2; do { n2 = pick(pool); } while (n2 === n && pool.length > 1); nouns.push(n2); }
    if (shape === "an" || shape === "aan") adjs.push(pick(ADJ));
    if (shape === "aan") { let b; do { b = pick(ADJ); } while (b === adjs[0]); adjs.push(b); }
    return { adjs, nouns };
  }
  // ті самі поняття іншою мовою: рід бере головний іменник; у французькій та іспанській прикметник зазвичай після іменника
  function render(lang, w) {
    const head = w.nouns[0], ns = w.nouns.map((n) => n[lang].w);
    if (lang === "uk") return w.adjs.map((a) => a.uk[head.uk.g]).concat(ns);
    if (lang === "en") return w.adjs.map((a) => a.en).concat(ns);
    if (lang === "de") return w.adjs.map((a) => a.de[head.de.g]).concat(ns);
    const g = head[lang].g ? 1 : 0, form = (a) => a[lang].f[g];
    return w.adjs.filter((a) => a[lang].pre).map(form).concat(ns, w.adjs.filter((a) => !a[lang].pre).map(form));
  }
  function wordParts(lang, theme, shape) { return render(lang === "uk" ? "uk" : "en", pickWords(theme, shape)); }
  const spaceOf = (lang, theme, shape) => {
    const N = conceptPool(theme).length, A = ADJ.length;
    return shape === "nn" ? N * (N - 1) : shape === "aan" ? A * (A - 1) * N : shape === "an" ? A * N : N;
  };
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  // слова → нік у вибраному вигляді
  function styled(parts, style, d) {
    let s;
    if (style === "spaced") s = parts.join(" "); else if (style === "snake") s = parts.map((w) => w.toLowerCase()).join("_"); else if (style === "lower") s = parts.map((w) => w.toLowerCase()).join(""); else s = parts.map((w) => w.replace(/ /g, "")).join("");
    if (d) s += style === "snake" ? "_" + d : style === "spaced" ? " " + d : d;
    return s;
  }
  // слова мовою lang із урахуванням письма: українська латиницею (КМУ 2010), інші — з діакритикою чи без
  function partsIn(lang, w, o) {
    let parts = render(lang, w);
    if (lang === "uk" && o.lat) parts = parts.map((x) => cap(translit(x).replace(/[^A-Za-z]/g, "")));
    if (lang !== "uk" && o.plain) parts = parts.map((x) => plain(x, lang));
    return parts;
  }

  // ніки: o = {lang, script, plain, theme, struct, style, digits, max, count, tr}; tr — додати переклад іншими мовами
  function nicks(o) {
    const lang = LANGS.includes(o.lang) ? o.lang : "en", lat = lang === "uk" && o.script === "lat", shape = o.struct || "an", style = o.style || "camel", dg = o.digits || 0;
    const list = [], trs = [], seen = new Set();
    let tries = 0;
    while (list.length < o.count && tries++ < o.count * 80 + 300) {
      const w = pickWords(o.theme, shape), d = digitsStr(dg);
      const s = styled(partsIn(lang, w, { lat, plain: o.plain }), style, d);
      if (o.max && s.length > o.max) continue;
      if (seen.has(s)) continue;
      seen.add(s); list.push(s);
      if (o.tr) trs.push(LANGS.filter((l) => l !== lang).map((l) => [l, styled(partsIn(l, w, { lat: false, plain: o.plain }), style, d)]));
    }
    if (!list.length) return { err: "maxlen" };
    return { list, tr: o.tr ? trs : null, space: spaceOf(lang, o.theme, shape) * Math.pow(10, dg), short: list.length < o.count };
  }

  // логіни: o = {lang, theme, words (1–3), sep, digits, max, count, name}
  function logins(o) {
    const dg = o.digits || 0, list = [], seen = new Set(), sep = o.sep || "";
    let space, tries = 0;
    const name = String(o.name || "").trim();
    if (name) {
      const toks = name.split(/\s+/).map(loginPart).filter(Boolean);
      if (!toks.length) return { err: "name" };
      const f = toks[0], l = toks.length > 1 ? toks[toks.length - 1] : "";
      let pats;
      if (l) pats = [...new Set([f + sep + l, l + sep + f, f[0] + sep + l, f + sep + l[0], f[0] + l])];
      else pats = null;
      const lg = o.lang === "uk" ? "uk" : "en"; space = (l ? pats.length : nounPool(lg, o.theme).length * 2) * Math.pow(10, dg);
      while (list.length < o.count && tries++ < o.count * 80 + 300) {
        let s;
        if (l) s = pats[randInt(pats.length)];
        else { const nn = pick(nounPool(lg, o.theme)), word = loginPart(lg === "uk" ? nn.w : nn); s = randInt(2) ? f + sep + word : word + sep + f; }
        s += digitsStr(dg);
        if (o.max && s.length > o.max) continue;
        if (seen.has(s)) continue;
        seen.add(s); list.push(s);
      }
    } else {
      const shape = o.words === 3 ? "aan" : o.words === 2 ? "an" : "n";
      space = spaceOf(o.lang, o.theme, shape) * Math.pow(10, dg);
      while (list.length < o.count && tries++ < o.count * 80 + 300) {
        const parts = wordParts(o.lang, o.theme, shape).map(loginPart);
        let s = parts.join(sep) + digitsStr(dg);
        if (o.max && s.length > o.max) continue;
        if (seen.has(s)) continue;
        seen.add(s); list.push(s);
      }
    }
    if (!list.length) return { err: "maxlen" };
    return { list, space, short: list.length < o.count };
  }

  root.PwNames = { LANGS, ADJ, NOUNS, EN_ADJ, EN_NOUNS, UA_ADJ, UA_NOUNS, THEMES, translit, plain, loginPart, nicks, logins, spaceOf, nounPool, render, pickWords };
})();
