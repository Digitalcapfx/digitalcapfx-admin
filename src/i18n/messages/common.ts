import { defineMessages } from '../define';

const STATUS_FR: Record<string, string> = {
  pending: 'en attente', submitted: 'soumis', in_review: 'en revue', under_review: 'en revue',
  manual_review: 'revue manuelle', approved: 'approuvé', verified: 'vérifié', unverified: 'non vérifié',
  rejected: 'rejeté', failed: 'échoué', completed: 'terminé', confirmed: 'confirmé', processing: 'en cours',
  sent: 'envoyé', cancelled: 'annulé', canceled: 'annulé', expired: 'expiré', success: 'succès',
  active: 'actif', inactive: 'inactif', suspended: 'suspendu', invited: 'invité', none: 'aucun',
  not_started: 'non commencé', refunded: 'remboursé', reversed: 'contre-passé',
};

const STATUS_EN: Record<string, string> = {
  in_review: 'in review', under_review: 'under review', manual_review: 'manual review',
  not_started: 'not started',
};

function statusLabel(map: Record<string, string>, code: string): string {
  if (!code) return code;
  const key = String(code).trim().toLowerCase();
  return map[key] ?? String(code).replace(/_/g, ' ');
}

export const common = defineMessages({
  fr: {
    confirm: 'Confirmer',
    cancel: 'Annuler',
    close: 'Fermer',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    edit: 'Modifier',
    delete: 'Supprimer',
    retry: 'Réessayer',
    refresh: 'Actualiser',
    search: 'Rechercher',
    loading: 'Chargement…',
    previous: 'Précédent',
    next: 'Suivant',
    all: 'Tous',
    yes: 'Oui',
    no: 'Non',
    none: 'Aucun',
    enabled: 'Activé',
    disabled: 'Désactivé',
    active: 'Actif',
    inactive: 'Inactif',
    unknown: 'Inconnu',
    notAvailable: 'N/D',
    page: (page: number, total: number) => `Page ${page} sur ${total}`,
    language: 'Langue',
    unexpectedError: 'Une erreur inattendue est survenue.',
    /** Translates a status code returned by the API; unknown codes are shown as-is. */
    status: (code: string) => statusLabel(STATUS_FR, code),
  },
  en: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    close: 'Close',
    save: 'Save',
    saving: 'Saving…',
    edit: 'Edit',
    delete: 'Delete',
    retry: 'Retry',
    refresh: 'Refresh',
    search: 'Search',
    loading: 'Loading…',
    previous: 'Previous',
    next: 'Next',
    all: 'All',
    yes: 'Yes',
    no: 'No',
    none: 'None',
    enabled: 'Enabled',
    disabled: 'Disabled',
    active: 'Active',
    inactive: 'Inactive',
    unknown: 'Unknown',
    notAvailable: 'N/A',
    page: (page: number, total: number) => `Page ${page} of ${total}`,
    language: 'Language',
    unexpectedError: 'An unexpected error occurred.',
    status: (code: string) => statusLabel(STATUS_EN, code),
  },
});
