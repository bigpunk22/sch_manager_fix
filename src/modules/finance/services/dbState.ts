import axios from 'axios';
import { FeeItem, Invoice, Payment, Receipt, TransportRoute, StudentTransport } from '../types';

export interface FinanceModuleState {
  fees: FeeItem[];
  invoices: Invoice[];
  payments: Payment[];
  receipts: Receipt[];
  transportRoutes: TransportRoute[];
  studentTransports: StudentTransport[];
}

export const createDefaultFinanceState = (): FinanceModuleState => ({
  fees: [],
  invoices: [],
  payments: [],
  receipts: [],
  transportRoutes: [],
  studentTransports: [],
});

export async function getFinanceState(tenantId: string): Promise<FinanceModuleState> {
  try {
    const res = await axios.get(`/api/finance/${tenantId}`);
    return res.data;
  } catch (err) {
    return createDefaultFinanceState();
  }
}

export async function saveFinanceState(tenantId: string, state: FinanceModuleState): Promise<void> {
  try {
    await axios.post(`/api/finance/${tenantId}`, state);
  } catch(err) {
    console.error("Failed to save finance state:", err);
  }
}
