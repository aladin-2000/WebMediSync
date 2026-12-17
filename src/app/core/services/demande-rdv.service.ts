import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiResponse } from '../models/user.model';
import {
  AccepterDemandeRequest,
  CreerDemandeRequest,
  DemandeRdv,
  StatutDemande,
} from '../../features/delegue/models/demande-rdv.model';

/**
 * Demandes de rendez-vous : le délégué demande un RDV sans créneau,
 * le médecin fixe un créneau (libre existant ou nouveau) ou refuse.
 */
@Injectable({ providedIn: 'root' })
export class DemandeRdvService {
  private readonly baseUrl = `${API_BASE_URL}/api/demandes-rdv`;

  constructor(private http: HttpClient) {}

  // ── Délégué ──

  creer(body: CreerDemandeRequest): Observable<ApiResponse<DemandeRdv>> {
    return this.http.post<ApiResponse<DemandeRdv>>(this.baseUrl, body);
  }

  mesDemandes(): Observable<ApiResponse<DemandeRdv[]>> {
    return this.http.get<ApiResponse<DemandeRdv[]>>(`${this.baseUrl}/mes-demandes`);
  }

  annuler(id: string): Observable<ApiResponse<DemandeRdv>> {
    return this.http.patch<ApiResponse<DemandeRdv>>(`${this.baseUrl}/${id}/annuler`, {});
  }

  // ── Médecin ──

  /** statut absent = toutes les demandes reçues. */
  recues(statut?: StatutDemande): Observable<ApiResponse<DemandeRdv[]>> {
    const query = statut ? `?statut=${statut}` : '';
    return this.http.get<ApiResponse<DemandeRdv[]>>(`${this.baseUrl}/recues${query}`);
  }

  nombreEnAttente(): Observable<ApiResponse<{ nombre: number }>> {
    return this.http.get<ApiResponse<{ nombre: number }>>(`${this.baseUrl}/en-attente/nombre`);
  }

  accepter(id: string, body: AccepterDemandeRequest): Observable<ApiResponse<DemandeRdv>> {
    return this.http.patch<ApiResponse<DemandeRdv>>(`${this.baseUrl}/${id}/accepter`, body);
  }

  refuser(id: string, motif?: string): Observable<ApiResponse<DemandeRdv>> {
    return this.http.patch<ApiResponse<DemandeRdv>>(`${this.baseUrl}/${id}/refuser`, { motif: motif || undefined });
  }
}
