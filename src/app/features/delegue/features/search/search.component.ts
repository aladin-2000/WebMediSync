import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../../shared/modal/modal.component';
import { MedecinService } from '../../../admin/services/medecin.service';
import { MedecinResponse, RegionOption, SpecialiteOption } from '../../../admin/models/medecin.model';
import { CreneauService } from '../../../medecin/services/creneau.service';
import { CreneauResponse } from '../../../medecin/models/disponibilite.models';
import { RendezVousService } from '../../services/rendezvous.service';
import { AuthService } from '../../../../core/services/auth.service';
import { DAYS_LABELS_LONG } from '../../../medecin/shared/date-labels.constants';
import { TimeInputComponent } from '../../../../shared/time-input/time-input.component';
import { DemandeRdvModalComponent, MedecinCible } from '../../shared/demande-rdv-modal/demande-rdv-modal.component';
import { DemandeCardComponent } from '../../shared/demande-card/demande-card.component';
import { DemandeRdvService } from '../../../../core/services/demande-rdv.service';
import { DemandeRdv } from '../../models/demande-rdv.model';

/**
 * Onglets de la recherche :
 * - 'reserver-rdv' : le délégué choisit un créneau déjà publié par le médecin (RDV confirmé immédiatement).
 * - 'demander-rdv' : le délégué envoie une demande, le médecin fixe lui-même la date et l'heure.
 */
export type ModeRdv = 'reserver-rdv' | 'demander-rdv';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, TimeInputComponent, DemandeRdvModalComponent, DemandeCardComponent],
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.css'],
})
export class SearchComponent implements OnInit {
  readonly todayISO = new Date().toISOString().split('T')[0];

  /** Onglet ouvert à l'arrivée sur la page (ex. 'demander-rdv' depuis « Mes demandes »). */
  @Input() modeRdvInitial: ModeRdv = 'reserver-rdv';

  /** Onglet actif. */
  modeRdv: ModeRdv = 'reserver-rdv';

  // Demande de rendez-vous
  showDemandeModal = false;
  medecinDemande: MedecinCible | null = null;

  // Onglet « Demander un RDV » : demandes du délégué auprès du médecin sélectionné
  demandesMedecin: DemandeRdv[] = [];
  isLoadingDemandes = false;
  demandesError = '';
  annulationEnCours: string | null = null;

  searchNom = '';
  searchRegionId = '';
  searchDateDebut = this.todayISO;
  searchDateFin = this.todayISO;
  searchDate = this.todayISO;

  searchHeureDebut = '08:00';
  searchHeureFin = '17:00';

  specialites: SpecialiteOption[] = [];
  searchSpecialites: string[] = [];
  showSpecialiteDropdown = false;

  regions: RegionOption[] = [];

  doctors: MedecinResponse[] = [];
  isSearching = false;
  searchError = '';
  hasSearched = false;

  selectedDoctor: MedecinResponse | null = null;
  creneaux: CreneauResponse[] = [];
  isLoadingCreneaux = false;
  creneauxError = '';

  selectedCreneau: CreneauResponse | null = null;
  showConfirmModal = false;
  isReserving = false;
  reserveError = '';
  showSuccessModal = false;

  constructor(
    private medecinService: MedecinService,
    private creneauService: CreneauService,
    private rendezVousService: RendezVousService,
    private authService: AuthService,
    private demandeService: DemandeRdvService
  ) {
    this.medecinService.getSpecialites().subscribe({
      next: (response) => {
        if (response.success) {
          this.specialites = response.data;
        }
      },
    });
    this.medecinService.getRegions().subscribe({
      next: (response) => {
        if (response.success) {
          this.regions = response.data;
        }
      },
    });
  }

  ngOnInit(): void {
    this.modeRdv = this.modeRdvInitial;
    this.rechercher();
  }

  toggleSpecialite(valeur: string): void {
    const index = this.searchSpecialites.indexOf(valeur);
    if (index === -1) {
      this.searchSpecialites.push(valeur);
    } else {
      this.searchSpecialites.splice(index, 1);
    }
  }

  specialiteLibelle(valeur: string): string {
    return this.specialites.find((s) => s.valeur === valeur)?.libelle ?? valeur;
  }

