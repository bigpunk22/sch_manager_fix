/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mockExternalDb } from '../mock/data';
import { Bus, RouteDetail, RouteAssignment, BroadcastMessage, MessageTemplate, AppNotification } from '../types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const externalService = {
  // Transport Sub-system
  useBuses: () => useQuery({
    queryKey: ['buses'],
    queryFn: async () => {
      await delay(300);
      return mockExternalDb.buses;
    }
  }),

  useRoutes: () => useQuery({
    queryKey: ['routesDetail'],
    queryFn: async () => {
      await delay(300);
      return mockExternalDb.routes;
    }
  }),

  useAssignments: () => useQuery({
    queryKey: ['routeAssignments'],
    queryFn: async () => {
      await delay(300);
      return mockExternalDb.assignments;
    }
  }),

  useAssignStudent: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (asn: Omit<RouteAssignment, 'id'>) => {
        await delay(500);
        // Check for existing assignment
        const existingIdx = mockExternalDb.assignments.findIndex(a => a.studentId === asn.studentId);
        if (existingIdx > -1) {
          mockExternalDb.assignments[existingIdx] = { ...mockExternalDb.assignments[existingIdx], ...asn };
        } else {
          mockExternalDb.assignments.push({ ...asn, id: `ASN-${Date.now()}` });
        }
        return asn;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['routeAssignments'] });
      }
    });
  },

  // Communications Sub-system
  useBroadcasts: () => useQuery({
    queryKey: ['broadcasts'],
    queryFn: async () => {
      await delay(400);
      return mockExternalDb.broadcasts;
    }
  }),

  useSendBroadcast: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (msg: Omit<BroadcastMessage, 'id' | 'createdAt'>) => {
        await delay(600);
        const newMsg: BroadcastMessage = {
          ...msg,
          id: `MSG-${Date.now()}`,
          createdAt: new Date().toISOString()
        };
        mockExternalDb.broadcasts.push(newMsg);
        
        // Mock generating notifications based on broadcast
        mockExternalDb.notifications.unshift({
           id: `NOTIF-${Date.now()}`,
           targetUserId: 'all',
           title: 'New Announcement: ' + newMsg.subject,
           message: newMsg.content.substring(0, 50) + '...',
           category: 'general',
           isRead: false,
           createdAt: newMsg.createdAt
        });

        return newMsg;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['broadcasts'] });
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      }
    });
  },

  // Templates
  useTemplates: () => useQuery({
    queryKey: ['msgTemplates'],
    queryFn: async () => {
      await delay(200);
      return mockExternalDb.templates;
    }
  }),

  useSaveTemplate: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (tpl: Omit<MessageTemplate, 'id'>) => {
        await delay(400);
        const newTpl: MessageTemplate = { ...tpl, id: `TPL-${Date.now()}` };
        mockExternalDb.templates.push(newTpl);
        return newTpl;
      },
      onSuccess: () => {
         queryClient.invalidateQueries({ queryKey: ['msgTemplates'] });
      }
    })
  },

  // Notifications Server
  useNotifications: (userId: string) => useQuery({
    queryKey: ['notifications', userId],
    queryFn: async () => {
      await delay(350);
      return mockExternalDb.notifications.filter(n => n.targetUserId === 'all' || n.targetUserId === userId);
    }
  }),

  useMarkAsRead: () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: async (notificationId: string) => {
        await delay(200);
        const ref = mockExternalDb.notifications.find(n => n.id === notificationId);
        if (ref) ref.isRead = true;
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      }
    });
  }
};
