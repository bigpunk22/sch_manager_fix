export interface WebsiteSettings {
  id: string;
  tenantId: string;
  templateId: 'modern' | 'classic' | 'minimal';
  themeColor: string;
  secondaryColor: string;
  schoolName: string;
  description: string;
  industry: string;
  contactEmail: string;
  phoneNumber: string;
  whatsappLink: string;
  physicalAddress: string;
  bannerImage: string | null;
  logoImage: string | null;
  features: string[];
}
