/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios from 'axios';
import { PeopleModuleState } from '../types';

export const createDefaultPeopleState = (): PeopleModuleState => ({
  staff: [],
  classes: [],
  students: [],
  parents: [],
  assignments: [],
  subjects: [],
});

/**
 * Grabs the serialized ledger state from LocalStorage or configures default seeds.
 */
export async function getPeopleState(tenantId: string): Promise<PeopleModuleState> {
  try {
    const res = await axios.get(`/api/people/${tenantId}`);
    return res.data;
  } catch (err) {
    return createDefaultPeopleState();
  }
}

/**
 * Commits the active state in memory back to LocalStorage.
 */
export async function savePeopleState(tenantId: string, state: PeopleModuleState): Promise<void> {
  try {
    await axios.post(`/api/people/${tenantId}`, state);
  } catch(err) {
    console.error("Failed to save people state:", err);
  }
}

