export interface VendorImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export interface ParsedVendor {
  id: string;
  name: string;
  accountCode: string;
  pageNo: string;
  balance: number;
  balanceNature: 'Credit' | 'Debit';
  contactPerson: string;
  phone: string;
  email: string;
  officePhone: string;
  city: string;
  area: string;
  address: string;
  isValid: boolean;
  validationError?: string;
  isExisting?: boolean;
  isInFileDuplicate?: boolean;
  existingId?: string | number;
  existingBalance?: number;
  existingCity?: string;
}
