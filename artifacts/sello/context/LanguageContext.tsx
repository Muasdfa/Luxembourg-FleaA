import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "fr" | "de" | "lb";

export const LANGUAGES: { code: Language; name: string; flag: string }[] = [
  { code: "en", name: "English", flag: "🇬🇧" },
  { code: "fr", name: "Français", flag: "🇫🇷" },
  { code: "de", name: "Deutsch", flag: "🇩🇪" },
  { code: "lb", name: "Lëtzebuergesch", flag: "🇱🇺" },
];

export type Translations = {
  // Navigation
  home: string;
  search: string;
  sell: string;
  chat: string;
  more: string;
  // General
  loading: string;
  error: string;
  retry: string;
  save: string;
  cancel: string;
  delete: string;
  edit: string;
  done: string;
  confirm: string;
  back: string;
  next: string;
  submit: string;
  yes: string;
  no: string;
  // Auth
  login: string;
  loginShort: string;
  register: string;
  logout: string;
  email: string;
  password: string;
  name: string;
  phone: string;
  forgotPassword: string;
  createAccount: string;
  alreadyHaveAccount: string;
  alreadyHaveAccountLogIn: string;
  dontHaveAccount: string;
  // Home
  featured: string;
  recentListings: string;
  categories: string;
  viewAll: string;
  nearYou: string;
  noListings: string;
  beFirstToSell: string;
  // Search
  searchPlaceholder: string;
  searchInLuxembourg: string;
  filters: string;
  allCategories: string;
  sortBy: string;
  sortByLabel: string;
  newest: string;
  sortNewest: string;
  sortPriceUp: string;
  sortPriceDown: string;
  priceAsc: string;
  priceDesc: string;
  priceRangeLabel: string;
  priceAny: string;
  priceUnder50: string;
  cityLabel: string;
  selectCity: string;
  allCitiesInLuxembourg: string;
  clearAll: string;
  clearAllFilters: string;
  noResults: string;
  result: string;
  results: string;
  tryDifferentKeywords: string;
  // Sell
  newListing: string;
  listingTitle: string;
  listingDescription: string;
  price: string;
  category: string;
  condition: string;
  addPhotos: string;
  maxPhotos: string;
  publishListing: string;
  editListing: string;
  deleteListing: string;
  confirmDelete: string;
  listingPublished: string;
  listingUpdated: string;
  listingDeleted: string;
  myListings: string;
  noMyListings: string;
  // Conditions
  conditionNew: string;
  conditionLikeNew: string;
  conditionGood: string;
  conditionFair: string;
  conditionPoor: string;
  // Chat
  messages: string;
  noMessages: string;
  typeMessage: string;
  makeOffer: string;
  offerAmount: string;
  sendOffer: string;
  offerSent: string;
  offerReceived: string;
  offerAccepted: string;
  offerDeclined: string;
  acceptOffer: string;
  declineOffer: string;
  cashOnly: string;
  meetInPerson: string;
  // Profile / More
  profile: string;
  tapToEditProfile: string;
  settings: string;
  language: string;
  theme: string;
  appearance: string;
  dark: string;
  light: string;
  systemDefault: string;
  darkMode: string;
  lightMode: string;
  notifications: string;
  privacyPolicy: string;
  termsOfService: string;
  helpSupport: string;
  savedItems: string;
  inviteFriends: string;
  freeBoosts: string;
  boostListing: string;
  adminPanel: string;
  joinSello: string;
  joinSelloSub: string;
  verification: string;
  verifiedBadge: string;
  notVerified: string;
  pendingVerification: string;
  getVerified: string;
  verificationRequired: string;
  youAreVerified: string;
  underReview: string;
  verifyToGetBadge: string;
  // Verification
  verificationTitle: string;
  verificationDesc: string;
  uploadID: string;
  takeSelfie: string;
  verificationSubmitted: string;
  verificationPending: string;
  verificationApproved: string;
  verificationRejected: string;
  // Categories
  catElectronics: string;
  catClothing: string;
  catFurniture: string;
  catVehicles: string;
  catSports: string;
  catBooks: string;
  catToys: string;
  catGarden: string;
  catJewelry: string;
  catArt: string;
  catMusic: string;
  catBabyKids: string;
  catHealthBeauty: string;
  catPets: string;
  catOther: string;
  // Luxembourg
  luxembourgOnly: string;
  countryNote: string;
};

