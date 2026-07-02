/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExternalState } from '../types';

export let mockExternalDb: ExternalState = {
  buses: [
    {
      id: 'BUS-01',
      plateNumber: 'ED-2025-X',
      capacity: 40,
      driverName: 'John Doe',
      driverPhone: '+1-555-0100',
    },
    {
      id: 'BUS-02',
      plateNumber: 'ED-2025-Y',
      capacity: 30,
      driverName: 'Alice Smith',
      driverPhone: '+1-555-0101',
    },
  ],
  routes: [
    {
      id: 'RT-1',
      name: 'North City Zone',
      busId: 'BUS-01',
      stops: ['Main Station', 'North Park', 'Hillside Ave'],
      costPerTerm: 300,
    },
    {
      id: 'RT-2',
      name: 'South City Zone',
      busId: 'BUS-02',
      stops: ['South Mall', 'River Road', 'Green Valley'],
      costPerTerm: 250,
    },
  ],
  assignments: [
    {
      id: 'ASN-1',
      studentId: 'STU-002',
      routeId: 'RT-1',
      pickupStop: 'North Park',
    },
  ],
  broadcasts: [
    {
      id: 'MSG-1001',
      subject: 'Welcome to Term 1',
      content: 'Dear Parents and Students, Welcome to the new academic term. Classes commence on Monday at 8 AM.',
      audienceType: 'all',
      senderId: 'STF-001',
      createdAt: '2025-01-05T08:00:00Z',
    },
    {
      id: 'MSG-1002',
      subject: 'Grade 1 Field Trip',
      content: 'Reminder: Grade 1 students will be going to the museum tomorrow. Please pack lunch.',
      audienceType: 'class',
      targetClassId: 'CLS-1A',
      senderId: 'STF-TEA-01',
      createdAt: '2025-01-15T14:30:00Z',
    },
  ],
  templates: [
    {
      id: 'TPL-1',
      name: 'Fee Overdue Reminder',
      subject: 'Action Required: Pending School Fees',
      content: 'Dear Parent, this is a reminder that fees for the current term remain unpaid. Please clear the balance of {balance} promptly to avoid disruption.',
    },
    {
      id: 'TPL-2',
      name: 'Absentee Alert',
      subject: 'Absence Notification',
      content: 'Dear Parent, your child was marked absent today without prior notice. Please contact the class teacher.',
    },
    {
      id: 'TPL-3',
      name: 'Holiday Announcement',
      subject: 'Upcoming School Holiday',
      content: 'Kindly note that the school will be closed on {date} due to a public holiday.',
    },
  ],
  notifications: [
    {
      id: 'NOTIF-1',
      targetUserId: 'STF-501',
      title: 'Invoice Paid',
      message: 'Student STU-003 completed full payment of $2350.',
      category: 'payment',
      isRead: false,
      createdAt: '2025-01-18T14:15:05Z',
    },
    {
      id: 'NOTIF-2',
      targetUserId: 'all',
      title: 'New Term Started',
      message: 'Term 1 of 2025 session has officially commenced.',
      category: 'system',
      isRead: true,
      createdAt: '2025-01-01T00:00:00Z',
    },
  ],
};
