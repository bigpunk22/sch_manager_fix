import { WebsiteSettings } from '../../../types/website';

export const websiteService = {
  getSettings: async (tenantId: string): Promise<WebsiteSettings> => {
    const response = await fetch(`/api/website/${tenantId}`);
    if (!response.ok) throw new Error('Failed to fetch settings');
    return response.json();
  },

  saveSettings: async (tenantId: string, settings: WebsiteSettings): Promise<WebsiteSettings> => {
    const response = await fetch(`/api/website/${tenantId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings)
    });
    if (!response.ok) throw new Error('Failed to save settings');
    return response.json();
  }
};
