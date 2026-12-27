export type DuplicateStatus = 'ready' | 'duplicate_in_file' | 'duplicate_in_db' | 'invalid';

export interface ProcessedRow {
  id: string;
  rowIndex: number;
  code: string;
  productName: string;
  category: string;
  subCategory: string;
  parentCat: string;
  brand: string;
  purchasePrice: number;
  retailPrice: number;
  uom: string;
  minimumStock: number;
  // Loose sales attributes
  allowLooseSales: boolean;
  looseUom?: string;
  looseConversionRatio?: number;
  // Status
  status: DuplicateStatus;
  statusReason: string;
  matchedDbProduct?: {
    id: number | string;
    product_name: string;
    item_sr_no: string;
    purchase_price: number;
    retail_price: number;
    category?: string;
  };
  matchedFileRowIndex?: number;
  selected: boolean;
  rawRow: any;
}
