/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Invoice, School, BillingState, InvoiceStatus, Payment } from './types';

/**
 * Domain specification rules for the Billing calculations.
 */
export interface BillingFormulaParams {
  activeStudents: number;
  pricePerStudent: number;
}

/**
 * Pure calculation logic for Billing generation.
 */
export function calculateInvoiceAmount(params: BillingFormulaParams): number {
  if (params.activeStudents < 0 || params.pricePerStudent < 0) {
    throw new Error('Billing figures must be greater than or equal to zero.');
  }
  return params.activeStudents * params.pricePerStudent;
}

/**
 * Core Billing Automation Engine.
 * Operates server-side to calculate amounts, start trials, and run daily grace period checks.
 */
export class BillingEngine {
  
  /**
   * Generates a structural invoice context for a specific school and billing period.
   * Compiles pricing formulas and links active payment snapshots.
   */
  static generateSchoolInvoice(
    school: School,
    academicPeriod: string,
    pricePerStudent: number = 10.00
  ): Invoice {
    const totalAmount = calculateInvoiceAmount({
      activeStudents: school.studentCount,
      pricePerStudent
    });

    const now = new Date().toISOString();

    return {
      id: `inv-${school.id}-${Date.now()}`,
      schoolId: school.id,
      academicPeriod,
      totalStudents: school.studentCount,
      pricePerStudent,
      totalAmount,
      status: 'GENERATED',
      createdAt: now,
      updatedAt: now
    };
  }

  /**
   * Triggers the starting bounds of a subscription Grace Period.
   * If a school fails to clear their fees by the invoice due date, we update the status, and grant agrace threshold.
   */
  static transitionToGrace(invoice: Invoice, school: School, gracePeriodDays: number = 7): { invoice: Invoice; school: School } {
    if (invoice.status !== 'GENERATED' && invoice.status !== 'SENT') {
      throw new Error(`Invoice must be in GENERATED or SENT status. Current: ${invoice.status}`);
    }

    const now = new Date();
    const graceUntil = new Date(now);
    graceUntil.setDate(now.getDate() + gracePeriodDays);

    const updatedInvoice: Invoice = {
      ...invoice,
      status: 'GRACE',
      graceUntil: graceUntil.toISOString(),
      updatedAt: now.toISOString()
    };

    const updatedSchool: School = {
      ...school,
      status: 'GRACE',
      graceStartedAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    return {
      invoice: updatedInvoice,
      school: updatedSchool
    };
  }

  /**
   * Enforces automatic subscription blocks if the grace period expires.
   * Ensures that if the clock passes 'graceUntil', school status is restricted immediately.
   */
  static evaluateGraceExpiration(invoice: Invoice, school: School, checkDate: Date = new Date()): { invoice: Invoice; school: School; statusChanged: boolean } {
    if (invoice.status !== 'GRACE' || !invoice.graceUntil) {
      return { invoice, school, statusChanged: false };
    }

    const graceLimit = new Date(invoice.graceUntil);
    const hasExpired = checkDate.getTime() > graceLimit.getTime();

    if (hasExpired) {
      const now = checkDate.toISOString();
      const updatedInvoice: Invoice = {
        ...invoice,
        status: 'SUSPENDED',
        updatedAt: now
      };

      const updatedSchool: School = {
        ...school,
        status: 'SUSPENDED',
        updatedAt: now
      };

      return {
        invoice: updatedInvoice,
        school: updatedSchool,
        statusChanged: true
      };
    }

    return { invoice, school, statusChanged: false };
  }

  /**
   * Standard payment receipt confirmation.
   * Approves wire reference codes and moves the tenant and invoice back to ACTIVE and PAID states.
   */
  static confirmInvoiceSettlement(
    invoice: Invoice,
    school: School,
    paymentRef: string,
    verifiedByUserId: string
  ): { invoice: Invoice; school: School; payment: Payment } {
    const now = new Date().toISOString();

    const confirmedPayment: Payment = {
      id: `pay-${invoice.id}-${Date.now()}`,
      schoolId: school.id,
      invoiceId: invoice.id,
      amount: invoice.totalAmount,
      method: 'WIRE_TRANSFER',
      referenceNumber: paymentRef,
      verifiedBy: verifiedByUserId,
      verifiedAt: now,
      createdAt: now
    };

    const updatedInvoice: Invoice = {
      ...invoice,
      status: 'PAID',
      paidAt: now,
      graceUntil: undefined,
      updatedAt: now
    };

    const updatedSchool: School = {
      ...school,
      status: 'ACTIVE',
      lastPaymentDate: now,
      graceStartedAt: undefined,
      updatedAt: now
    };

    return {
      invoice: updatedInvoice,
      school: updatedSchool,
      payment: confirmedPayment
    };
  }
}
