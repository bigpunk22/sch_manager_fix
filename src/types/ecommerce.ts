/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface EcomProduct {
  id: string;
  merchantId: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  category: string;
  imageUrl?: string;
  status: 'ACTIVE' | 'OUT_OF_STOCK' | 'LOW_STOCK';
}

export interface EcomOrder {
  id: string;
  merchantId: string;
  customerName: string;
  customerEmail: string;
  itemsCount: number;
  totalAmount: number;
  paymentMethod: 'CASH' | 'CARD' | 'MOMO' | 'WIRE';
  status: 'PROCESSING' | 'FULFILLED' | 'REFUNDED' | 'CANCELLED';
  createdAt: string;
}

export interface EcomCustomer {
  id: string;
  merchantId: string;
  name: string;
  email: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface EcomConversation {
  id: string;
  merchantId: string;
  customerName: string;
  customerEmail: string;
  lastMessage: string;
  unread: boolean;
  timestamp: string;
  messages: Array<{
    sender: 'customer' | 'merchant';
    text: string;
    timestamp: string;
  }>;
}

export interface SupportTicket {
  id: string;
  merchantId?: string; // Optional if platform wide
  merchantName?: string;
  subject: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  category: 'BILLING' | 'INTEGRATION' | 'BUGS' | 'PERFORMANCE' | 'OTHER';
  createdAt: string;
  updatedAt: string;
}

export interface PromoCampaign {
  id: string;
  merchantId: string;
  code: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  status: 'ACTIVE' | 'EXPIRED' | 'SCHEDULED';
  usageCount: number;
  expiryDate: string;
}
