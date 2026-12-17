import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DemandeRdv, STATUT_DEMANDE_LIBELLES, StatutDemande } from '../../models/demande-rdv.model';

/**
 * Carte d'une demande de rendez-vous du délégué : statut, RDV fixé ou motif de refus,
 * message, dates, et bouton d'annulation tant qu'elle est en attente.
 * Utilisée dans « Mes demandes » et dans la fiche d'un médecin (recherche).
 */
@Component({
  selector: 'app-demande-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './demande-card.component.html',
  styleUrls: ['./demande-card.component.css'],
})
export class DemandeCardComponent {
  @Input({ required: true }) demande!: DemandeRdv;
  /** Afficher le nom du médecin (inutile dans la fiche du médecin lui-même). */
  @Input() afficherMedecin = true;
  /** Annulation en cours pour cette demande. */
  @Input() enCours = false;

  @Output() annuler = new EventEmitter<DemandeRdv>();
  /** Lien « Voir mon planning » affiché seulement si un parent l'écoute. */
  @Output() voirPlanning = new EventEmitter<void>();

  readonly statutLibelles = STATUT_DEMANDE_LIBELLES;

  classeStatut(s: StatutDemande): string {
    return s.toLowerCase().replace('_', '-');
  }

  heure(h: string | null): string {
    return (h ?? '').slice(0, 5);
  }

  get periode(): string {
    const d = this.demande;
    const f = (iso: string) => iso.split('-').reverse().join('/');
    if (d.dateSouhaiteeDebut && d.dateSouhaiteeFin) return `du ${f(d.dateSouhaiteeDebut)} au ${f(d.dateSouhaiteeFin)}`;
    if (d.dateSouhaiteeDebut) return `à partir du ${f(d.dateSouhaiteeDebut)}`;
    if (d.dateSouhaiteeFin) return `avant le ${f(d.dateSouhaiteeFin)}`;
    return '';
  }
}