const translations: Record<Language, Translations> = {
  en: {
    home: "Home",
    search: "Search",
    sell: "Sell",
    chat: "Chat",
    more: "More",
    loading: "Loading...",
    error: "Something went wrong",
    retry: "Retry",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    done: "Done",
    confirm: "Confirm",
    back: "Back",
    next: "Next",
    submit: "Submit",
    yes: "Yes",
    no: "No",
    login: "Login",
    loginShort: "Log in",
    register: "Register",
    logout: "Logout",
    email: "Email",
    password: "Password",
    name: "Name",
    phone: "Phone",
    forgotPassword: "Forgot Password?",
    createAccount: "Create Account",
    alreadyHaveAccount: "Already have an account?",
    alreadyHaveAccountLogIn: "Already have an account? Log In",
    dontHaveAccount: "Don't have an account?",
    featured: "Featured",
    recentListings: "Recent Listings",
    categories: "Categories",
    viewAll: "View All",
    nearYou: "Near You",
    noListings: "No listings yet",
    beFirstToSell: "Be the first to sell something!",
    searchPlaceholder: "Search for anything...",
    searchInLuxembourg: "Search in Luxembourg…",
    filters: "Filters",
    allCategories: "All Categories",
    sortBy: "Sort by",
    sortByLabel: "SORT BY",
    newest: "Newest",
    sortNewest: "Newest",
    sortPriceUp: "Price ↑",
    sortPriceDown: "Price ↓",
    priceAsc: "Price: Low to High",
    priceDesc: "Price: High to Low",
    priceRangeLabel: "PRICE RANGE",
    priceAny: "Any",
    priceUnder50: "Under €50",
    cityLabel: "CITY",
    selectCity: "Select City",
    allCitiesInLuxembourg: "All cities in Luxembourg",
    clearAll: "Clear all",
    clearAllFilters: "Clear all filters",
    noResults: "No results found",
    result: "result",
    results: "results",
    tryDifferentKeywords: "Try different keywords or remove some filters",
    newListing: "New Listing",
    listingTitle: "Title",
    listingDescription: "Description",
    price: "Price (€)",
    category: "Category",
    condition: "Condition",
    addPhotos: "Add Photos",
    maxPhotos: "Max 20 photos",
    publishListing: "Publish Listing",
    editListing: "Edit Listing",
    deleteListing: "Delete Listing",
    confirmDelete: "Are you sure you want to delete this listing?",
    listingPublished: "Listing published!",
    listingUpdated: "Listing updated!",
    listingDeleted: "Listing deleted!",
    myListings: "My Listings",
    noMyListings: "You haven't listed anything yet",
    conditionNew: "New",
    conditionLikeNew: "Like New",
    conditionGood: "Good",
    conditionFair: "Fair",
    conditionPoor: "Poor",
    messages: "Messages",
    noMessages: "No messages yet",
    typeMessage: "Type a message...",
    makeOffer: "Make an Offer",
    offerAmount: "Offer amount (€)",
    sendOffer: "Send Offer",
    offerSent: "Offer sent!",
    offerReceived: "Offer received",
    offerAccepted: "Offer accepted",
    offerDeclined: "Offer declined",
    acceptOffer: "Accept Offer",
    declineOffer: "Decline Offer",
    cashOnly: "Cash only",
    meetInPerson: "Meet in person to exchange",
    profile: "Profile",
    tapToEditProfile: "Tap to edit your profile",
    settings: "Settings",
    language: "Language",
    theme: "Theme",
    appearance: "Appearance",
    dark: "Dark",
    light: "Light",
    systemDefault: "System Default",
    darkMode: "Dark Mode",
    lightMode: "Light Mode",
    notifications: "Notifications",
    privacyPolicy: "Privacy Policy",
    termsOfService: "Terms of Service",
    helpSupport: "Help & Support",
    savedItems: "Saved",
    inviteFriends: "Invite Friends",
    freeBoosts: "Free Boosts",
    boostListing: "Boost a Listing",
    adminPanel: "Admin Panel",
    joinSello: "Join SELLO",
    joinSelloSub: "Create an account to sell items, save favourites, and chat with buyers.",
    verification: "Verification",
    verifiedBadge: "Verified Seller",
    notVerified: "Not Verified",
    pendingVerification: "Verification Pending",
    getVerified: "Get Verified",
    verificationRequired: "Verification Required",
    youAreVerified: "You are verified ✓",
    underReview: "Under review…",
    verifyToGetBadge: "Verify to get the verified badge",
    verificationTitle: "Seller Verification",
    verificationDesc: "Upload your ID and a selfie to become a verified seller on SELLO. Only Luxembourg residents can be verified.",
    uploadID: "Upload ID Document",
    takeSelfie: "Take Selfie",
    verificationSubmitted: "Verification submitted! We'll review your documents shortly.",
    verificationPending: "Your verification is under review",
    verificationApproved: "You are a verified seller!",
    verificationRejected: "Verification rejected. Please try again.",
    catElectronics: "Electronics",
    catClothing: "Clothing",
    catFurniture: "Furniture",
    catVehicles: "Vehicles",
    catSports: "Sports",
    catBooks: "Books",
    catToys: "Toys & Games",
    catGarden: "Garden",
    catJewelry: "Jewelry",
    catArt: "Art",
    catMusic: "Music",
    catBabyKids: "Baby & Kids",
    catHealthBeauty: "Health & Beauty",
    catPets: "Pets",
    catOther: "Other",
    luxembourgOnly: "Luxembourg only",
    countryNote: "SELLO is exclusively for Luxembourg",
  },
  fr: {
    home: "Accueil",
    search: "Rechercher",
    sell: "Vendre",
    chat: "Messages",
    more: "Plus",
    loading: "Chargement...",
    error: "Une erreur s'est produite",
    retry: "Réessayer",
    save: "Enregistrer",
    cancel: "Annuler",
    delete: "Supprimer",
    edit: "Modifier",
    done: "Terminer",
    confirm: "Confirmer",
    back: "Retour",
    next: "Suivant",
    submit: "Envoyer",
    yes: "Oui",
    no: "Non",
    login: "Connexion",
    loginShort: "Se connecter",
    register: "S'inscrire",
    logout: "Déconnexion",
    email: "Email",
    password: "Mot de passe",
    name: "Nom",
    phone: "Téléphone",
    forgotPassword: "Mot de passe oublié?",
    createAccount: "Créer un compte",
    alreadyHaveAccount: "Vous avez déjà un compte?",
    alreadyHaveAccountLogIn: "Vous avez déjà un compte? Se connecter",
    dontHaveAccount: "Pas encore de compte?",
    featured: "En vedette",
    recentListings: "Annonces récentes",
    categories: "Catégories",
    viewAll: "Voir tout",
    nearYou: "Près de vous",
    noListings: "Aucune annonce",
    beFirstToSell: "Soyez le premier à vendre quelque chose!",
    searchPlaceholder: "Rechercher quelque chose...",
    searchInLuxembourg: "Rechercher au Luxembourg…",
    filters: "Filtres",
    allCategories: "Toutes les catégories",
    sortBy: "Trier par",
    sortByLabel: "TRIER PAR",
    newest: "Plus récent",
    sortNewest: "Plus récent",
    sortPriceUp: "Prix ↑",
    sortPriceDown: "Prix ↓",
    priceAsc: "Prix: croissant",
    priceDesc: "Prix: décroissant",
    priceRangeLabel: "FOURCHETTE DE PRIX",
    priceAny: "Tous",
    priceUnder50: "Moins de €50",
    cityLabel: "VILLE",
    selectCity: "Choisir une ville",
    allCitiesInLuxembourg: "Toutes les villes du Luxembourg",
    clearAll: "Tout effacer",
    clearAllFilters: "Effacer tous les filtres",
    noResults: "Aucun résultat",
    result: "résultat",
    results: "résultats",
    tryDifferentKeywords: "Essayez d'autres mots-clés ou supprimez des filtres",
    newListing: "Nouvelle annonce",
    listingTitle: "Titre",
    listingDescription: "Description",
    price: "Prix (€)",
    category: "Catégorie",
    condition: "État",
    addPhotos: "Ajouter des photos",
    maxPhotos: "Max 20 photos",
    publishListing: "Publier l'annonce",
    editListing: "Modifier l'annonce",
    deleteListing: "Supprimer l'annonce",
    confirmDelete: "Voulez-vous vraiment supprimer cette annonce?",
    listingPublished: "Annonce publiée!",
    listingUpdated: "Annonce mise à jour!",
    listingDeleted: "Annonce supprimée!",
    myListings: "Mes annonces",
    noMyListings: "Vous n'avez pas encore d'annonces",
    conditionNew: "Neuf",
    conditionLikeNew: "Comme neuf",
    conditionGood: "Bon état",
    conditionFair: "État correct",
    conditionPoor: "Mauvais état",
    messages: "Messages",
    noMessages: "Aucun message",
    typeMessage: "Écrire un message...",
    makeOffer: "Faire une offre",
    offerAmount: "Montant de l'offre (€)",
    sendOffer: "Envoyer l'offre",
    offerSent: "Offre envoyée!",
    offerReceived: "Offre reçue",
    offerAccepted: "Offre acceptée",
    offerDeclined: "Offre refusée",
    acceptOffer: "Accepter",
    declineOffer: "Refuser",
    cashOnly: "Espèces uniquement",
    meetInPerson: "Rencontre en personne pour l'échange",
    profile: "Profil",
    tapToEditProfile: "Appuyer pour modifier le profil",
    settings: "Paramètres",
    language: "Langue",
    theme: "Thème",
    appearance: "Apparence",
    dark: "Sombre",
    light: "Clair",
    systemDefault: "Par défaut",
    darkMode: "Mode sombre",
    lightMode: "Mode clair",
    notifications: "Notifications",
    privacyPolicy: "Politique de confidentialité",
    termsOfService: "Conditions d'utilisation",
    helpSupport: "Aide & Support",
    savedItems: "Favoris",
    inviteFriends: "Inviter des amis",
    freeBoosts: "Boosts gratuits",
    boostListing: "Booster une annonce",
    adminPanel: "Panneau admin",
    joinSello: "Rejoindre SELLO",
    joinSelloSub: "Créez un compte pour vendre des articles, sauvegarder des favoris et discuter avec les acheteurs.",
    verification: "Vérification",
    verifiedBadge: "Vendeur vérifié",
    notVerified: "Non vérifié",
    pendingVerification: "Vérification en attente",
    getVerified: "Se faire vérifier",
    verificationRequired: "Vérification requise",
    youAreVerified: "Vous êtes vérifié ✓",
    underReview: "En cours d'examen…",
    verifyToGetBadge: "Vérifiez-vous pour obtenir le badge",
    verificationTitle: "Vérification du vendeur",
    verificationDesc: "Téléchargez votre pièce d'identité et un selfie pour devenir un vendeur vérifié sur SELLO. Réservé aux résidents du Luxembourg.",
    uploadID: "Télécharger une pièce d'identité",
    takeSelfie: "Prendre un selfie",
    verificationSubmitted: "Vérification soumise! Nous examinerons vos documents.",
    verificationPending: "Votre vérification est en cours d'examen",
    verificationApproved: "Vous êtes un vendeur vérifié!",
    verificationRejected: "Vérification refusée. Veuillez réessayer.",
    catElectronics: "Électronique",
    catClothing: "Vêtements",
    catFurniture: "Meubles",
    catVehicles: "Véhicules",
    catSports: "Sports",
    catBooks: "Livres",
    catToys: "Jouets & Jeux",
    catGarden: "Jardin",
    catJewelry: "Bijoux",
    catArt: "Art",
    catMusic: "Musique",
    catBabyKids: "Bébé & Enfants",
    catHealthBeauty: "Santé & Beauté",
    catPets: "Animaux",
    catOther: "Autre",
    luxembourgOnly: "Luxembourg seulement",
    countryNote: "SELLO est exclusivement pour le Luxembourg",
  },
  de: {
    home: "Startseite",
    search: "Suchen",
    sell: "Verkaufen",
    chat: "Nachrichten",
    more: "Mehr",
    loading: "Laden...",
    error: "Etwas ist schiefgelaufen",
    retry: "Wiederholen",
    save: "Speichern",
    cancel: "Abbrechen",
    delete: "Löschen",
    edit: "Bearbeiten",
    done: "Fertig",
    confirm: "Bestätigen",
    back: "Zurück",
    next: "Weiter",
    submit: "Absenden",
    yes: "Ja",
    no: "Nein",
    login: "Anmelden",
    loginShort: "Anmelden",
    register: "Registrieren",
    logout: "Abmelden",
    email: "E-Mail",
    password: "Passwort",
    name: "Name",
    phone: "Telefon",
    forgotPassword: "Passwort vergessen?",
    createAccount: "Konto erstellen",
    alreadyHaveAccount: "Haben Sie bereits ein Konto?",
    alreadyHaveAccountLogIn: "Bereits ein Konto? Anmelden",
    dontHaveAccount: "Kein Konto?",
    featured: "Empfohlen",
    recentListings: "Neueste Anzeigen",
    categories: "Kategorien",
    viewAll: "Alle anzeigen",
    nearYou: "In Ihrer Nähe",
    noListings: "Keine Anzeigen",
    beFirstToSell: "Sei der Erste, der etwas verkauft!",
    searchPlaceholder: "Suche nach allem...",
    searchInLuxembourg: "In Luxemburg suchen…",
    filters: "Filter",
    allCategories: "Alle Kategorien",
    sortBy: "Sortieren nach",
    sortByLabel: "SORTIEREN NACH",
    newest: "Neueste",
    sortNewest: "Neueste",
    sortPriceUp: "Preis ↑",
    sortPriceDown: "Preis ↓",
    priceAsc: "Preis: aufsteigend",
    priceDesc: "Preis: absteigend",
    priceRangeLabel: "PREISBEREICH",
    priceAny: "Alle",
    priceUnder50: "Unter €50",
    cityLabel: "STADT",
    selectCity: "Stadt auswählen",
    allCitiesInLuxembourg: "Alle Städte in Luxemburg",
    clearAll: "Alles löschen",
    clearAllFilters: "Alle Filter löschen",
    noResults: "Keine Ergebnisse",
    result: "Ergebnis",
    results: "Ergebnisse",
    tryDifferentKeywords: "Versuchen Sie andere Stichwörter oder entfernen Sie Filter",
    newListing: "Neue Anzeige",
    listingTitle: "Titel",
    listingDescription: "Beschreibung",
    price: "Preis (€)",
    category: "Kategorie",
    condition: "Zustand",
    addPhotos: "Fotos hinzufügen",
    maxPhotos: "Maximal 20 Fotos",
    publishListing: "Anzeige veröffentlichen",
    editListing: "Anzeige bearbeiten",
    deleteListing: "Anzeige löschen",
    confirmDelete: "Möchten Sie diese Anzeige wirklich löschen?",
    listingPublished: "Anzeige veröffentlicht!",
    listingUpdated: "Anzeige aktualisiert!",
    listingDeleted: "Anzeige gelöscht!",
    myListings: "Meine Anzeigen",
    noMyListings: "Sie haben noch keine Anzeigen",
    conditionNew: "Neu",
    conditionLikeNew: "Wie neu",
    conditionGood: "Gut",
    conditionFair: "Akzeptabel",
    conditionPoor: "Schlecht",
    messages: "Nachrichten",
    noMessages: "Keine Nachrichten",
    typeMessage: "Nachricht eingeben...",
    makeOffer: "Angebot machen",
    offerAmount: "Angebotsbetrag (€)",
    sendOffer: "Angebot senden",
    offerSent: "Angebot gesendet!",
    offerReceived: "Angebot erhalten",
    offerAccepted: "Angebot angenommen",
    offerDeclined: "Angebot abgelehnt",
    acceptOffer: "Akzeptieren",
    declineOffer: "Ablehnen",
    cashOnly: "Nur Barzahlung",
    meetInPerson: "Persönlich treffen zum Tausch",
    profile: "Profil",
    tapToEditProfile: "Tippen um Profil zu bearbeiten",
    settings: "Einstellungen",
    language: "Sprache",
    theme: "Design",
    appearance: "Erscheinungsbild",
    dark: "Dunkel",
    light: "Hell",
    systemDefault: "Systemstandard",
    darkMode: "Dunkelmodus",
    lightMode: "Hellmodus",
    notifications: "Benachrichtigungen",
    privacyPolicy: "Datenschutzrichtlinie",
    termsOfService: "Nutzungsbedingungen",
    helpSupport: "Hilfe & Support",
    savedItems: "Gespeichert",
    inviteFriends: "Freunde einladen",
    freeBoosts: "Gratis Boosts",
    boostListing: "Anzeige boosten",
    adminPanel: "Admin-Panel",
    joinSello: "SELLO beitreten",
    joinSelloSub: "Erstellen Sie ein Konto, um Artikel zu verkaufen, Favoriten zu speichern und mit Käufern zu chatten.",
    verification: "Verifizierung",
    verifiedBadge: "Verifizierter Verkäufer",
    notVerified: "Nicht verifiziert",
    pendingVerification: "Verifizierung ausstehend",
    getVerified: "Verifiziert werden",
    verificationRequired: "Verifizierung erforderlich",
    youAreVerified: "Sie sind verifiziert ✓",
    underReview: "Wird geprüft…",
    verifyToGetBadge: "Verifizieren Sie sich für das verifizierte Abzeichen",
    verificationTitle: "Verkäuferverifizierung",
    verificationDesc: "Laden Sie Ihren Ausweis und ein Selfie hoch, um ein verifizierter Verkäufer bei SELLO zu werden. Nur für Luxemburger Einwohner.",
    uploadID: "Ausweis hochladen",
    takeSelfie: "Selfie aufnehmen",
    verificationSubmitted: "Verifizierung eingereicht! Wir prüfen Ihre Dokumente.",
    verificationPending: "Ihre Verifizierung wird geprüft",
    verificationApproved: "Sie sind ein verifizierter Verkäufer!",
    verificationRejected: "Verifizierung abgelehnt. Bitte erneut versuchen.",
    catElectronics: "Elektronik",
    catClothing: "Kleidung",
    catFurniture: "Möbel",
    catVehicles: "Fahrzeuge",
    catSports: "Sport",
    catBooks: "Bücher",
    catToys: "Spielzeug & Spiele",
    catGarden: "Garten",
    catJewelry: "Schmuck",
    catArt: "Kunst",
    catMusic: "Musik",
    catBabyKids: "Baby & Kinder",
    catHealthBeauty: "Gesundheit & Schönheit",
    catPets: "Tiere",
    catOther: "Sonstiges",
    luxembourgOnly: "Nur Luxemburg",
    countryNote: "SELLO ist ausschließlich für Luxemburg",
  },
  lb: {
    home: "Heem",
    search: "Sichen",
    sell: "Verkafen",
    chat: "Messagen",
    more: "Méi",
    loading: "Lueden...",
    error: "Eppes ass falsch gelaf",
    retry: "Nochmal probéieren",
    save: "Späicheren",
    cancel: "Ofbriechen",
    delete: "Läschen",
    edit: "Änneren",
    done: "Fäerdeg",
    confirm: "Bestätegen",
    back: "Zréck",
    next: "Weider",
    submit: "Ofschécken",
    yes: "Jo",
    no: "Nee",
    login: "Umellen",
    loginShort: "Umellen",
    register: "Registréieren",
    logout: "Ofmellen",
    email: "E-Mail",
    password: "Passwuert",
    name: "Numm",
    phone: "Telefon",
    forgotPassword: "Passwuert vergiess?",
    createAccount: "Konto uleeën",
    alreadyHaveAccount: "Hutt Dir schonn e Konto?",
    alreadyHaveAccountLogIn: "Hutt Dir schonn e Konto? Umellen",
    dontHaveAccount: "Keen Konto?",
    featured: "Recommandéiert",
    recentListings: "Nei Annoncen",
    categories: "Kategorien",
    viewAll: "Alles gesinn",
    nearYou: "No Iech",
    noListings: "Keng Annoncen nach",
    beFirstToSell: "Sidd déi Éischt déi eppes verkafen!",
    searchPlaceholder: "Sicht no eppes...",
    searchInLuxembourg: "Sicht a Lëtzebuerg…",
    filters: "Filter",
    allCategories: "All Kategorien",
    sortBy: "Sortéieren no",
    sortByLabel: "SORTÉIEREN",
    newest: "Neist",
    sortNewest: "Neist",
    sortPriceUp: "Präis ↑",
    sortPriceDown: "Präis ↓",
    priceAsc: "Präis: opsteiend",
    priceDesc: "Präis: ofsteiend",
    priceRangeLabel: "PRÄISBERÄICH",
    priceAny: "All",
    priceUnder50: "Ënner €50",
    cityLabel: "GEMENG",
    selectCity: "Gemeng wielen",
    allCitiesInLuxembourg: "All Gemengen a Lëtzebuerg",
    clearAll: "Alles läschen",
    clearAllFilters: "All Filter läschen",
    noResults: "Keng Resultater",
    result: "Resultat",
    results: "Resultater",
    tryDifferentKeywords: "Probéiert aner Schlësselwieder oder läscht e puer Filter",
    newListing: "Nei Annonce",
    listingTitle: "Titel",
    listingDescription: "Beschreiwung",
    price: "Präis (€)",
    category: "Kategorie",
    condition: "Zoustand",
    addPhotos: "Fotoen derbäisetzen",
    maxPhotos: "Max 20 Fotoen",
    publishListing: "Annonce publizéieren",
    editListing: "Annonce änneren",
    deleteListing: "Annonce läschen",
    confirmDelete: "Wëllt Dir dës Annonce wierklech läschen?",
    listingPublished: "Annonce publizéiert!",
    listingUpdated: "Annonce aktualiséiert!",
    listingDeleted: "Annonce geläscht!",
    myListings: "Meng Annoncen",
    noMyListings: "Dir hutt nach keng Annoncen",
    conditionNew: "Nei",
    conditionLikeNew: "Wéi nei",
    conditionGood: "Gutt",
    conditionFair: "Acceptabel",
    conditionPoor: "Mies",
    messages: "Messagen",
    noMessages: "Keng Messagen",
    typeMessage: "Message schreiwen...",
    makeOffer: "Offer maachen",
    offerAmount: "Offer Betrag (€)",
    sendOffer: "Offer schécken",
    offerSent: "Offer geschéckt!",
    offerReceived: "Offer kritt",
    offerAccepted: "Offer ugeholl",
    offerDeclined: "Offer refuséiert",
    acceptOffer: "Akzeptéieren",
    declineOffer: "Refuséieren",
    cashOnly: "Nëmmen Baargeld",
    meetInPerson: "Perséinlech treffe fir ze tauschen",
    profile: "Profil",
    tapToEditProfile: "Dréckt fir Ären Profil ze änneren",
    settings: "Astellungen",
    language: "Sprooch",
    theme: "Thema",
    appearance: "Aussinn",
    dark: "Donkel",
    light: "Hell",
    systemDefault: "Systemvirstell",
    darkMode: "Donkelmoodus",
    lightMode: "Hellmoodus",
    notifications: "Notifikatiounen",
    privacyPolicy: "Dateschutzpolitik",
    termsOfService: "Notzungsbedingungen",
    helpSupport: "Hëllef & Support",
    savedItems: "Gespäichert",
    inviteFriends: "Frënn invitéieren",
    freeBoosts: "Gratis Boosts",
    boostListing: "Annonce boosten",
    adminPanel: "Admin-Panel",
    joinSello: "SELLO bäitrieden",
    joinSelloSub: "Mellt Iech un fir Artikelen ze verkafen, Favoriten ze späicheren a mat Keefer ze schreiwen.",
    verification: "Verifizéierung",
    verifiedBadge: "Verifizéierte Verkeefer",
    notVerified: "Net verifizéiert",
    pendingVerification: "Verifizéierung aussteend",
    getVerified: "Verifizéiert ginn",
    verificationRequired: "Verifizéierung néideg",
    youAreVerified: "Dir sidd verifizéiert ✓",
    underReview: "Gëtt iwwerpréift…",
    verifyToGetBadge: "Verifizéiert Iech fir de Verifizéierungsbadge ze kréien",
    verificationTitle: "Verkeefer Verifizéierung",
    verificationDesc: "Lued Ären Ausweis an e Selfie erop fir e verifizéierte Verkeefer op SELLO ze ginn. Nëmme fir Lëtzebuerger Awunner.",
    uploadID: "Ausweis eroplueden",
    takeSelfie: "Selfie maachen",
    verificationSubmitted: "Verifizéierung agereecht! Mir iwwerpréiwen Är Dokumenter.",
    verificationPending: "Är Verifizéierung gëtt iwwerpréift",
    verificationApproved: "Dir sidd e verifizéierte Verkeefer!",
    verificationRejected: "Verifizéierung refuséiert. Probéiert w.e.g. nochmal.",
    catElectronics: "Elektronik",
    catClothing: "Kleedung",
    catFurniture: "Meublen",
    catVehicles: "Gefier",
    catSports: "Sport",
    catBooks: "Bicher",
    catToys: "Spillsaach & Spiller",
    catGarden: "Gaart",
    catJewelry: "Bijoux",
    catArt: "Konscht",
    catMusic: "Musek",
    catBabyKids: "Kanner & Baby",
    catHealthBeauty: "Gesondheet & Schéinhéit",
    catPets: "Déieren",
    catOther: "Aner",
    luxembourgOnly: "Nëmme Lëtzebuerg",
    countryNote: "SELLO ass exklusiv fir Lëtzebuerg",
  },
};

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    AsyncStorage.getItem("sello_language").then((stored) => {
      if (stored && ["en", "fr", "de", "lb"].includes(stored)) {
        setLanguageState(stored as Language);
      }
    });
  }, []);

  const setLanguage = async (lang: Language) => {
    setLanguageState(lang);
    await AsyncStorage.setItem("sello_language", lang);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
