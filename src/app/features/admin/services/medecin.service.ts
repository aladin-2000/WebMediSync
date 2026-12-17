import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/models/user.model';
import {
  CreerMedecinRequest,
  FonctionOption,
  InscriptionMedecinRequest,
  MedecinResponse,
  ModifierMedecinRequest,
  RegionOption,
  SpecialiteOption,
} from '../models/medecin.model';

@Injectable({
  providedIn: 'root',
})
export class MedecinService {
  private readonly baseUrl = `${API_BASE_URL}/medecins`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<ApiResponse<MedecinResponse[]>> {
    return this.http.get<ApiResponse<MedecinResponse[]>>(this.baseUrl);
  }

  /** Admin : liste avec email et statut actif du compte. */
  getAdminListe(): Observable<ApiResponse<MedecinResponse[]>> {
    return this.http.get<ApiResponse<MedecinResponse[]>>(`${this.baseUrl}/admin-liste`);
  }

  getByUserId(userId: string): Observable<ApiResponse<MedecinResponse>> {
    return this.http.get<ApiResponse<MedecinResponse>>(`${this.baseUrl}/by-user/${userId}`);
  }

  /** Onglet « Réserver un RDV » : médecins ayant des créneaux libres sur la période. */
  rechercherReserverRdv(params: {
    searchDateDebut: string;
    searchDateFin: string;
    nom?: string;
    specialites?: string[];
    regionId?: string;
    heureDebut?: string;
    heureFin?: string;
  }): Observable<ApiResponse<MedecinResponse[]>> {
    let query = `searchDateDebut=${encodeURIComponent(params.searchDateDebut)}&searchDateFin=${encodeURIComponent(params.searchDateFin)}`;
    if (params.nom) {
      query += `&nom=${encodeURIComponent(params.nom)}`;
    }
    if (params.specialites && params.specialites.length > 0) {
      query += `&specialites=${encodeURIComponent(params.specialites.join(','))}`;
    }
    if (params.regionId) {
      query += `&regionId=${encodeURIComponent(params.regionId)}`;
    }
    if (params.heureDebut) {
      query += `&heureDebut=${encodeURIComponent(params.heureDebut)}`;
    }
    if (params.heureFin) {
      query += `&heureFin=${encodeURIComponent(params.heureFin)}`;
    }
    return this.http.get<ApiResponse<MedecinResponse[]>>(`${this.baseUrl}/recherche-reserver-rdv?${query}`);
  }

  /** Onglet « Demander un RDV » : médecins validés et actifs, avec ou sans créneau libre. */
  rechercherDemanderRdv(params:{ nom?: string; specialites?: string[]; regionId?: string }): Observable<ApiResponse<MedecinResponse[]>> {
    const parts: string[] = [];
    if (params.nom) {
      parts.push(`nom=${encodeURIComponent(params.nom)}`);
    }
    if (params.specialites && params.specialites.length > 0) {
      parts.push(`specialites=${encodeURIComponent(params.specialites.join(','))}`);
    }
    if (params.regionId) {
      parts.push(`regionId=${encodeURIComponent(params.regionId)}`);
    }
    const query = parts.length ? `?${parts.join('&')}` : '';
    return this.http.get<ApiResponse<MedecinResponse[]>>(`${this.baseUrl}/recherche-demander-rdv${query}`);
  }

  getSpecialites(): Observable<ApiResponse<SpecialiteOption[]>> {
    return this.http.get<ApiResponse<SpecialiteOption[]>>(`${this.baseUrl}/specialites`);
  }

  getFonctions(): Observable<ApiResponse<FonctionOption[]>> {
    return this.http.get<ApiResponse<FonctionOption[]>>(`${this.baseUrl}/fonctions`);
  }

  getRegions(): Observable<ApiResponse<RegionOption[]>> {
    return this.http.get<ApiResponse<RegionOption[]>>(`${this.baseUrl}/regions`);
  }

  create(body: CreerMedecinRequest): Observable<ApiResponse<MedecinResponse>> {
    return this.http.post<ApiResponse<MedecinResponse>>(`${this.baseUrl}/creer-medecin-complet`, body);
  }

  inscrire(body: InscriptionMedecinRequest): Observable<ApiResponse<MedecinResponse>> {
    return this.http.post<ApiResponse<MedecinResponse>>(`${this.baseUrl}/inscription`, body);
  }

  getEnAttente(): Observable<ApiResponse<MedecinResponse[]>> {
    return this.http.get<ApiResponse<MedecinResponse[]>>(`${this.baseUrl}/en-attente`);
  }

  valider(id: string): Observable<ApiResponse<MedecinResponse>> {
    return this.http.patch<ApiResponse<MedecinResponse>>(`${this.baseUrl}/${id}/valider`, {});
  }

  update(id: string, body: ModifierMedecinRequest): Observable<ApiResponse<MedecinResponse>> {
    return this.http.put<ApiResponse<MedecinResponse>>(`${this.baseUrl}/${id}`, body);
  }

  updateMonProfil(body: ModifierMedecinRequest): Observable<ApiResponse<MedecinResponse>> {
    return this.http.put<ApiResponse<MedecinResponse>>(`${this.baseUrl}/mon-profil`, body);
  }

  delete(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.baseUrl}/${id}`);
  }

  hardDelete(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.baseUrl}/${id}/permanent`);
  }
}
