/**
 * [INPUT]: depends on Locale from ./options.
 * [OUTPUT]: translate(locale) → t(key, vars?); Key type; dateFmt/timeFmt/relative helpers;
 *           actionLabel() (plain names for permission actions).
 * [POS]: the only source of interface copy in apps/admin (EN + FR). Content fields (event text)
 *        stay bilingual in data; this file covers chrome, labels and statuses only.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import type { Locale } from "./options";

const D = {
    workspace: ["Workspace", "Espace"],
    dashboard: ["Dashboard", "Tableau de bord"],
    events: ["Events", "Événements"],
    eventPermission: ["Event permission", "Autorisations"],
    youCan: ["What you can do", "Ce que vous pouvez faire"],
    resources: ["Resources", "Ressources"],
    team: ["Team", "Équipe"],
    settings: ["Settings", "Paramètres"],
    back: ["Back", "Retour"],
    search: ["Search", "Rechercher"],
    jump: ["Search or jump to…", "Rechercher ou aller à…"],
    new: ["New", "Nouveau"],
    save: ["Save", "Enregistrer"],
    cancel: ["Cancel", "Annuler"],
    delete: ["Delete", "Supprimer"],
    edit: ["Edit", "Modifier"],
    approve: ["Approve", "Approuver"],
    reject: ["Reject", "Refuser"],
    comment: ["Comment", "Commenter"],
    withdraw: ["Withdraw", "Retirer"],
    close: ["Close", "Fermer"],
    all: ["All", "Tous"],
    add: ["Add", "Ajouter"],
    remove: ["Remove", "Retirer"],
    reset: ["Reset", "Réinitialiser"],
    customize: ["Customize", "Personnaliser"],
    done: ["Done", "Terminé"],
    signOut: ["Sign out", "Se déconnecter"],
    switchAccount: ["Switch account", "Changer de compte"],
    language: ["Language", "Langue"],
    theme: ["Theme", "Thème"],
    light: ["Light", "Clair"],
    dark: ["Dark", "Sombre"],
    exportCsv: ["Export CSV", "Exporter CSV"],
    discard: ["Discard changes", "Abandonner"],
    keepEditing: ["Keep editing", "Continuer"],
    leaveTitle: ["Leave without saving?", "Quitter sans enregistrer ?"],
    unsaved: ["Unsaved changes", "Modifications non enregistrées"],
    optional: ["Optional", "Facultatif"],
    required: ["Required", "Obligatoire"],
    viewAll: ["View all", "Tout voir"],
    none: ["Nothing here", "Rien ici"],
    noMatch: ["No matches", "Aucun résultat"],
    clearFilters: ["Clear filters", "Effacer les filtres"],
    results: ["{n} results", "{n} résultats"],
    // statuses
    pending: ["Pending", "En attente"],
    approved: ["Approved", "Approuvé"],
    rejected: ["Rejected", "Refusé"],
    draft: ["Draft", "Brouillon"],
    ready: ["Ready", "Prêt"],
    scheduled: ["Scheduled", "Planifié"],
    live: ["Live", "En ligne"],
    completed: ["Completed", "Terminé"],
    cancelled: ["Cancelled", "Annulé"],
    registered: ["Registered", "Inscrit"],
    waitlisted: ["Waitlist", "Liste d’attente"],
    checkedIn: ["Checked in", "Présent"],
    // events
    newEvent: ["New event", "Nouvel événement"],
    details: ["Details", "Détails"],
    registrations: ["Registrations", "Inscriptions"],
    schedule: ["Schedule", "Publication"],
    activity: ["Activity", "Activité"],
    upcoming: ["Upcoming", "À venir"],
    past: ["Past", "Passés"],
    when: ["When", "Quand"],
    start: ["Start", "Début"],
    end: ["End", "Fin"],
    type: ["Type", "Type"],
    location: ["Location", "Lieu"],
    capacity: ["Capacity", "Capacité"],
    title: ["Title", "Titre"],
    description: ["Description", "Description"],
    imageAlt: ["Image alt text", "Texte alternatif"],
    image: ["Image URL", "URL de l’image"],
    detailsUrl: ["Details URL", "URL des détails"],
    registrationUrl: ["Registration URL", "URL d’inscription"],
    english: ["English", "Anglais"],
    french: ["French", "Français"],
    content: ["Content", "Contenu"],
    links: ["Links", "Liens"],
    goLive: ["Go-live", "Mise en ligne"],
    goLiveAt: ["Announce at", "Annoncer le"],
    announceNow: ["Announce now", "Annoncer maintenant"],
    cancelAnnouncement: ["Cancel announcement", "Annuler l’annonce"],
    announcingIn: ["Announcing in {t}", "Annonce dans {t}"],
    channels: ["Channels", "Canaux"],
    website: ["Website", "Site web"],
    discord: ["Discord", "Discord"],
    cancelEvent: ["Cancel event", "Annuler l’événement"],
    restoreEvent: ["Restore event", "Rétablir l’événement"],
    attendee: ["Attendee", "Participant"],
    program: ["Program", "Programme"],
    status: ["Status", "Statut"],
    registeredAt: ["Registered", "Inscrit le"],
    cancelledAt: ["Cancelled", "Annulé le"],
    checkIn: ["Check in", "Présence"],
    fill: ["{a} / {b} seats", "{a} / {b} places"],
    submitRequest: ["Submit for review", "Soumettre pour examen"],
    saveDraft: ["Save draft", "Enregistrer le brouillon"],
    draftSaved: ["Draft saved", "Brouillon enregistré"],
    newRequest: ["New request", "Nouvelle demande"],
    history: ["History", "Historique"],
    editRequest: ["Edit request", "Modifier la demande"],
    reviewRequest: ["Review request", "Examiner la demande"],
    needsCodirector: [
        "Needs co-director · you can’t decide your own request",
        "Codirection requise · vous ne pouvez pas traiter votre propre demande",
    ],
    conflictBanner: [
        "The record changed after this request was sent.",
        "La fiche a changé depuis l’envoi.",
    ],
    conflictToast: ["Conflict · stays pending", "Conflit · reste en attente"],
    liveToast: ["Approved · live", "Approuvé · en ligne"],
    syncFailed: ["Approved · Discord sync failed", "Approuvé · échec Discord"],
    synced: ["Synced to Discord", "Synchronisé avec Discord"],
    retry: ["Retry", "Réessayer"],
    syncDiscord: ["Sync to Discord", "Synchroniser avec Discord"],
    noteToRequester: ["Note to requester", "Note au demandeur"],
    reviewerNote: ["Reviewer’s note", "Note de l’examinateur"],
    rejectTitle: ["Reject this request?", "Refuser cette demande ?"],
    approveTitle: ["Approve this request?", "Approuver cette demande ?"],
    discardTitle: ["Discard changes?", "Abandonner les modifications ?"],
    discardBtn: ["Discard", "Abandonner"],
    nothingToSubmit: ["No changes to submit", "Aucune modification"],
    noRequests: ["No requests", "Aucune demande"],
    backToDraft: ["Moved back to Draft", "Revenu en brouillon"],
    publish: ["Publish", "Publier"],
    saveChanges: ["Save changes", "Enregistrer"],
    requestSent: ["Request sent to reviewers", "Demande envoyée"],
    applied: ["Saved", "Enregistré"],
    noAccess: ["No access", "Accès refusé"],
    workshop: ["Workshop", "Atelier"],
    networking: ["Networking", "Réseautage"],
    social: ["Social", "Social"],
    academic: ["Academic", "Académique"],
    editPending: ["Edit pending", "Modification en attente"],
    // permission
    requests: ["Requests", "Demandes"],
    profiles: ["Profiles", "Profils"],
    decided: ["Decided", "Traitées"],
    mine: ["Mine", "Les miennes"],
    requestedBy: ["Requested by {n}", "Demandé par {n}"],
    create: ["New", "Création"],
    update: ["Change", "Modification"],
    current: ["Current", "Actuel"],
    proposed: ["Proposed", "Proposé"],
    reason: ["Reason", "Raison"],
    reasonRequired: ["Add a reason to reject", "Ajoutez une raison"],
    writeComment: ["Write a comment…", "Écrire un commentaire…"],
    reviewedBy: ["{s} by {n}", "{s} par {n}"],
    noPending: ["No pending requests", "Aucune demande en attente"],
    // resources
    newResource: ["New resource", "Nouvelle ressource"],
    category: ["Category", "Catégorie"],
    course: ["Course", "Cours"],
    tier: ["Tier", "Niveau"],
    format: ["Format", "Format"],
    pricing: ["Pricing", "Prix"],
    languages: ["Languages", "Langues"],
    access: ["Accessibility", "Accessibilité"],
    source: ["Source URL", "URL source"],
    career: ["Career", "Carrière"],
    technical: ["Technical", "Technique"],
    video: ["Video", "Vidéo"],
    textbook: ["Textbook", "Manuel"],
    blog: ["Blog", "Blogue"],
    article: ["Article", "Article"],
    free: ["Free", "Gratuit"],
    freemium: ["Freemium", "Freemium"],
    paid: ["Paid", "Payant"],
    // team
    teams: ["Teams", "Équipes"],
    members: ["Members", "Membres"],
    newMember: ["New member", "Nouveau membre"],
    newTeam: ["New team", "Nouvelle équipe"],
    editTeam: ["Edit team", "Modifier l’équipe"],
    deleteTeam: ["Delete team", "Supprimer l’équipe"],
    name: ["Name", "Nom"],
    lead: ["Lead", "Responsable"],
    member: ["Member", "Membre"],
    role: ["Role", "Rôle"],
    publicTitle: ["Public title", "Titre public"],
    photo: ["Photo URL", "URL de la photo"],
    email: ["Email", "Courriel"],
    retire: ["Retire", "Retirer"],
    restore: ["Restore", "Rétablir"],
    retired: ["Retired", "Retirés"],
    active: ["Active", "Actifs"],
    teamName: ["Team name", "Nom de l’équipe"],
    nameFr: ["Name (French)", "Nom (français)"],
    descriptionFr: ["Description (French)", "Description (français)"],
    teamKeyHint: ["Key", "Clé"],
    // settings
    general: ["General", "Général"],
    permissions: ["Roles & permissions", "Rôles et permissions"],
    integrations: ["Integrations", "Intégrations"],
    audit: ["Audit log", "Journal"],
    data: ["Data", "Données"],
    grants: ["Extra permissions", "Permissions supplémentaires"],
    grant: ["Grant", "Accorder"],
    revoke: ["Revoke", "Révoquer"],
    defaults: ["Team defaults", "Par défaut"],
    connected: ["Connected", "Connecté"],
    disconnected: ["Not connected", "Non connecté"],
    connect: ["Connect", "Connecter"],
    disconnect: ["Disconnect", "Déconnecter"],
    syncEvents: ["Post approved events", "Publier les événements"],
    syncMembers: ["Sync member roles", "Synchroniser les rôles"],
    mirrorAudit: ["Mirror audit log", "Copier le journal"],
    announceChannel: ["Announcements channel", "Canal d’annonces"],
    auditChannel: ["Audit channel", "Canal du journal"],
    resetData: ["Reset sample data", "Réinitialiser les données"],
    exportJson: ["Export JSON", "Exporter JSON"],
    repo: ["Repository", "Dépôt"],
    sync: ["Sync", "Synchroniser"],
    syncing: ["Syncing…", "Synchronisation…"],
    lastSynced: ["Synced {t}", "Synchronisé {t}"],
    offline: ["Cached copy", "Copie en cache"],
    actor: ["Who", "Qui"],
    action: ["Action", "Action"],
    target: ["Target", "Cible"],
    time: ["Time", "Heure"],
    system: ["System", "Système"],
    // dashboard
    sinceLogin: ["Since you last signed in", "Depuis votre dernière connexion"],
    sinceLoginAt: ["Since {t}", "Depuis {t}"],
    noChanges: ["No changes", "Aucun changement"],
    kpis: ["Key numbers", "Chiffres clés"],
    kpiUpcoming: ["Upcoming events", "Événements à venir"],
    kpiRegs: ["Registrations (30 d)", "Inscriptions (30 j)"],
    kpiPending: ["Pending requests", "Demandes en attente"],
    kpiMembers: ["Active members", "Membres actifs"],
    reviewQueue: ["Review queue", "À examiner"],
    myRequests: ["My requests", "Mes demandes"],
    upcomingEvents: ["Upcoming events", "Événements à venir"],
    regsTrend: ["Registrations per week", "Inscriptions par semaine"],
    scheduledPosts: ["Announcement schedule", "Calendrier des annonces"],
    resourceMix: ["Resources by category", "Ressources par catégorie"],
    teamSize: ["Members per team", "Membres par équipe"],
    github: ["GitHub", "GitHub"],
    pullRequests: ["Pull requests", "Demandes de fusion"],
    commits: ["Commits", "Commits"],
    discordBot: ["Discord bot", "Bot Discord"],
    delivered: ["Delivered", "Livrés"],
    queued: ["Queued", "En file"],
    recentActivity: ["Recent activity", "Activité récente"],
    addWidget: ["Add widget", "Ajouter un widget"],
    small: ["S", "P"],
    medium: ["M", "M"],
    large: ["L", "G"],
    moveUp: ["Move up", "Monter"],
    moveDown: ["Move down", "Descendre"],
    table: ["Table", "Tableau"],
    chart: ["Chart", "Graphique"],
    week: ["Week of {d}", "Semaine du {d}"],
    // login
    signIn: ["Sign in", "Connexion"],
    continueDiscord: ["Continue with Discord", "Continuer avec Discord"],
    chooseAccount: ["Choose an account", "Choisir un compte"],
} as const;

export type Key = keyof typeof D;
export type T = (key: Key, vars?: Record<string, string | number>) => string;

export function translate(locale: Locale): T {
    const i = locale === "fr" ? 1 : 0;
    return (key, vars) => {
        let s: string = D[key]?.[i] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
        return s;
    };
}

/** Labels for option values that have a key of the same name. */
export function label(t: T, value: string): string {
    return value in D ? t(value as Key) : value.charAt(0).toUpperCase() + value.slice(1);
}

