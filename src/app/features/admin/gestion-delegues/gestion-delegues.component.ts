import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../../medecin/shared/modal/modal.component';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { DelegueService } from '../../delegue/services/delegue.service';
import { DelegueResponse } from '../../delegue/models/delegue.model';
import { LaboratoireService } from '../../../core/services/laboratoire.service';
import { LaboratoireResponse } from '../../../core/models/laboratoire.model';
import { PhoneMaskDirective } from '../../../shared/phone/phone-mask.directive';
import { PhonePipe } from '../../../shared/phone/phone.pipe';
import { phoneError } from '../../../shared/phone/phone.util';
import { PasswordStrengthComponent } from '../../../shared/password/password-strength.component';
import { passwordError } from '../../../shared/password/password-policy';

/** Mot de passe proposé par défaut à la création (modifiable par l'admin). */
const DEFAULT_PASSWORD = 'Medisync@2027';

/** Valeur spéciale du filtre laboratoire : délégués sans laboratoire rattaché. */
const SANS_LABORATOIRE = '__aucun__';

interface DelegueFormState {
  email: string;
  password: string;
  nom: string;
  prenom: string;
  telephone: string;
  telephone2: string;
  laboratoireId: string;
}

type SortKey = 'nom' | 'prenom' | 'email' | 'laboratoire' | 'telephone' | 'inscription' | 'statut';
type FiltreStatut = '' | 'actif' | 'inactif';

