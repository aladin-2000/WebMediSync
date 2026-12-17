import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from './shared/sidebar/sidebar.component';
import { HomeComponent } from './home/home.component';
import { CalendarComponent } from './calendar/calendar.component';
import { CreneauxComponent } from './creneaux/creneaux.component';
import { HistoriqueComponent } from './historique/historique.component';
import { NotificationsComponent } from './notifications/notifications.component';
import { NotesEquipeComponent } from '../../shared/notes-equipe/notes-equipe.component';
import { DemandesComponent } from './demandes/demandes.component';
import { NotesEquipeFabComponent } from '../../shared/notes-equipe/notes-equipe-fab.component';

export type ViewName = 'home' | 'calendar' | 'recurrences' | 'creneaux' | 'demandes' | 'historique' | 'notifications' | 'notes';

@Component({
  selector: 'app-medecin-layout',
  standalone: true,
  imports: [CommonModule, SidebarComponent, HomeComponent, CalendarComponent, CreneauxComponent, HistoriqueComponent, NotificationsComponent, NotesEquipeComponent, NotesEquipeFabComponent, DemandesComponent],
  templateUrl: './medecin-layout.component.html',
  styleUrls: ['./medecin-layout.component.css'],
})
export class MedecinLayoutComponent {
  activeView: ViewName = 'home';
  /** Compteur remonté par la page « Demandes de RDV » vers le badge de la sidebar. */
  demandesEnAttente: number | null = null;

  onViewChange(view: any): void {
    this.activeView = view as ViewName;
  }
}