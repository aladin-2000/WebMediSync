import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from './shared/sidebar/sidebar.component';
import { HomeComponent } from './features/home/home.component';
import { ModeRdv, SearchComponent } from './features/search/search.component';
import { PlanningComponent } from './features/planning/planning.component';
import { HistoryComponent } from './features/history/history.component';
import { NotificationsComponent } from './features/notifications/notifications.component';
import { NotesEquipeComponent } from '../../shared/notes-equipe/notes-equipe.component';
import { DemandesComponent } from './features/demandes/demandes.component';
import { NotesEquipeFabComponent } from '../../shared/notes-equipe/notes-equipe-fab.component';

export type DeleguePageName = 'home' | 'search' | 'planning' | 'demandes' | 'history' | 'notifications' | 'notes';

@Component({
  selector: 'app-delegue-layout',
  standalone: true,
  imports: [CommonModule, SidebarComponent, HomeComponent, SearchComponent, PlanningComponent, HistoryComponent, NotificationsComponent, NotesEquipeComponent, NotesEquipeFabComponent, DemandesComponent],
  templateUrl: './delegue-layout.component.html',
  styleUrls: ['./delegue-layout.component.css'],
})
export class DelegueLayoutComponent {
  activePage: DeleguePageName = 'home';
  /** Onglet à ouvrir sur la page « Chercher un médecin ». */
  modeRdvRecherche: ModeRdv = 'reserver-rdv';

  /**
   * 'search-demander-rdv' ouvre « Chercher un médecin » directement sur l'onglet
   * « Demander un RDV » (bouton de « Mes demandes ») ; 'search' ouvre « Réserver un RDV ».
   */
  onPageChange(page: any): void {
    if (page === 'search-demander-rdv') {
      this.modeRdvRecherche = 'demander-rdv';
      this.activePage = 'search';
      return;
    }
    if (page === 'search') {
      this.modeRdvRecherche = 'reserver-rdv';
    }
    this.activePage = page as DeleguePageName;
  }
}