  get specialitesLabel(): string {
    if (this.searchSpecialites.length === 0) {
      return 'Toutes les spécialités';
    }
    if (this.searchSpecialites.length === 1) {
      return this.specialiteLibelle(this.searchSpecialites[0]);
    }
    return `${this.searchSpecialites.length} spécialités sélectionnées`;
  }

  rechercher(): void {
    this.searchError = '';
    this.isSearching = true;
    this.hasSearched = true;
    this.showSpecialiteDropdown = false;
    const requete = this.modeRdv === 'demander-rdv'
      ? this.medecinService.rechercherDemanderRdv({
          nom: this.searchNom || undefined,
          specialites: this.searchSpecialites.length > 0 ? this.searchSpecialites : undefined,
          regionId: this.searchRegionId || undefined,
        })
      : this.medecinService.rechercherReserverRdv({
      searchDateDebut: this.searchDateDebut,
      searchDateFin: this.searchDateFin,
      nom: this.searchNom || undefined,
      specialites: this.searchSpecialites.length > 0 ? this.searchSpecialites : undefined,
      regionId: this.searchRegionId || undefined,
      heureDebut: this.searchHeureDebut ? `${this.searchHeureDebut}:00` : undefined,
      heureFin: this.searchHeureFin ? `${this.searchHeureFin}:00` : undefined,
    });
    requete.subscribe({
      next: (response) => {
        this.isSearching = false;
        if (response.success) {
          this.doctors = response.data;
        } else {
          this.doctors = [];
          this.searchError = response.message;
        }
      },
      error: (err) => {
        this.isSearching = false;
        this.doctors = [];
        this.searchError = err?.error?.message ?? 'Erreur lors de la recherche des médecins.';
      },
    });
  }

  changerModeRdv(mode: ModeRdv): void {
    if (this.modeRdv !== mode) {
      this.modeRdv = mode;
      this.rechercher();
    }
  }

  ouvrirDemande(doctor: MedecinResponse, event?: Event): void {
    event?.stopPropagation();
    this.medecinDemande = {
      id: doctor.id,
      nom: doctor.nom,
      prenom: doctor.prenom,
      specialiteLibelle: this.specialiteLibelle(doctor.specialite),
    };
    this.showDemandeModal = true;
  }

  fermerDemande(): void {
    this.showDemandeModal = false;
  }

  /** Nouvelle demande envoyée depuis la popup : ajoutée en tête de la liste du médecin affiché. */
  onDemandeEnvoyee(demande: DemandeRdv): void {
    if (this.selectedDoctor && demande.medecinId === this.selectedDoctor.id) {
      this.demandesMedecin = [demande, ...this.demandesMedecin];
    }
  }

  /** Une demande est déjà en attente auprès du médecin affiché. */
  get demandeEnAttente(): boolean {
    return this.demandesMedecin.some((d) => d.statut === 'EN_ATTENTE');
  }