const tag = (l: Locale) => (l === "fr" ? "fr-CA" : "en-CA");
export const dateFmt = (iso: string | null, l: Locale) =>
    iso && Number.isFinite(Date.parse(iso))
        ? new Date(iso).toLocaleDateString(tag(l), {
              month: "short",
              day: "numeric",
              year: "numeric",
          })
        : "—";
export const timeFmt = (iso: string | null, l: Locale) =>
    iso && Number.isFinite(Date.parse(iso))
        ? new Date(iso).toLocaleTimeString(tag(l), { hour: "2-digit", minute: "2-digit" })
        : "—";
export const dateTimeFmt = (iso: string | null, l: Locale) =>
    iso ? `${dateFmt(iso, l)} · ${timeFmt(iso, l)}` : "—";

/** Plain-language names for permission actions: members never read raw codes like `event.propose`. */
const ACTION_LABEL: Record<string, [string, string]> = {
    "member.view": ["See the team", "Voir l’équipe"],
    "member.create": ["Add members", "Ajouter des membres"],
    "member.update": ["Edit any profile", "Modifier tout profil"],
    "member.retire": ["Retire members", "Retirer des membres"],
    "member.updateSelf": [
        "Request edits to my profile",
        "Demander des modifications de mon profil",
    ],
    "member.approve": ["Approve my team’s profile edits", "Approuver les profils de mon équipe"],
    "event.view": ["See events", "Voir les événements"],
    "event.create": ["Publish events", "Publier des événements"],
    "event.update": ["Edit events", "Modifier les événements"],
    "event.updateLocation": ["Change event location", "Changer le lieu"],
    "event.delete": ["Delete events", "Supprimer des événements"],
    "event.propose": ["Request new events", "Demander des événements"],
    "event.approve": ["Approve event requests", "Approuver les demandes d’événements"],
    "event.announce": ["Schedule announcements", "Planifier les annonces"],
    "registration.manage": ["Manage registrations", "Gérer les inscriptions"],
    "resource.view": ["See resources", "Voir les ressources"],
    "resource.create": ["Publish resources", "Publier des ressources"],
    "resource.update": ["Edit resources", "Modifier les ressources"],
    "resource.delete": ["Delete resources", "Supprimer des ressources"],
    "resource.propose": ["Request new resources", "Demander des ressources"],
    "resource.approve": ["Approve resource requests", "Approuver les ressources"],
    "permission.grant": ["Grant permissions", "Accorder des permissions"],
    "audit.view": ["Read the audit log", "Lire le journal d’audit"],
};
export const actionLabel = (action: string, l: Locale) =>
    ACTION_LABEL[action]?.[l === "fr" ? 1 : 0] ?? action;

export function relative(iso: string | null, l: Locale, now = Date.now()): string {
    if (!iso) return "—";
    const diff = (Date.parse(iso) - now) / 1000;
    const rtf = new Intl.RelativeTimeFormat(tag(l), { numeric: "auto" });
    const abs = Math.abs(diff);
    if (abs < 60) return rtf.format(0, "second"); // "now": the 5 s clock may lag a fresh write
    if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
    return rtf.format(Math.round(diff / 86400), "day");
}
