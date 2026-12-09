/** Interface strings for the public site. Add a language by copying the `en` block and translating the values. */
const en = {
  home: 'Home', contents: 'Contents', minRead: '{n} min read', updated: 'Updated {date}', keepReading: 'Keep reading', newer: 'Newer', older: 'Older',
  search: 'Search', searchSite: 'Search the diary', searchHint: 'Search titles and text', results: 'Results for “{q}”: {n}', noResults: 'No results for “{q}”. Try fewer or different words.',
  archive: 'Archive', entries: 'Entries so far: {n}', page: 'Page {n}', empty: 'Nothing here yet. The apocalypse may be delaying the next entry.',
  notFound: 'Nothing at this address', notFoundText: 'The page may have been moved, unpublished, or never existed.', back: 'Return to the diary',
  share: 'Share', copyLink: 'Copy link', copied: 'Copied', like: 'Applaud', liked: 'Applauded',
  comments: 'Comments', noComments: 'No comments yet. Be the first.', leaveComment: 'Leave a comment', reply: 'Reply', replyingTo: 'Replying to {name}', cancel: 'Cancel',
  name: 'Name', email: 'Email', emailPrivate: 'Never shown publicly.', comment: 'Comment', mathHint: 'You can write maths with $…$ or $$…$$.', post: 'Post comment', sending: 'Sending…',
  held: 'Thank you. Your comment will appear once it has been approved.', posted: 'Your comment is published.', closed: 'Comments are closed.', author: 'Author', loadFailed: 'Comments could not be loaded.', retry: 'Try again',
  subscribe: 'Subscribe', yourEmail: 'Your email address', checkInbox: 'Check your inbox to confirm your subscription.', notOpen: 'The newsletter is not open yet.',
  confirmTitle: 'Confirm your subscription', confirmButton: 'Yes, subscribe me', confirmed: 'You are subscribed.', unsubTitle: 'Unsubscribe', unsubButton: 'Unsubscribe me', unsubbed: 'You have been unsubscribed.',
  series: 'Part {n} of {total} in {name}', seriesTitle: 'Series: {name}', alsoIn: 'Also available in', writtenBy: 'Written by', moreBy: 'All entries by {name}', website: 'Website', copyCode: 'Copy', toTop: 'Back to top',
  consentText: "This site would like to use Google Analytics, which sets cookies, to understand what is read.", accept: "Accept", decline: "Decline", cookieChoices: "Cookie choices",
};
export type Strings = typeof en;