  chargerDemandesMedecin(doctor: MedecinResponse): void {
    this.demandesMedecin = [];
    this.demandesError = '';
    this.isLoadingDemandes = true;
    this.demandeService.mesDemandes().subscribe({
      next: (res) => {
        this.isLoadingDemandes = false;
        if (res.success) {
          this.demandesMedecin = res.data
            .filter((d) => d.medecinId === doctor.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        } else {
          this.demandesError = res.message;
        }
      },
      error: (err) => {
        this.isLoadingDemandes = false;
        this.demandesError = err?.error?.message ?? 'Impossible de charger vos demandes.';
      },
    });
  }

  annulerDemande(d: DemandeRdv): void {
    if (!confirm(`Retirer votre demande de rendez-vous auprès du Dr ${d.medecinPrenom} ${d.medecinNom} ?`)) {
      return;
    }
    this.annulationEnCours = d.id;
    this.demandeService.annuler(d.id).subscribe({
      next: (res) => {
        this.annulationEnCours = null;
        if (res.success) {
          this.demandesMedecin = this.demandesMedecin.map((x) => (x.id === res.data.id ? res.data : x));
        } else {
          this.demandesError = res.message;
        }
      },
      error: (err) => {
        this.annulationEnCours = null;
        this.demandesError = err?.error?.message ?? "Erreur lors de l'annulation.";
      },
    });
  }

  rafraichir(): void {
    this.rechercher();
    if (this.selectedDoctor) {
      this.selectDoctor(this.selectedDoctor);
    }
  }

  get datesEntreDebutFin(): string[]  {
    const datesEntreDebutFin: string[] = [];
    const dateDebut = new Date(this.searchDateDebut);
    const dateFin = new Date(this.searchDateFin);
    while (dateDebut <= dateFin) {
      datesEntreDebutFin.push(dateDebut.toISOString().split('T')[0] );
      dateDebut.setDate(dateDebut.getDate() + 1);
    }
    return datesEntreDebutFin;
  }

  getCreneauxPourDate(date: string): CreneauResponse[] {
  return this.creneaux.filter(slot => slot.date === date);
}

  selectDoctor(doctor: MedecinResponse): void {
    this.selectedDoctor = doctor;
    // Onglet « Demander un RDV » : on affiche les demandes du délégué, pas les créneaux
    if (this.modeRdv === 'demander-rdv') {
      this.chargerDemandesMedecin(doctor);
      return;
    }
    this.creneaux = [];
    this.creneauxError = '';
    this.isLoadingCreneaux = true;

    this.creneauService.getPeriode(doctor.id, this.searchDateDebut, this.searchDateFin).subscribe({
      next: (response) => {
        this.isLoadingCreneaux = false;
        if (response.success) {
          this.creneaux = response.data
            .filter((c) => c.statut === 'DISPONIBLE')
            .sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
        } else {
          this.creneauxError = response.message;
        }
      },
      error: (err) => {
        this.isLoadingCreneaux = false;
        this.creneauxError = err?.error?.message ?? 'Erreur lors du chargement des créneaux.';
      },
    });
  }

  closeDoctor(): void {
    this.selectedDoctor = null;
    this.creneaux = [];
    this.creneauxError = '';
    this.demandesMedecin = [];
    this.demandesError = '';
  }

  selectCreneau(creneau: CreneauResponse): void {
    this.selectedCreneau = creneau;
    this.reserveError = '';
    this.showConfirmModal = true;
  }

  annulerConfirmation(): void {
    this.showConfirmModal = false;
    this.selectedCreneau = null;
  }

  confirmerReservation(): void {
    const doctor = this.selectedDoctor;
    const creneau = this.selectedCreneau;
    const delegueId = this.authService.getDelegueId();

    if (!doctor || !creneau || !delegueId) {
      this.reserveError = 'Profil délégué introuvable.';
      return;
    }

    this.isReserving = true;
    this.reserveError = '';
    this.rendezVousService.reserver({
      creneauId: creneau.id,
      delegueId,
      medecinId: doctor.id,
    }).subscribe({
      next: (response) => {
        this.isReserving = false;
        if (!response.success) {
          this.reserveError = response.message;
          return;
        }
        this.creneaux = this.creneaux.filter((c) => c.id !== creneau.id);
        this.showConfirmModal = false;
        this.showSuccessModal = true;
      },
      error: (err) => {
        this.isReserving = false;
        this.reserveError = err?.error?.message ?? 'Erreur lors de la réservation.';
      },
    });
  }

  fermerSucces(): void {
    this.showSuccessModal = false;
    this.selectedCreneau = null;
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr + 'T00:00:00');
    const day = DAYS_LABELS_LONG[date.getDay()];
    const num = date.getDate();
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
    const month = months[date.getMonth()];
    return `${day} ${num} ${month}`;
  }

  formatHeure(heure: string): string {
    return heure.slice(0, 5);
  }

  private readonly avatarPalette = [
    'linear-gradient(135deg, #4dabf7, #1971c2)',
    'linear-gradient(135deg, #63e6be, #12b886)',
    'linear-gradient(135deg, #da77f2, #9c36b5)',
    'linear-gradient(135deg, #ffa8a8, #e03131)',
    'linear-gradient(135deg, #ffd43b, #f08c00)',
    'linear-gradient(135deg, #66d9e8, #0c8599)',
    'linear-gradient(135deg, #b197fc, #7048e8)',
    'linear-gradient(135deg, #ff8787, #e8590c)',
  ];

  avatarGradient(doctor: MedecinResponse): string {
    const hash = [...doctor.id].reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return this.avatarPalette[hash % this.avatarPalette.length];
  }

  initials(doctor: MedecinResponse): string {
    return `${doctor.prenom?.[0] ?? ''}${doctor.nom?.[0] ?? ''}`.toUpperCase();
  }
}
