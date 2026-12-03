/**
 * Dynamic Enterprise Branding Configuration for AL REHMAN BEDDING STORE
 */

export interface BrandConfig {
  isAlm: boolean;
  code: 'ARB' | 'ALM';
  name: string;
  fullName: string;
  brandWord1: string;
  brandWord2: string;
  brandSuffix: string;
  shortName: string;
  portalName: string;
  adminEmail: string;
  supportPhone: string;
  address: string;
  tagline: string;
}

export function detectIsAlm(): boolean {
  return true;
}

export function getBrandConfig(): BrandConfig {
  return {
    isAlm: true,
    code: 'ARB',
    name: 'AL REHMAN BEDDING STORE',
    fullName: 'AL REHMAN BEDDING STORE',
    brandWord1: 'AL REHMAN',
    brandWord2: 'BEDDING',
    brandSuffix: 'STORE',
    shortName: 'ARB',
    portalName: 'AL REHMAN BEDDING STORE (ARB)',
    adminEmail: 'admin@alrehmanbedding.com',
    supportPhone: '0312-8039911',
    address: 'Main Showroom & Warehouse, Pakistan',
    tagline: 'Cloth Retail & Wholesale Management Suite',
  };
}