const hi: Strings = {
  home: 'मुखपृष्ठ', contents: 'विषय-सूची', minRead: '{n} मिनट का पठन', updated: '{date} को अद्यतन', keepReading: 'आगे पढ़ें', newer: 'नए', older: 'पुराने',
  search: 'खोजें', searchSite: 'डायरी में खोजें', searchHint: 'शीर्षक और पाठ खोजें', results: '“{q}” के परिणाम: {n}', noResults: '“{q}” के लिए कुछ नहीं मिला। कम या अलग शब्द आज़माएँ।',
  archive: 'संग्रह', entries: 'अब तक की प्रविष्टियाँ: {n}', page: 'पृष्ठ {n}', empty: 'अभी यहाँ कुछ नहीं है।',
  notFound: 'इस पते पर कुछ नहीं है', notFoundText: 'पृष्ठ हटाया या स्थानांतरित किया गया होगा, या कभी था ही नहीं।', back: 'डायरी पर लौटें',
  share: 'साझा करें', copyLink: 'लिंक कॉपी करें', copied: 'कॉपी हो गया', like: 'सराहें', liked: 'सराहा',
  comments: 'टिप्पणियाँ', noComments: 'अभी कोई टिप्पणी नहीं। पहली आप करें।', leaveComment: 'टिप्पणी लिखें', reply: 'उत्तर दें', replyingTo: '{name} को उत्तर', cancel: 'रद्द करें',
  name: 'नाम', email: 'ईमेल', emailPrivate: 'सार्वजनिक रूप से कभी नहीं दिखाया जाता।', comment: 'टिप्पणी', mathHint: 'गणित $…$ या $$…$$ में लिख सकते हैं।', post: 'टिप्पणी भेजें', sending: 'भेजा जा रहा है…',
  held: 'धन्यवाद। स्वीकृति के बाद आपकी टिप्पणी दिखेगी।', posted: 'आपकी टिप्पणी प्रकाशित हो गई।', closed: 'टिप्पणियाँ बंद हैं।', author: 'लेखक', loadFailed: 'टिप्पणियाँ लोड नहीं हो सकीं।', retry: 'फिर कोशिश करें',
  subscribe: 'सदस्यता लें', yourEmail: 'आपका ईमेल पता', checkInbox: 'पुष्टि के लिए अपना इनबॉक्स देखें।', notOpen: 'न्यूज़लेटर अभी शुरू नहीं हुआ है।',
  confirmTitle: 'सदस्यता की पुष्टि करें', confirmButton: 'हाँ, मुझे जोड़ें', confirmed: 'आप सदस्य बन गए हैं।', unsubTitle: 'सदस्यता समाप्त करें', unsubButton: 'मुझे हटाएँ', unsubbed: 'आपकी सदस्यता समाप्त हो गई है।',
  series: '{name} का भाग {n} / {total}', seriesTitle: 'शृंखला: {name}', alsoIn: 'अन्य भाषाओं में', writtenBy: 'लेखक', moreBy: '{name} की सभी प्रविष्टियाँ', website: 'वेबसाइट', copyCode: 'कॉपी', toTop: 'ऊपर जाएँ',
  consentText: "यह साइट पाठकों की रुचि समझने के लिए Google Analytics का उपयोग करना चाहती है, जो कुकीज़ रखता है।", accept: "स्वीकार करें", decline: "अस्वीकार करें", cookieChoices: "कुकी विकल्प",
};
const es: Strings = {
  home: 'Inicio', contents: 'Índice', minRead: '{n} min de lectura', updated: 'Actualizado el {date}', keepReading: 'Sigue leyendo', newer: 'Más recientes', older: 'Anteriores',
  search: 'Buscar', searchSite: 'Buscar en el diario', searchHint: 'Buscar en títulos y texto', results: 'Resultados para “{q}”: {n}', noResults: 'Sin resultados para “{q}”. Prueba con menos palabras o con otras.',
  archive: 'Archivo', entries: 'Entradas hasta ahora: {n}', page: 'Página {n}', empty: 'Todavía no hay nada aquí.',
  notFound: 'No hay nada en esta dirección', notFoundText: 'Puede que la página se haya movido, retirado o que nunca existiera.', back: 'Volver al diario',
  share: 'Compartir', copyLink: 'Copiar enlace', copied: 'Copiado', like: 'Aplaudir', liked: 'Aplaudido',
  comments: 'Comentarios', noComments: 'Aún no hay comentarios. Escribe el primero.', leaveComment: 'Deja un comentario', reply: 'Responder', replyingTo: 'Respondiendo a {name}', cancel: 'Cancelar',
  name: 'Nombre', email: 'Correo', emailPrivate: 'No se muestra nunca.', comment: 'Comentario', mathHint: 'Puedes escribir matemáticas con $…$ o $$…$$.', post: 'Publicar comentario', sending: 'Enviando…',
  held: 'Gracias. Tu comentario aparecerá cuando se apruebe.', posted: 'Tu comentario está publicado.', closed: 'Los comentarios están cerrados.', author: 'Autor', loadFailed: 'No se pudieron cargar los comentarios.', retry: 'Reintentar',
  subscribe: 'Suscribirse', yourEmail: 'Tu correo', checkInbox: 'Revisa tu correo para confirmar la suscripción.', notOpen: 'El boletín aún no está abierto.',
  confirmTitle: 'Confirma tu suscripción', confirmButton: 'Sí, suscribirme', confirmed: 'Ya estás suscrito.', unsubTitle: 'Cancelar suscripción', unsubButton: 'Darme de baja', unsubbed: 'Te has dado de baja.',
  series: 'Parte {n} de {total} de {name}', seriesTitle: 'Serie: {name}', alsoIn: 'También disponible en', writtenBy: 'Escrito por', moreBy: 'Todas las entradas de {name}', website: 'Sitio web', copyCode: 'Copiar', toTop: 'Volver arriba',
  consentText: "Este sitio quiere usar Google Analytics, que guarda cookies, para saber qué se lee.", accept: "Aceptar", decline: "Rechazar", cookieChoices: "Opciones de cookies",
};
const fr: Strings = {
  home: 'Accueil', contents: 'Sommaire', minRead: '{n} min de lecture', updated: 'Mis à jour le {date}', keepReading: 'À lire ensuite', newer: 'Plus récents', older: 'Plus anciens',
  search: 'Rechercher', searchSite: 'Rechercher dans le journal', searchHint: 'Chercher dans les titres et le texte', results: 'Résultats pour « {q} » : {n}', noResults: 'Aucun résultat pour « {q} ». Essayez moins de mots, ou d’autres.',
  archive: 'Archives', entries: 'Entrées à ce jour : {n}', page: 'Page {n}', empty: 'Rien ici pour le moment.',
  notFound: 'Rien à cette adresse', notFoundText: 'La page a peut-être été déplacée, retirée, ou n’a jamais existé.', back: 'Retour au journal',
  share: 'Partager', copyLink: 'Copier le lien', copied: 'Copié', like: 'Applaudir', liked: 'Applaudi',
  comments: 'Commentaires', noComments: 'Aucun commentaire. Soyez le premier.', leaveComment: 'Laisser un commentaire', reply: 'Répondre', replyingTo: 'Réponse à {name}', cancel: 'Annuler',
  name: 'Nom', email: 'E-mail', emailPrivate: 'Jamais affiché.', comment: 'Commentaire', mathHint: 'Écrivez des formules avec $…$ ou $$…$$.', post: 'Publier', sending: 'Envoi…',
  held: 'Merci. Votre commentaire apparaîtra après validation.', posted: 'Votre commentaire est publié.', closed: 'Les commentaires sont fermés.', author: 'Auteur', loadFailed: 'Impossible de charger les commentaires.', retry: 'Réessayer',
  subscribe: 'S’abonner', yourEmail: 'Votre adresse e-mail', checkInbox: 'Consultez votre boîte pour confirmer l’abonnement.', notOpen: 'La lettre n’est pas encore ouverte.',
  confirmTitle: 'Confirmez votre abonnement', confirmButton: 'Oui, abonnez-moi', confirmed: 'Vous êtes abonné.', unsubTitle: 'Se désabonner', unsubButton: 'Me désabonner', unsubbed: 'Vous êtes désabonné.',
  series: 'Partie {n} sur {total} de {name}', seriesTitle: 'Série : {name}', alsoIn: 'Aussi disponible en', writtenBy: 'Écrit par', moreBy: 'Toutes les entrées de {name}', website: 'Site web', copyCode: 'Copier', toTop: 'Haut de page',
  consentText: "Ce site souhaite utiliser Google Analytics, qui dépose des cookies, pour savoir ce qui est lu.", accept: "Accepter", decline: "Refuser", cookieChoices: "Choix des cookies",
};
const de: Strings = {
  home: 'Start', contents: 'Inhalt', minRead: '{n} Min. Lesezeit', updated: 'Aktualisiert am {date}', keepReading: 'Weiterlesen', newer: 'Neuere', older: 'Ältere',
  search: 'Suchen', searchSite: 'Im Tagebuch suchen', searchHint: 'Titel und Text durchsuchen', results: 'Treffer für „{q}“: {n}', noResults: 'Keine Treffer für „{q}“. Versuche weniger oder andere Wörter.',
  archive: 'Archiv', entries: 'Bisherige Einträge: {n}', page: 'Seite {n}', empty: 'Hier ist noch nichts.',
  notFound: 'Unter dieser Adresse ist nichts', notFoundText: 'Die Seite wurde vielleicht verschoben, zurückgezogen oder hat nie existiert.', back: 'Zurück zum Tagebuch',
  share: 'Teilen', copyLink: 'Link kopieren', copied: 'Kopiert', like: 'Applaudieren', liked: 'Applaudiert',
  comments: 'Kommentare', noComments: 'Noch keine Kommentare. Schreibe den ersten.', leaveComment: 'Kommentar schreiben', reply: 'Antworten', replyingTo: 'Antwort an {name}', cancel: 'Abbrechen',
  name: 'Name', email: 'E-Mail', emailPrivate: 'Wird nie angezeigt.', comment: 'Kommentar', mathHint: 'Formeln gehen mit $…$ oder $$…$$.', post: 'Kommentar senden', sending: 'Wird gesendet…',
  held: 'Danke. Dein Kommentar erscheint nach der Freigabe.', posted: 'Dein Kommentar ist veröffentlicht.', closed: 'Die Kommentare sind geschlossen.', author: 'Autor', loadFailed: 'Kommentare konnten nicht geladen werden.', retry: 'Erneut versuchen',
  subscribe: 'Abonnieren', yourEmail: 'Deine E-Mail-Adresse', checkInbox: 'Bestätige das Abo über die E-Mail in deinem Postfach.', notOpen: 'Der Newsletter ist noch nicht eröffnet.',
  confirmTitle: 'Abo bestätigen', confirmButton: 'Ja, abonnieren', confirmed: 'Du bist angemeldet.', unsubTitle: 'Abmelden', unsubButton: 'Mich abmelden', unsubbed: 'Du wurdest abgemeldet.',
  series: 'Teil {n} von {total} in {name}', seriesTitle: 'Reihe: {name}', alsoIn: 'Auch verfügbar auf', writtenBy: 'Von', moreBy: 'Alle Einträge von {name}', website: 'Webseite', copyCode: 'Kopieren', toTop: 'Nach oben',
  consentText: "Diese Seite möchte Google Analytics nutzen, das Cookies setzt, um zu verstehen, was gelesen wird.", accept: "Annehmen", decline: "Ablehnen", cookieChoices: "Cookie-Einstellungen",
};

const DICTS: Record<string, Strings> = { en, hi, es, fr, de };
export const LANGUAGES: [string, string][] = [['en', 'English'], ['hi', 'हिन्दी'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['bn', 'বাংলা'], ['ta', 'தமிழ்'], ['pt', 'Português'], ['ja', '日本語'], ['zh', '中文'], ['ar', 'العربية'], ['ur', 'اردو']];
const base = (lang?: string) => (lang || 'en').toLowerCase().split('-')[0];
export const strings = (lang?: string): Strings => DICTS[base(lang)] || en;
export const langName = (code: string) => LANGUAGES.find(([c]) => c === base(code))?.[1] || code;
export const textDir = (lang?: string): 'rtl' | 'ltr' => (['ar', 'he', 'fa', 'ur'].includes(base(lang)) ? 'rtl' : 'ltr');
export const dateLocale = (lang?: string) => { const l = lang || 'en'; if (l === 'en') return 'en-GB'; try { new Intl.DateTimeFormat(l); return l; } catch (e) { return 'en-GB'; } };
export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
