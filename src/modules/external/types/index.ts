/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Bus {
  id: string;
  plateNumber: string;
  capacity: number;
  driverName: string;
  driverPhone: string;
}

export interface RouteDetail {
  id: string;
  name: string;
  busId?: string;
  stops: string[];
  costPerTerm: number;
}

export interface RouteAssignment {
  id: string;
  studentId: string;
  routeId: string;
  pickupStop: string;
}

export type AudienceType = 'all' | 'staff' | 'parents' | 'students' | 'class';

export interface BroadcastMessage {
  id: string;
  subject: string;
  content: string;
  audienceType: AudienceType;
  targetClassId?: string;
  senderId: string;
  createdAt: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  subject: string;
  content: string;
}

export type NotificationCategory = 'payment' | 'academic' | 'transport' | 'system' | 'general';

export interface AppNotification {
  id: string;
  targetUserId: string; // "all" or specific user id
  title: string;
  message: string;
  category: NotificationCategory;
  isRead: boolean;
  createdAt: string;
}

export interface ExternalState {
  buses: Bus[];
  routes: RouteDetail[];
  assignments: RouteAssignment[];
  broadcasts: BroadcastMessage[];
  templates: MessageTemplate[];
  notifications: AppNotification[];
}