function normaliser(s: string | null | undefined): string {
  return (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

const EMPTY_FORM: DelegueFormState = {
  email: '',
  password: '',
  nom: '',
  prenom: '',
  telephone: '',
  telephone2: '',
  laboratoireId: '',
};

@Component({
  selector: 'app-gestion-delegues',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent, PaginationComponent, PhoneMaskDirective, PhonePipe, PasswordStrengthComponent],
  templateUrl: './gestion-delegues.component.html',
  styleUrls: ['./gestion-delegues.component.css', '../shared/admin-modal-form.css'],
})
export class GestionDeleguesComponent implements OnInit {
  delegues: DelegueResponse[] = [];
  laboratoires: LaboratoireResponse[] = [];
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  currentPage = 0;
  pageSize = 10;
  readonly pageSizeOptions = [10, 25, 50];

  // ── Recherche, filtres, tri ──
  readonly sansLaboratoire = SANS_LABORATOIRE;
  recherche = '';
  filtreLaboId = '';
  filtreStatut: FiltreStatut = '';
  sortKey: SortKey = 'nom';
  sortDir: 'asc' | 'desc' = 'asc';

  showModal = false;
  editingDelegue: DelegueResponse | null = null;
  form: DelegueFormState = { ...EMPTY_FORM };
  formError = '';
  isSaving = false;
  /** Délégué dont le statut actif est en cours de modification. */
  togglingId: string | null = null;
  /** Création : mot de passe affiché en clair par défaut pour que l'admin le voie bien. */
  showPassword = true;

  constructor(
    private delegueService: DelegueService,
    private laboratoireService: LaboratoireService
  ) {}

  ngOnInit(): void {
    this.loadDelegues();
    this.laboratoireService.getAll().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.laboratoires = [...response.data].sort((a, b) => a.nom.localeCompare(b.nom));
        }
      },
    });
  }

  loadDelegues(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.delegueService.getAll().subscribe({
      next: (response) => {
        this.isLoading = false;
        if (response.success && response.data) {
          this.delegues = response.data;
          this.currentPage = 0;
        }
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Impossible de charger la liste des délégués.';
      },
    });
  }

  // ── Recherche / filtres / tri ──

  get filtresActifs(): boolean {
    return !!(this.recherche.trim() || this.filtreLaboId || this.filtreStatut);
  }

  get deleguesFiltres(): DelegueResponse[] {
    const mots = normaliser(this.recherche).split(/\s+/).filter(Boolean);

    const liste = this.delegues.filter((d) => {
      if (this.filtreLaboId === SANS_LABORATOIRE) {
        if (d.laboratoireId) return false;
      } else if (this.filtreLaboId && d.laboratoireId !== this.filtreLaboId) {
        return false;
      }
      if (this.filtreStatut === 'actif' && !d.isActive) return false;
      if (this.filtreStatut === 'inactif' && d.isActive) return false;

      if (mots.length) {
        const texte = normaliser([
          d.nom, d.prenom, d.email, this.laboLibelle(d), d.telephone, d.telephone2,
        ].filter(Boolean).join(' '));
        if (!mots.every((mot) => texte.includes(mot))) return false;
      }
      return true;
    });

    const dir = this.sortDir === 'asc' ? 1 : -1;
    const cmp = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true });
    return liste.sort((a, b) => {
      const va = this.valeurTri(a);
      const vb = this.valeurTri(b);
      // Les valeurs vides restent toujours en fin de liste
      if (!va && vb) return 1;
      if (va && !vb) return -1;
      return (cmp(va, vb) * dir) || cmp(a.nom, b.nom) || cmp(a.prenom, b.prenom);
    });
  }

  private valeurTri(d: DelegueResponse): string {
    switch (this.sortKey) {
      case 'nom': return d.nom ?? '';
      case 'prenom': return d.prenom ?? '';
      case 'email': return d.email ?? '';
      case 'laboratoire': return this.laboLibelle(d);
      case 'telephone': return d.telephone ?? '';
      case 'inscription': return d.createdAt ?? '';
      case 'statut': return d.isActive ? 'Actif' : 'Inactif';
    }
  }

  get paginatedDelegues(): DelegueResponse[] {
    const start = this.currentPage * this.pageSize;
    return this.deleguesFiltres.slice(start, start + this.pageSize);
  }

  trierPar(key: SortKey): void {
    if (this.sortKey === key) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = key;
      this.sortDir = 'asc';
    }
    this.currentPage = 0;
  }

  ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey !== key) return 'none';
    return this.sortDir === 'asc' ? 'ascending' : 'descending';
  }

  onFiltresChange(): void {
    this.currentPage = 0;
  }

  reinitialiserFiltres(): void {
    this.recherche = '';
    this.filtreLaboId = '';
    this.filtreStatut = '';
    this.currentPage = 0;
  }

  onPageChange(page: number): void {
    this.currentPage = page;
  }

  onPageSizeChange(size: number): void {
    this.pageSize = size;
    this.currentPage = 0;
  }

  /** Laboratoire rattaché, sinon nom saisi par le délégué à l'inscription. */
  laboLibelle(d: DelegueResponse): string {
    if (d.laboratoireId) {
      return this.laboratoires.find((l) => l.id === d.laboratoireId)?.nom ?? '';
    }
    return d.laboName ?? '';
  }

  // ── Création / modification ──

  openAddModal(): void {
    this.editingDelegue = null;
    this.form = { ...EMPTY_FORM, password: DEFAULT_PASSWORD };
    this.showPassword = true;
    this.formError = '';
    this.showModal = true;
  }

  openEditModal(delegue: DelegueResponse): void {
    this.editingDelegue = delegue;
    this.form = {
      email: delegue.email ?? '',
      password: '',
      nom: delegue.nom,
      prenom: delegue.prenom,
      telephone: delegue.telephone ?? '',
      telephone2: delegue.telephone2 ?? '',
      laboratoireId: delegue.laboratoireId ?? '',
    };
    this.formError = '';
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  onSubmit(): void {
    const telError = phoneError(this.form.telephone, this.form.telephone2);
    if (telError) {
      this.formError = telError;
      return;
    }

    this.formError = '';

    if (!this.form.nom || !this.form.prenom || !this.form.laboratoireId) {
      this.formError = 'Nom, prénom et laboratoire sont obligatoires.';
      return;
    }

    this.form.email = this.form.email.trim();
    if (!this.form.email) {
      this.formError = "L'email est obligatoire.";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.form.email)) {
      this.formError = "L'adresse email est invalide.";
      return;
    }
    const pwdError = this.editingDelegue ? '' : passwordError(this.form.password);
    if (pwdError) {
      this.formError = pwdError;
      return;
    }

    if (this.editingDelegue) {
      this.updateDelegue(this.editingDelegue);
    } else {
      this.createDelegue();
    }
  }

  private createDelegue(): void {
    this.isSaving = true;
    this.delegueService.adminCreer({
      email: this.form.email,
      password: this.form.password,
      nom: this.form.nom.trim(),
      prenom: this.form.prenom.trim(),
      telephone: this.form.telephone.trim() || undefined,
      telephone2: this.form.telephone2.trim() || undefined,
      laboratoireId: this.form.laboratoireId,
    }).subscribe({
      next: (response) => {
        this.isSaving = false;
        if (response.success && response.data) {
          this.delegues.push(response.data);
          this.showModal = false;
          this.afficherSucces(`Le compte de ${response.data.prenom} ${response.data.nom} a été créé avec succès.`);
        } else {
          this.formError = response.message;
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.formError = err?.error?.message ?? 'Erreur lors de la création.';
      },
    });
  }

  private updateDelegue(delegue: DelegueResponse): void {
    this.isSaving = true;
    this.delegueService.adminUpdate(delegue.id, {
      userId: delegue.userId,
      email: this.form.email !== delegue.email ? this.form.email : undefined,
      nom: this.form.nom.trim(),
      prenom: this.form.prenom.trim(),
      telephone: this.form.telephone.trim() || undefined,
      // '' envoyé explicitement pour permettre d'effacer ce champ facultatif
      telephone2: this.form.telephone2.trim(),
      laboratoireId: this.form.laboratoireId || undefined,
    }).subscribe({
      next: (response) => {
        this.isSaving = false;
        if (response.success && response.data) {
          this.remplacer(response.data);
          this.showModal = false;
        } else {
          this.formError = response.message;
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.formError = err?.error?.message ?? 'Erreur lors de la modification.';
      },
    });
  }

  // ── Activer / désactiver / supprimer ──

  /** Active / désactive le compte du délégué. */
  basculerActif(delegue: DelegueResponse): void {
    const activer = !delegue.isActive;
    const action = activer ? 'Activer' : 'Désactiver';
    if (!confirm(`${action} le compte de ${delegue.prenom} ${delegue.nom} ?`
      + (activer ? '' : '\n\nLe délégué ne pourra plus se connecter.'))) {
      return;
    }
    this.togglingId = delegue.id;
    this.errorMessage = '';
    const appel = activer
      ? this.delegueService.activer(delegue.id)
      : this.delegueService.desactiver(delegue.id);
    appel.subscribe({
      next: (response) => {
        this.togglingId = null;
        if (response.success && response.data) {
          this.remplacer(response.data);
        } else {
          this.errorMessage = response.message;
        }
      },
      error: (err) => {
        this.togglingId = null;
        this.errorMessage = err?.error?.message ?? `Erreur lors de l'action « ${action} ».`;
      },
    });
  }

  hardDeleteDelegue(delegue: DelegueResponse): void {
    const confirmed = confirm(
      `⚠️ SUPPRESSION DÉFINITIVE ⚠️\n\nSupprimer définitivement ${delegue.prenom} ${delegue.nom} ?\n\nCette action est irréversible : le compte, les demandes et tous les rendez-vous seront supprimés.`
    );
    if (!confirmed) {
      return;
    }

    this.delegueService.hardDelete(delegue.id).subscribe({
      next: (response) => {
        if (response.success) {
          this.delegues = this.delegues.filter((d) => d.id !== delegue.id);
        }
      },
      error: (err) => {
        this.errorMessage = err?.error?.message ?? 'Erreur lors de la suppression définitive.';
      },
    });
  }

  // ── Utilitaires ──

  private remplacer(maj: DelegueResponse): void {
    this.delegues = this.delegues.map((d) => (d.id === maj.id ? maj : d));
  }

  private afficherSucces(message: string): void {
    this.successMessage = message;
    setTimeout(() => (this.successMessage = ''), 5000);
  }

  formatDate(dateStr: string | null): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('fr-FR');
  }
}
