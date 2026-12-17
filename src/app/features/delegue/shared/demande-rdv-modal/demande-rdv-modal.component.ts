import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../../../medecin/shared/modal/modal.component';
import { DemandeRdvService } from '../../../../core/services/demande-rdv.service';
import {
  DEMANDE_MESSAGE_MAX,
  DemandeRdv,
  PREFERENCE_MOMENT_OPTIONS,
  PreferenceMoment,
} from '../../models/demande-rdv.model';

/** Médecin ciblé par la demande (sous-ensemble de MedecinResponse). */
export interface MedecinCible {
  id: string;
  nom: string;
  prenom: string;
  specialiteLibelle?: string | null;
}

/**
 * Popup « Demande de rendez-vous » : le délégué envoie une demande sans créneau,
 * avec un message et une période / un moment souhaités (tous facultatifs).
 */
@Component({
  selector: 'app-demande-rdv-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent],
  templateUrl: './demande-rdv-modal.component.html',
  styleUrls: ['./demande-rdv-modal.component.css'],
})
export class DemandeRdvModalComponent implements OnChanges {
  @Input() visible = false;
  @Input() medecin: MedecinCible | null = null;
  @Output() close = new EventEmitter<void>();
  /** Émis après un envoi réussi. */
  @Output() envoyee = new EventEmitter<DemandeRdv>();

  readonly todayISO = new Date().toISOString().split('T')[0];
  readonly messageMax = DEMANDE_MESSAGE_MAX;
  readonly preferences = PREFERENCE_MOMENT_OPTIONS;

  message = '';
  dateDebut = '';
  dateFin = '';
  preference: PreferenceMoment = 'INDIFFERENT';
  isSending = false;
  errorMessage = '';
  envoi: DemandeRdv | null = null;

  constructor(private demandeService: DemandeRdvService) {}

  ngOnChanges(changes: SimpleChanges): void {
    // Formulaire remis à zéro à chaque ouverture
    if (changes['visible'] && this.visible) {
      this.message = '';
      this.dateDebut = '';
      this.dateFin = '';
      this.preference = 'INDIFFERENT';
      this.errorMessage = '';
      this.envoi = null;
    }
  }

  envoyer(): void {
    if (!this.medecin) {
      return;
    }
    if (this.dateDebut && this.dateFin && this.dateFin < this.dateDebut) {
      this.errorMessage = 'La date de fin doit être après la date de début.';
      return;
    }
    this.isSending = true;
    this.errorMessage = '';
    this.demandeService.creer({
      medecinId: this.medecin.id,
      message: this.message.trim() || undefined,
      dateSouhaiteeDebut: this.dateDebut || undefined,
      dateSouhaiteeFin: this.dateFin || undefined,
      preferenceMoment: this.preference,
    }).subscribe({
      next: (res) => {
        this.isSending = false;
        if (res.success) {
          this.envoi = res.data;
          this.envoyee.emit(res.data);
        } else {
          this.errorMessage = res.message;
        }
      },
      error: (err) => {
        this.isSending = false;
        this.errorMessage = err?.error?.message ?? "Erreur lors de l'envoi de la demande.";
      },
    });
  }

  fermer(): void {
    this.close.emit();
  }
}
