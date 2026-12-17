import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../shared/modal/modal.component';
import { TimeInputComponent } from '../../../shared/time-input/time-input.component';
import { DemandeRdvService } from '../../../core/services/demande-rdv.service';
import { DAYS_LABELS_LONG, MONTHS } from '../shared/date-labels.constants';
import { DemandeRdv, STATUT_DEMANDE_LIBELLES } from '../../delegue/models/demande-rdv.model';

type Onglet = 'EN_ATTENTE' | 'TRAITEES';

function isoLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Médecin : demandes de rendez-vous reçues — fixer un créneau ou refuser. */
@Component({
  selector: 'app-medecin-demandes',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, TimeInputComponent],
  templateUrl: './demandes.component.html',
  styleUrls: ['./demandes.component.css'],
})
export class DemandesComponent implements OnInit {
  /** Remonte le nouveau nombre de demandes en attente (badge de la sidebar). */
  @Output() enAttenteChange = new EventEmitter<number>();
  /** Ouvre une autre vue (ex. « creneaux » après acceptation). */
  @Output() navigateTo = new EventEmitter<string>();

  readonly statutLibelles = STATUT_DEMANDE_LIBELLES;
  readonly todayISO = isoLocal(new Date());

  demandes: DemandeRdv[] = [];
  onglet: Onglet = 'EN_ATTENTE';
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  // ── Popup « Fixer un créneau » ──
  demandeActive: DemandeRdv | null = null;
  showFixer = false;
  nouvelleDate = '';
  nouvelleHeure = '09:00';
  fixerError = '';
  isSaving = false;

  // ── Popup « Refuser » ──
  showRefuser = false;
  motifRefus = '';
  refuserError = '';

