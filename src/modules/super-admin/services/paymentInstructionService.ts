/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PaymentInstruction, PaymentInstructionScope, PaymentInstructionType } from '../types';
import { eventService } from './eventService';
import { billingRepository } from '../../../features/billing/api/billingRepository';
import { supabaseClient } from '../../../lib/supabase/client';

let cachedInstructions: PaymentInstruction[] = [];
let instructionsLoaded = false;

const initLoad = async () => {
  try {
    if (supabaseClient) {
      cachedInstructions = await billingRepository.getPaymentInstructions();
      instructionsLoaded = true;
    }
  } catch (err) {
    console.error('Error preloading payment instructions:', err);
  }
};

initLoad();

export const paymentInstructionService = {
  /**
   * Retrieves all instructions
   */
  getAllInstructions: (): PaymentInstruction[] => {
    if (!instructionsLoaded) {
      initLoad();
    }
    return cachedInstructions;
  },

  /**
   * Filter active instructions representing latest versions for a specific scope and node
   */
  getActiveInstructions: (scope?: PaymentInstructionScope, scopeId?: string): PaymentInstruction[] => {
    const all = paymentInstructionService.getAllInstructions();
    let current = all.filter(pi => pi.isActive);
    
    if (scope) {
      current = current.filter(pi => pi.scope === scope);
    }
    if (scopeId) {
      current = current.filter(pi => pi.scopeId === scopeId);
    }
    
    return current;
  },

  /**
   * Unified loader that resolves all relevant methods applicable for a school and specific invoice.
   */
  resolveInstructionsForInvoice: (schoolId: string, invoiceId?: string): PaymentInstruction[] => {
    const all = paymentInstructionService.getAllInstructions().filter(pi => pi.isActive);
    
    // 1. Gather global methods
    const globals = all.filter(pi => pi.scope === 'global');
    
    // 2. Gather school specific methods
    const schoolScoped = all.filter(pi => pi.scope === 'school' && pi.scopeId === schoolId);
    
    // 3. Gather invoice specific overrides if supplied
    const invoiceScoped = invoiceId 
      ? all.filter(pi => pi.scope === 'invoice' && pi.scopeId === invoiceId)
      : [];
      
    const map = new Map<string, PaymentInstruction>();

    // Seed defaults from global
    globals.forEach(g => map.set(`type-${g.type}`, g));
    
    // Override/append school options
    schoolScoped.forEach(s => map.set(`type-${s.type}`, s));
    
    // Override/append specific invoice options
    invoiceScoped.forEach(i => map.set(`type-${i.type}`, i));
    
    return Array.from(map.values());
  },

  /**
   * Create or update a payment instruction safely with strict versioning control
   */
  saveInstruction: async (instructionData: {
    id?: string;
    scope: PaymentInstructionScope;
    scopeId?: string;
    type: PaymentInstructionType;
    title: string;
    details: string;
    isActive?: boolean;
  }): Promise<PaymentInstruction> => {
    const isNew = !instructionData.id;
    let targetId = instructionData.id || crypto.randomUUID();
    let targetVersion = 1;

    const all = paymentInstructionService.getAllInstructions();

    if (!isNew) {
      const existingIdx = all.findIndex(pi => pi.id === instructionData.id);
      if (existingIdx !== -1) {
        const oldLog = all[existingIdx];
        targetVersion = oldLog.version + 1;
        
        // Deactivate previous version in cache
        all[existingIdx] = {
          ...oldLog,
          isActive: false
        };
      }
    }

    const nextInstruction: PaymentInstruction = {
      id: isNew ? targetId : crypto.randomUUID(),
      scope: instructionData.scope,
      scopeId: instructionData.scopeId,
      type: instructionData.type,
      title: instructionData.title,
      details: instructionData.details,
      isActive: instructionData.isActive !== undefined ? instructionData.isActive : true,
      createdAt: new Date().toISOString(),
      version: targetVersion
    };

    const saved = await billingRepository.savePaymentInstruction(nextInstruction);
    
    if (isNew) {
      cachedInstructions.push(saved);
    } else {
      const idx = cachedInstructions.findIndex(pi => pi.id === instructionData.id);
      if (idx !== -1) {
        cachedInstructions[idx] = saved;
      } else {
        cachedInstructions.push(saved);
      }
    }

    // Register event
    await eventService.dispatchEvent('PAYMENT_INSTRUCTION_UPDATED', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'instruction',
      targetId: saved.id,
      details: `Payment instruction '${saved.title}' updated/registered with version [${saved.version}].`,
      metadata: { scope: saved.scope, type: saved.type, version: saved.version }
    });

    return saved;
  },

  /**
   * Toggle the active flag of a payment instruction
   */
  toggleInstructionState: async (id: string): Promise<PaymentInstruction> => {
    const all = paymentInstructionService.getAllInstructions();
    const idx = all.findIndex(pi => pi.id === id);
    if (idx === -1) throw new Error('Payment instruction target not found.');

    const target = { ...all[idx], isActive: !all[idx].isActive };
    const saved = await billingRepository.savePaymentInstruction(target);
    
    cachedInstructions[idx] = saved;

    await eventService.dispatchEvent('PAYMENT_INSTRUCTION_UPDATED', {
      actorType: 'super_admin',
      actorId: 'sa-core',
      targetType: 'instruction',
      targetId: id,
      details: `Payment instruction ID ${id} set active condition to ${saved.isActive}.`,
      metadata: { id, isActive: saved.isActive }
    });

    return saved;
  },

  /**
   * Reset store to seeds (We will delete all custom payment_methods in database for the active scope)
   */
  resetInstructions: () => {
    if (!supabaseClient) return;
    supabaseClient
      .from('payment_methods')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // delete all
      .then(() => {
        cachedInstructions = [];
        initLoad();
      });
  }
};
