// Time's Up deck. Each card: [answer, [other accepted answers], sentence clue (round 1),
// one-word clue (round 2), emoji "mime" clue (round 3)].
const RAW = [
  ["Tour Eiffel", ["la tour eiffel"], "Dame de fer de 330 mètres qui scintille la nuit à Paris.", "Paris", "🗼🇫🇷"],
  ["Mona Lisa", ["la joconde", "joconde"], "Portrait d'une dame au sourire mystérieux, exposé au Louvre.", "Sourire", "🖼️😏"],
  ["Napoléon", ["napoleon bonaparte", "bonaparte"], "Petit empereur corse qui a perdu à Waterloo.", "Empereur", "👑🏝️⚔️"],
  ["Père Noël", ["pere noel", "santa claus"], "Barbu en rouge qui livre des cadeaux en traîneau.", "Cadeaux", "🎅🎁🦌"],
  ["Pizza", [], "Galette garnie de tomate et de fromage, née à Naples.", "Italie", "🍕🇮🇹"],
  ["Football", ["foot"], "Sport où vingt-deux joueurs courent après un ballon rond.", "Ballon", "⚽🥅"],
  ["Titanic", ["le titanic"], "Paquebot réputé insubmersible qui a rencontré un iceberg.", "Naufrage", "🚢🧊💔"],
  ["Harry Potter", [], "Jeune sorcier à lunettes avec une cicatrice en forme d'éclair.", "Sorcier", "⚡👓🧙"],
  ["Spiderman", ["spider-man", "spider man", "l'homme araignée"], "Super-héros qui lance des toiles entre les immeubles.", "Araignée", "🕷️🕸️🦸"],
  ["Batman", [], "Justicier de Gotham qui se cache sous une cape et un masque.", "Chauve-souris", "🦇🌃"],
  ["Astérix", ["asterix"], "Petit Gaulois à moustaches qui résiste aux Romains avec une potion.", "Gaulois", "🛡️🥖🇫🇷"],
  ["Cendrillon", [], "Jeune fille qui perd sa pantoufle de verre au bal.", "Pantoufle", "👠🎃🕛"],
  ["Pinocchio", [], "Pantin de bois dont le nez s'allonge quand il ment.", "Nez", "🤥🪵"],
  ["Shrek", [], "Ogre vert vivant dans un marais avec un âne bavard.", "Ogre", "👹🟢🫏"],
  ["Mickey", ["mickey mouse"], "Souris à grandes oreilles rondes, mascotte d'un grand studio.", "Disney", "🐭🏰"],
  ["Pikachu", [], "Créature jaune électrique qui crie son propre nom.", "Pokémon", "⚡🟡🐭"],
  ["Mario", ["super mario"], "Plombier à moustache et casquette rouge qui saute sur des tortues.", "Nintendo", "🍄👨‍🔧"],
  ["Dracula", [], "Comte des Carpates qui boit du sang et craint l'ail.", "Vampire", "🧛🦇🩸"],
  ["Cléopâtre", ["cleopatre"], "Reine d'Égypte qui aurait séduit César puis Marc Antoine.", "Reine", "👸🐍🏺"],
  ["Pyramide", ["les pyramides"], "Tombeau triangulaire de pharaon dans le désert.", "Égypte", "🔺🐪🏜️"],
  ["Léonard de Vinci", ["leonard de vinci", "de vinci", "vinci"], "Génie italien, peintre et inventeur de machines volantes.", "Renaissance", "🎨🛩️🇮🇹"],
  ["Mozart", [], "Compositeur autrichien prodige, enfant déjà virtuose du clavecin.", "Musique", "🎹👦🎼"],
  ["Einstein", ["albert einstein"], "Physicien à la crinière blanche et à la théorie de la relativité.", "Relativité", "🧠⚛️👴"],
  ["Zidane", ["zinedine zidane"], "Footballeur français célèbre pour son coup de tête en finale de 2006.", "Coup de boule", "⚽🇫🇷🤕"],
  ["Mbappé", ["mbappe", "kylian mbappe"], "Attaquant français ultra rapide, champion du monde à 19 ans.", "Vitesse", "⚽💨🇫🇷"],
  ["Beyoncé", ["beyonce"], "Chanteuse américaine, ex-membre des Destiny's Child, mariée à Jay-Z.", "Queen B", "🎤👑🐝"],
  ["Michael Jackson", ["jackson"], "Roi de la pop au gant brillant et au moonwalk.", "Moonwalk", "🧤🕺🌙"],
  ["Johnny Hallyday", ["johnny"], "Idole du rock français, « Allumer le feu ».", "Rocker", "🎸🔥🇫🇷"],
  ["Édith Piaf", ["edith piaf", "piaf"], "Petite chanteuse qui ne regrette rien, surnommée la Môme.", "Môme", "🎤🕊️🇫🇷"],
  ["Louis XIV", ["le roi soleil", "louis 14"], "Roi qui a fait construire Versailles et se faisait appeler le Soleil.", "Versailles", "☀️👑🏰"],
  ["Jeanne d'Arc", ["jeanne darc"], "Jeune bergère qui entendait des voix et a fini sur un bûcher à Rouen.", "Orléans", "⚔️🔥👧"],
  ["Charlie Chaplin", ["chaplin", "charlot"], "Vagabond moustachu en chapeau melon du cinéma muet.", "Charlot", "🎩🦯🎬"],
  ["Tintin", [], "Reporter à houppe blonde accompagné d'un fox-terrier blanc.", "Milou", "🐶📰🇧🇪"],
  ["Le Petit Prince", ["petit prince"], "Garçon blond venu d'une petite planète, ami d'un renard.", "Renard", "🌹🦊⭐"],
  ["Les Misérables", ["les miserables", "misérables"], "Roman de Victor Hugo avec Jean Valjean et Cosette.", "Valjean", "📖🍞🕯️"],
  ["Game of Thrones", ["got"], "Série où l'on se bat pour un trône de fer, « l'hiver vient ».", "Dragons", "🐉⚔️🪑"],
  ["Star Wars", [], "Saga spatiale avec des sabres laser et « Je suis ton père ».", "Jedi", "🌌⚔️🤖"],
  ["Le Roi Lion", ["roi lion"], "Dessin animé où un lionceau devient roi après la mort de Mufasa.", "Simba", "🦁👑🌅"],
  ["La Reine des Neiges", ["reine des neiges", "frozen"], "Princesse aux pouvoirs de glace qui chante « Libérée, délivrée ».", "Elsa", "❄️👸⛄"],
  ["Toy Story", [], "Film où des jouets prennent vie quand l'enfant n'est pas là.", "Jouets", "🤠🚀🧸"],
  ["Cowboy", [], "Éleveur de bétail de l'Ouest américain avec chapeau et bottes.", "Far West", "🤠🐎"],
  ["Pirate", [], "Écumeur des mers avec un perroquet et un crochet.", "Trésor", "🏴‍☠️🦜💰"],
  ["Fantôme", ["fantome"], "Esprit qui hante les maisons et se cache sous un drap.", "Hanter", "👻🏚️"],
  ["Sirène", ["sirene"], "Créature mi-femme mi-poisson qui chante dans la mer.", "Queue", "🧜‍♀️🌊"],
  ["Licorne", [], "Cheval blanc fabuleux avec une corne sur le front.", "Arc-en-ciel", "🦄🌈"],
  ["Dragon", [], "Bête ailée qui crache du feu et garde des trésors.", "Feu", "🐉🔥"],
  ["Camembert", [], "Fromage normand à pâte molle vendu en boîte ronde en bois.", "Normandie", "🧀🐄🇫🇷"],
  ["Baguette", ["la baguette"], "Pain long croustillant que l'on trouve sous le bras d'un Français.", "Boulangerie", "🥖🇫🇷"],
  ["Croissant", [], "Viennoiserie en forme de lune qu'on trempe dans le café.", "Viennoiserie", "🥐☕"],
  ["Hamburger", ["burger"], "Sandwich rond avec un steak haché, du fromage et des cornichons.", "Steak", "🍔🍟"],
  ["Sushi", ["sushis"], "Boulette de riz vinaigré surmontée de poisson cru.", "Japon", "🍣🥢🇯🇵"],
  ["Fondue", ["fondue savoyarde"], "Plat où l'on trempe du pain dans du fromage fondu.", "Savoie", "🧀🍞🫕"],
  ["Crêpe", ["crepe", "crêpes", "crepes"], "Fine galette qu'on fait sauter à la Chandeleur.", "Chandeleur", "🥞🍳"],
  ["Chocolat", [], "Gourmandise brune faite à partir de fèves de cacao.", "Cacao", "🍫🤤"],
  ["Barbecue", ["bbq"], "On y fait griller des saucisses et des brochettes l'été.", "Grillades", "🔥🍖☀️"],
  ["Plage", ["la plage"], "Bande de sable bordant la mer où l'on se fait bronzer.", "Sable", "🏖️🌊☀️"],
  ["Montagne", ["la montagne"], "Grande hauteur rocheuse où l'on fait du ski l'hiver.", "Sommet", "⛰️🎿"],
  ["Volcan", [], "Montagne qui crache de la lave.", "Éruption", "🌋🔥"],
  ["Désert", ["desert"], "Étendue aride de sable avec des dunes et des chameaux.", "Sable", "🏜️🐪"],
  ["Forêt", ["foret"], "Vaste zone couverte d'arbres où vivent cerfs et sangliers.", "Arbres", "🌲🦌"],
  ["New York", ["new-york"], "Ville américaine de la Statue de la Liberté et de Times Square.", "Big Apple", "🗽🍎🚕"],
  ["Venise", [], "Ville italienne bâtie sur l'eau avec des gondoles.", "Gondole", "🛶🇮🇹💧"],
  ["Londres", [], "Capitale anglaise avec Big Ben et ses bus rouges.", "Big Ben", "🇬🇧🕰️🚌"],
  ["Vélo", ["velo", "bicyclette"], "Deux roues à pédales sur lequel on fait le Tour de France.", "Pédaler", "🚲🚴"],
  ["Avion", ["un avion"], "Il vole dans le ciel avec des passagers et des hôtesses.", "Décoller", "✈️🌤️"],
  ["Téléphone", ["telephone", "portable"], "Objet qu'on a toujours dans la poche pour appeler et scroller.", "Appeler", "📱🤳"],
  ["Parapluie", [], "On l'ouvre quand il pleut.", "Pluie", "☂️🌧️"],
  ["Lunettes", ["des lunettes"], "On les met sur le nez pour mieux voir.", "Vue", "👓🔍"],
  ["Guitare", [], "Instrument à six cordes qu'on gratte autour d'un feu de camp.", "Cordes", "🎸🔥"],
  ["Piano", [], "Instrument à touches noires et blanches.", "Touches", "🎹⚫⚪"],
  ["Cirque", ["le cirque"], "Chapiteau avec clowns, trapézistes et dompteurs.", "Chapiteau", "🎪🤡🦁"],
  ["Clown", [], "Il porte un nez rouge et des chaussures énormes pour faire rire.", "Nez rouge", "🤡🎈"],
  ["Magicien", [], "Il sort un lapin de son chapeau.", "Magie", "🎩🐇✨"],
  ["Astronaute", [], "Il flotte en combinaison dans la Station spatiale.", "Espace", "👨‍🚀🚀🌕"],
  ["Pompier", [], "Il éteint les incendies avec sa grande échelle.", "Feu", "🚒🧑‍🚒🔥"],
  ["Facteur", [], "Il distribue le courrier à vélo ou en voiture jaune.", "Courrier", "📮✉️🚲"],
  ["Boulanger", [], "Il se lève à 4 heures pour pétrir et cuire le pain.", "Pain", "🥖👨‍🍳🔥"],
  ["Gendarme", [], "Il fait respecter la loi et dresse des procès-verbaux sur la route.", "Képi", "👮🚓"],
  ["Mariage", ["le mariage"], "Cérémonie où l'on échange des alliances en robe blanche.", "Alliance", "💍👰🤵"],
  ["Anniversaire", ["un anniversaire"], "On souffle des bougies sur un gâteau une fois par an.", "Bougies", "🎂🎈🕯️"],
  ["Réveillon", ["reveillon", "nouvel an", "le nouvel an"], "Soirée du 31 décembre avec champagne et compte à rebours.", "Minuit", "🥂🎆🕛"],
  ["Halloween", [], "Fête où les enfants déguisés demandent des bonbons.", "Citrouille", "🎃👻🍬"],
  ["Bowling", [], "On y lance une boule pour faire tomber dix quilles.", "Quilles", "🎳"],
  ["Pétanque", ["petanque"], "Jeu de boules du Sud avec un cochonnet et un pastis.", "Cochonnet", "⚪🍹☀️"],
  ["Tennis", [], "Sport où l'on se renvoie une balle jaune avec une raquette par-dessus un filet.", "Raquette", "🎾🏟️"],
  ["Karaoké", ["karaoke"], "On y chante faux devant les paroles qui défilent à l'écran.", "Micro", "🎤📺🎶"],
  ["Doudou", [], "Peluche fétiche qu'un bébé ne lâche jamais pour s'endormir.", "Bébé", "🧸👶😴"],
  ["Selfie", [], "Photo qu'on prend de soi-même à bout de bras.", "Autoportrait", "🤳😁"],
  ["Pizza hawaïenne", ["hawaienne", "pizza hawaienne"], "Pizza polémique avec jambon et ananas.", "Ananas", "🍕🍍🤨"],
];
export const CARDS = RAW.map(([name, alts, c1, c2, c3], id) => ({ id, name, alts, c1, c2, c3 }));

export function normalize(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(le|la|les|l|un|une|des|du|de|d)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lev(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[m][n];
}

/** True when `text` is (close enough to) the card's answer — typos tolerated on longer answers. */
export function isMatch(card, text) {
  const t = normalize(text);
  if (!t) return false;
  return [card.name, ...card.alts].some((a) => {
    const n = normalize(a);
    if (!n) return false;
    if (t === n) return true;
    return n.length >= 6 && lev(t, n) <= 1;
  });
}

/** A describer's clue must not contain the answer (or any of its words of 4+ letters). */
export function clueLeaks(card, clue) {
  const t = normalize(clue).split(" ");
  const words = normalize(card.name).split(" ").filter((w) => w.length >= 4);
  return words.some((w) => t.some((x) => x === w || (w.length >= 6 && lev(x, w) <= 1)));
}
