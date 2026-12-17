/** Demandes de rendez-vous (miroir de DemandeRendezVousResponse côté backend). */
export type StatutDemande = 'EN_ATTENTE' | 'ACCEPTEE' | 'REFUSEE' | 'ANNULEE';
export type PreferenceMoment = 'MATIN' | 'APRES_MIDI' | 'INDIFFERENT';

export interface DemandeRdv {
  id: string;
  statut: StatutDemande;
  message: string | null;
  dateSouhaiteeDebut: string | null;
  dateSouhaiteeFin: string | null;
  preferenceMoment: PreferenceMoment | null;
  preferenceMomentLibelle: string | null;
  motifRefus: string | null;
  createdAt: string;
  traiteeAt: string | null;
  // Délégué
  delegueId: string;
  delegueNom: string;
  deleguePrenom: string;
  delegueTelephone: string | null;
  laboratoireNom: string | null;
  // Médecin
  medecinId: string;
  medecinNom: string;
  medecinPrenom: string;
  medecinSpecialite: string | null;
  // Rendez-vous fixé (si ACCEPTEE)
  rendezVousId: string | null;
  creneauId: string | null;
  dateRendezVous: string | null;
  heureDebut: string | null;
  heureFin: string | null;
}

export interface CreerDemandeRequest {
  medecinId: string;
  message?: string;
  dateSouhaiteeDebut?: string;
  dateSouhaiteeFin?: string;
  preferenceMoment?: PreferenceMoment;
}

/** Date + heure du RDV : un créneau libre existant à ce moment est réutilisé, sinon il est créé. */
export interface AccepterDemandeRequest {
  date: string;
  heureDebut: string;
}

export const STATUT_DEMANDE_LIBELLES: Record<StatutDemande, string> = {
  EN_ATTENTE: 'En attente',
  ACCEPTEE: 'Acceptée',
  REFUSEE: 'Refusée',
  ANNULEE: 'Annulée',
};

export const PREFERENCE_MOMENT_OPTIONS: { valeur: PreferenceMoment; libelle: string }[] = [
  { valeur: 'INDIFFERENT', libelle: 'Indifférent' },
  { valeur: 'MATIN', libelle: 'Matin' },
  { valeur: 'APRES_MIDI', libelle: 'Après-midi' },
];

/** Longueur max du message (identique au backend). */
export const DEMANDE_MESSAGE_MAX = 1000;