  constructor(private demandeService: DemandeRdvService) {}

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.demandeService.recues().subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success) {
          this.demandes = res.data;
          this.emettreCompteur();
        } else {
          this.errorMessage = res.message;
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err?.error?.message ?? 'Impossible de charger les demandes.';
      },
    });
  }

  get enAttente(): DemandeRdv[] {
    // Les plus anciennes d'abord : à traiter en priorité
    return this.demandes
      .filter((d) => d.statut === 'EN_ATTENTE')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  get traitees(): DemandeRdv[] {
    return this.demandes
      .filter((d) => d.statut !== 'EN_ATTENTE')
      .sort((a, b) => (b.traiteeAt ?? b.createdAt).localeCompare(a.traiteeAt ?? a.createdAt));
  }

  get demandesAffichees(): DemandeRdv[] {
    return this.onglet === 'EN_ATTENTE' ? this.enAttente : this.traitees;
  }

  // ───────────── Fixer un créneau ─────────────

  ouvrirFixer(d: DemandeRdv): void {
    this.demandeActive = d;
    this.fixerError = '';
    this.nouvelleDate = this.premierJourOuvre(d.dateSouhaiteeDebut ?? this.todayISO);
    this.nouvelleHeure = d.preferenceMoment === 'APRES_MIDI' ? '14:00' : '09:00';
    this.showFixer = true;
  }

  fermerFixer(): void {
    this.showFixer = false;
    this.demandeActive = null;
  }

  get heureFinNouveau(): string {
    if (!/^\d{2}:\d{2}$/.test(this.nouvelleHeure)) return '';
    const [h, m] = this.nouvelleHeure.split(':').map(Number);
    const total = h * 60 + m + 15;
    return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }

  get nouvelleDateWeekend(): boolean {
    if (!this.nouvelleDate) return false;
    const jour = new Date(this.nouvelleDate + 'T00:00:00').getDay();
    return jour === 0 || jour === 6;
  }

  confirmerFixer(): void {
    const d = this.demandeActive;
    if (!d) return;
    this.fixerError = '';

    if (!this.nouvelleDate || !/^\d{2}:\d{2}$/.test(this.nouvelleHeure)) {
      this.fixerError = 'Indiquez la date et l\'heure de début du rendez-vous.';
      return;
    }
    if (this.nouvelleDateWeekend) {
      this.fixerError = 'Impossible de fixer un rendez-vous le samedi ou le dimanche.';
      return;
    }
    if (new Date(`${this.nouvelleDate}T${this.nouvelleHeure}`) <= new Date()) {
      this.fixerError = 'Cette date et cette heure sont déjà passées.';
      return;
    }
    const body = { date: this.nouvelleDate, heureDebut: this.nouvelleHeure };

    this.isSaving = true;
    this.demandeService.accepter(d.id, body).subscribe({
      next: (res) => {
        this.isSaving = false;
        if (res.success) {
          this.remplacer(res.data);
          this.showFixer = false;
          this.afficherSucces(
            `Rendez-vous fixé avec ${res.data.deleguePrenom} ${res.data.delegueNom} le `
            + `${this.formatDate(res.data.dateRendezVous ?? '')} à ${this.heure(res.data.heureDebut)}.`);
        } else {
          this.fixerError = res.message;
        }
      },
      error: (err) => {
        this.isSaving = false;
        // Message clair du backend (délégué déjà occupé, créneau pris, week-end…) ; la popup reste ouverte
        this.fixerError = err?.error?.message ?? 'Erreur lors de la fixation du créneau.';
      },
    });
  }

  // ───────────── Refuser ─────────────

  ouvrirRefuser(d: DemandeRdv): void {
    this.demandeActive = d;
    this.motifRefus = '';
    this.refuserError = '';
    this.showRefuser = true;
  }

  fermerRefuser(): void {
    this.showRefuser = false;
    this.demandeActive = null;
  }

  confirmerRefuser(): void {
    const d = this.demandeActive;
    if (!d) return;
    this.isSaving = true;
    this.refuserError = '';
    this.demandeService.refuser(d.id, this.motifRefus.trim() || undefined).subscribe({
      next: (res) => {
        this.isSaving = false;
        if (res.success) {
          this.remplacer(res.data);
          this.showRefuser = false;
          this.afficherSucces('Demande refusée. Le délégué a été prévenu.');
        } else {
          this.refuserError = res.message;
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.refuserError = err?.error?.message ?? 'Erreur lors du refus.';
      },
    });
  }

  // ───────────── Utilitaires ─────────────

  private remplacer(maj: DemandeRdv): void {
    this.demandes = this.demandes.map((x) => (x.id === maj.id ? maj : x));
    this.emettreCompteur();
  }

  private emettreCompteur(): void {
    this.enAttenteChange.emit(this.demandes.filter((d) => d.statut === 'EN_ATTENTE').length);
  }

  private afficherSucces(message: string): void {
    this.successMessage = message;
    setTimeout(() => (this.successMessage = ''), 6000);
  }

  /** Premier jour ouvré (lun-ven) à partir d'une date ISO, jamais dans le passé. */
  private premierJourOuvre(iso: string): string {
    const d = new Date((iso < this.todayISO ? this.todayISO : iso) + 'T00:00:00');
    while (d.getDay() === 0 || d.getDay() === 6) {
      d.setDate(d.getDate() + 1);
    }
    return isoLocal(d);
  }

  formatDate(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return `${DAYS_LABELS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].toLowerCase()}`;
  }

  heure(h: string | null): string {
    return (h ?? '').slice(0, 5);
  }

  /**
   * Phrase claire pour le médecin : quand le délégué souhaite son rendez-vous
   * (période et moment de la journée), ou qu'il n'a pas de préférence.
   */
  preferenceTexte(d: DemandeRdv): string {
    const f = (iso: string) => iso.split('-').reverse().join('/');
    const moment = d.preferenceMoment === 'MATIN' ? 'le matin'
      : d.preferenceMoment === 'APRES_MIDI' ? "l'après-midi" : '';

    let dates = '';
    if (d.dateSouhaiteeDebut && d.dateSouhaiteeFin) {
      dates = `entre le ${f(d.dateSouhaiteeDebut)} et le ${f(d.dateSouhaiteeFin)}`;
    } else if (d.dateSouhaiteeDebut) {
      dates = `à partir du ${f(d.dateSouhaiteeDebut)}`;
    } else if (d.dateSouhaiteeFin) {
      dates = `avant le ${f(d.dateSouhaiteeFin)}`;
    }

    if (dates && moment) return `Le délégué est disponible ${dates}, de préférence ${moment}.`;
    if (dates) return `Le délégué est disponible ${dates}, à n'importe quel moment de la journée.`;
    if (moment) return `Le délégué n'a pas indiqué de dates, mais préfère un rendez-vous ${moment}.`;
    return "Le délégué n'a indiqué aucune préférence : vous choisissez librement la date et l'heure.";
  }

  classeStatut(s: string): string {
    return s.toLowerCase().replace('_', '-');
  }
}
