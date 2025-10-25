import { Injectable } from '@angular/core';
import 'axios';
import axios from 'axios';
import { environment } from '../../../environment/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  apiUrl: string = environment.apiUrl;
  constructor() { }

  async get(endpoint: string): Promise<{ data: any; status: number }> {
    try {
      const response = await axios.get(`${this.apiUrl}${endpoint}`);
      return { data: response.data, status: response.status };
    } catch (error: any) {
      console.error('Error fetching data:', error);
      return {
        data: null,
        status: error.response?.status || 500,
      };
    }
  }
}
