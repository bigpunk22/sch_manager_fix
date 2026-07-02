import axios from 'axios';
import { AcademicsState } from '../types';

export const createDefaultAcademicsState = (): AcademicsState => ({
  attendance: [],
  scores: [],
  resultStatuses: []
});

export async function getAcademicsState(tenantId: string): Promise<AcademicsState> {
  try {
    const res = await axios.get(`/api/academics/${tenantId}`);
    return res.data;
  } catch (err) {
    return createDefaultAcademicsState();
  }
}

export async function saveAcademicsState(tenantId: string, state: AcademicsState): Promise<void> {
  try {
    await axios.post(`/api/academics/${tenantId}`, state);
  } catch(err) {
    console.error("Failed to save academics state:", err);
  }
}
