import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DemandeRdvService } from '../../../../core/services/demande-rdv.service';
import { DemandeRdv, STATUT_DEMANDE_LIBELLES } from '../../models/demande-rdv.model';
import { DemandeCardComponent } from '../../shared/demande-card/demande-card.component';

type Onglet = 'EN_ATTENTE' | 'ACCEPTEE' | 'REFUSEE' | 'ANNULEE' | 'TOUTES';

/** Délégué : suivi de ses demandes de rendez-vous (sans créneau). */
@Component({
  selector: 'app-delegue-demandes',
  standalone: true,
  imports: [CommonModule, DemandeCardComponent],
  templateUrl: './demandes.component.html',
  styleUrls: ['./demandes.component.css'],
})
export class DemandesComponent implements OnInit {
  /** Pour ouvrir « Mon planning » ou la recherche depuis cette page. */
  @Output() navigateTo = new EventEmitter<string>();

  readonly onglets: { cle: Onglet; libelle: string }[] = [
    { cle: 'EN_ATTENTE', libelle: 'En attente' },
    { cle: 'ACCEPTEE', libelle: 'Acceptées' },
    { cle: 'REFUSEE', libelle: 'Refusées' },
    { cle: 'ANNULEE', libelle: 'Annulées' },
    { cle: 'TOUTES', libelle: 'Toutes' },
  ];
  readonly statutLibelles = STATUT_DEMANDE_LIBELLES;

  demandes: DemandeRdv[] = [];
  onglet: Onglet = 'EN_ATTENTE';
  isLoading = false;
  errorMessage = '';
  enCours: string | null = null;

  constructor(private demandeService: DemandeRdvService) {}

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.demandeService.mesDemandes().subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success) {
          this.demandes = res.data;
        } else {
          this.errorMessage = res.message;
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err?.error?.message ?? 'Impossible de charger vos demandes.';
      },
    });
  }

  compte(cle: Onglet): number {
    return cle === 'TOUTES' ? this.demandes.length : this.demandes.filter((d) => d.statut === cle).length;
  }

  /** Complément du message « Aucune demande … » selon l'onglet. */
  get libelleVide(): string {
    return this.onglet === 'TOUTES' ? '' : `« ${this.statutLibelles[this.onglet].toLowerCase()} »`;
  }

  get demandesAffichees(): DemandeRdv[] {
    return this.onglet === 'TOUTES' ? this.demandes : this.demandes.filter((d) => d.statut === this.onglet);
  }

  annuler(d: DemandeRdv): void {
    if (!confirm(`Retirer votre demande de rendez-vous auprès du Dr ${d.medecinPrenom} ${d.medecinNom} ?`)) {
      return;
    }
    this.enCours = d.id;
    this.demandeService.annuler(d.id).subscribe({
      next: (res) => {
        this.enCours = null;
        if (res.success) {
          this.remplacer(res.data);
        } else {
          this.errorMessage = res.message;
        }
      },
      error: (err) => {
        this.enCours = null;
        this.errorMessage = err?.error?.message ?? "Erreur lors de l'annulation.";
      },
    });
  }

  private remplacer(maj: DemandeRdv): void {
    this.demandes = this.demandes.map((d) => (d.id === maj.id ? maj : d));
  }
}
