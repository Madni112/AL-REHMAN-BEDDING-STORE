import * as XLSX from 'xlsx';
import { supabase } from '../../../../../Context/supabaseClient';
import { ProcessedRow } from '../types/bulkUploadTypes';

export const exportFilteredRows = (
  rowsToExport: ProcessedRow[],
  type: 'ALL' | 'DUPLICATES' | 'REJECTED' = 'DUPLICATES'
) => {
  const exportData = rowsToExport.map(r => ({
    'Row #': r.rowIndex,
    'Status':
      r.status === 'ready'
        ? 'New Product'
        : r.status === 'duplicate_in_file'
        ? 'Duplicate in File'
        : r.status === 'duplicate_in_db'
        ? 'Already in Database'
        : 'Rejected / Invalid',
    'Reason': r.statusReason,
    'Item Code': r.code,
    'Product Name': r.productName,
    'Brand': r.brand,
    'Parent Category': r.parentCat,
    'Sub Category': r.subCategory,
    'Category': r.category,
    'Purchase Price': r.purchasePrice,
    'Sales Price': r.retailPrice,
    'UOM': r.uom,
    'Minimum Stock': r.minimumStock,
    'Allow Loose Sales': r.allowLooseSales ? 'Yes' : 'No',
    'Loose UOM': r.looseUom || '',
    'Loose Conversion Ratio': r.looseConversionRatio ?? '',
    'Matched Existing DB ID': r.matchedDbProduct ? r.matchedDbProduct.id : '',
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  const sheetName =
    type === 'REJECTED' ? 'Rejected Items' : type === 'DUPLICATES' ? 'Duplicates' : 'Exported Products';
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `product-${type.toLowerCase()}-report-${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const syncMasterHierarchy = async (
  rowsToProcess: ProcessedRow[],
  tenantId?: string | null
) => {
  let createdParents = 0;
  let createdSubs = 0;
  let createdCats = 0;
  let createdBrands = 0;

  const { data: latestCats } = await supabase.from('inventory_categories').select('*');
  const catList: any[] = latestCats ? [...latestCats] : [];

  const parentMap = new Map<string, any>();
  const subMap = new Map<string, any>();
  const catMap = new Map<string, any>();

  catList.forEach(c => {
    const lower = String(c.name || '').trim().toLowerCase();
    if (c.parent_id === null || c.parent_id === undefined) {
      parentMap.set(lower, c);
    }
  });

  catList.forEach(c => {
    const lower = String(c.name || '').trim().toLowerCase();
    if (c.parent_id !== null && c.parent_id !== undefined) {
      subMap.set(`${c.parent_id}:::${lower}`, c);
      catMap.set(`${c.parent_id}:::${lower}`, c);
    }
  });

  const { data: latestBrands } = await supabase.from('inventory_brands').select('*');
  const brandMap = new Map<string, any>();
  (latestBrands || []).forEach(b => {
    brandMap.set(String(b.name || '').trim().toLowerCase(), b);
  });

  for (const r of rowsToProcess) {
    const cleanParent = (r.parentCat || '').trim();
    const cleanSub = (r.subCategory || '').trim();
    const cleanCat = (r.category || '').trim();
    const cleanBrand = (r.brand || '').trim();

    let parentId: number | string | null = null;
    let subId: number | string | null = null;

    if (cleanParent) {
      const lowerParent = cleanParent.toLowerCase();
      if (parentMap.has(lowerParent)) {
        parentId = parentMap.get(lowerParent).id;
      } else {
        const payload: any = { name: cleanParent, parent_id: null };
        if (tenantId) payload.tenant_id = tenantId;
        const { data: newParent, error } = await supabase
          .from('inventory_categories')
          .insert([payload])
          .select()
          .single();

        if (!error && newParent) {
          parentId = newParent.id;
          parentMap.set(lowerParent, newParent);
          createdParents++;
        }
      }
    }

    if (cleanSub && parentId) {
      const lowerSub = cleanSub.toLowerCase();
      const subKey = `${parentId}:::${lowerSub}`;
      if (subMap.has(subKey)) {
        subId = subMap.get(subKey).id;
      } else {
        const payload: any = { name: cleanSub, parent_id: parentId };
        if (tenantId) payload.tenant_id = tenantId;
        const { data: newSub, error } = await supabase
          .from('inventory_categories')
          .insert([payload])
          .select()
          .single();

        if (!error && newSub) {
          subId = newSub.id;
          subMap.set(subKey, newSub);
          createdSubs++;
        }
      }
    }

    if (cleanCat && subId) {
      const lowerCat = cleanCat.toLowerCase();
      const catKey = `${subId}:::${lowerCat}`;
      if (!catMap.has(catKey)) {
        const payload: any = { name: cleanCat, parent_id: subId };
        if (tenantId) payload.tenant_id = tenantId;
        const { data: newCat, error } = await supabase
          .from('inventory_categories')
          .insert([payload])
          .select()
          .single();

        if (!error && newCat) {
          catMap.set(catKey, newCat);
          createdCats++;
        }
      }
    } else if (cleanCat && parentId && !subId) {
      const lowerCat = cleanCat.toLowerCase();
      const catKey = `${parentId}:::${lowerCat}`;
      if (!catMap.has(catKey)) {
        const payload: any = { name: cleanCat, parent_id: parentId };
        if (tenantId) payload.tenant_id = tenantId;
        const { data: newCat, error } = await supabase
          .from('inventory_categories')
          .insert([payload])
          .select()
          .single();

        if (!error && newCat) {
          catMap.set(catKey, newCat);
          createdCats++;
        }
      }
    }

    if (cleanBrand) {
      const lowerBrand = cleanBrand.toLowerCase();
      if (!brandMap.has(lowerBrand)) {
        const { data: newBrand, error } = await supabase
          .from('inventory_brands')
          .insert([{ name: cleanBrand }])
          .select()
          .single();

        if (!error && newBrand) {
          brandMap.set(lowerBrand, newBrand);
          createdBrands++;
        }
      }
    }
  }

  return {
    createdParents,
    createdSubs,
    createdCats,
    createdBrands,
    totalCreated: createdParents + createdSubs + createdCats + createdBrands,
  };
};

export const executeRowsUpload = async (
  rowsToProcess: ProcessedRow[],
  uploadMode: 'SKIP_DUPLICATES' | 'UPDATE_EXISTING'
) => {
  const rowsToInsert = rowsToProcess.filter(r => r.status === 'ready' && r.selected);
  const rowsToUpdate =
    uploadMode === 'UPDATE_EXISTING'
      ? rowsToProcess.filter(r => r.status === 'duplicate_in_db' && r.selected && r.matchedDbProduct?.id)
      : [];

  let inserted = 0;
  let updated = 0;

  if (rowsToInsert.length > 0) {
    const payloads = rowsToInsert.map(r => ({
      product_name: r.productName,
      item_sr_no: r.code || '',
      bin: r.brand || '',
      brand: r.brand || '',
      purchase_price: r.purchasePrice,
      retail_price: r.retailPrice,
      mrp: r.retailPrice,
      uom: r.uom || 'PCS',
      min_stock_alert: r.minimumStock,
      category: r.category || '',
      sub_category: r.subCategory || '',
      sub_sub_category: r.parentCat || '',
      pieces_per_box: 1,
      pcs_per_box: 1,
      pieces_per_packing: 1,
      item_type: 'goods',
      profit: Math.max(0, r.retailPrice - r.purchasePrice),
      allow_loose_sales: r.allowLooseSales,
      loose_uom: r.allowLooseSales && r.looseUom ? r.looseUom : null,
      loose_conversion_ratio:
        r.allowLooseSales && r.looseConversionRatio && r.looseConversionRatio > 0
          ? r.looseConversionRatio
          : null,
    }));

    const chunkSize = 250;
    for (let i = 0; i < payloads.length; i += chunkSize) {
      const chunk = payloads.slice(i, i + chunkSize);
      const { error } = await supabase.from('products').insert(chunk);
      if (error) throw error;
      inserted += chunk.length;
    }
  }

  if (rowsToUpdate.length > 0) {
    for (let i = 0; i < rowsToUpdate.length; i++) {
      const r = rowsToUpdate[i];
      const dbId = r.matchedDbProduct!.id;

      const updatePayload: any = {};
      if (r.purchasePrice > 0) updatePayload.purchase_price = r.purchasePrice;
      if (r.retailPrice > 0) {
        updatePayload.retail_price = r.retailPrice;
        updatePayload.mrp = r.retailPrice;
      }
      if (r.category) updatePayload.category = r.category;
      if (r.subCategory) updatePayload.sub_category = r.subCategory;
      if (r.parentCat) updatePayload.sub_sub_category = r.parentCat;
      if (r.brand) {
        updatePayload.brand = r.brand;
        updatePayload.bin = r.brand;
      }
      if (r.uom) updatePayload.uom = r.uom;
      if (r.minimumStock > 0) updatePayload.min_stock_alert = r.minimumStock;
      updatePayload.allow_loose_sales = r.allowLooseSales;
      updatePayload.loose_uom = r.allowLooseSales && r.looseUom ? r.looseUom : null;
      updatePayload.loose_conversion_ratio =
        r.allowLooseSales && r.looseConversionRatio && r.looseConversionRatio > 0
          ? r.looseConversionRatio
          : null;

      if (Object.keys(updatePayload).length > 0) {
        const { error: upError } = await supabase.from('products').update(updatePayload).eq('id', dbId);
        if (!upError) updated++;
      }
    }
  }

  return { inserted, updated };
};

export const downloadProductTemplate = () => {
  const sampleData = [
    {
      'CODE': 'BED-KS-001',
      'PRODUCT TITLE *': 'Royal Cotton King Size Bedsheet Set (4 Pcs)',
      'PARENT CATEGORY': 'Bedding',
      'SUB CATEGORY': 'Bedsheets',
      'CATEGORY': 'King Size',
      'BRAND': 'Al Rehman',
      'PURCHASE PRICE': 2400,
      'SALES PRICE': 3200,
      'UOM': 'SET',
      'MINIMUM': 10,
      'Allow Loose Sales (Yes/No)': 'Yes',
      'Loose / Secondary UOM': 'PCS',
      'Loose Conversion Ratio': 4,
    },
    {
      'CODE': 'QLT-DB-002',
      'PRODUCT TITLE *': 'Luxury Microfiber Double Quilt / Comforter',
      'PARENT CATEGORY': 'Bedding',
      'SUB CATEGORY': 'Quilts & Comforters',
      'CATEGORY': 'Double',
      'BRAND': 'Al Rehman',
      'PURCHASE PRICE': 4200,
      'SALES PRICE': 5500,
      'UOM': 'PCS',
      'MINIMUM': 8,
      'Allow Loose Sales (Yes/No)': 'No',
      'Loose / Secondary UOM': '',
      'Loose Conversion Ratio': '',
    },
    {
      'CODE': 'PLW-STD-003',
      'PRODUCT TITLE *': 'Soft Hollow Fiber Pillow Pack (2 Pcs)',
      'PARENT CATEGORY': 'Bedding',
      'SUB CATEGORY': 'Pillows',
      'CATEGORY': 'Standard',
      'BRAND': 'Al Rehman',
      'PURCHASE PRICE': 1100,
      'SALES PRICE': 1500,
      'UOM': 'PACK',
      'MINIMUM': 15,
      'Allow Loose Sales (Yes/No)': 'Yes',
      'Loose / Secondary UOM': 'PCS',
      'Loose Conversion Ratio': 2,
    },
    {
      'CODE': 'FAB-CTN-004',
      'PRODUCT TITLE *': 'Printed Cotton Satin Fabric Roll',
      'PARENT CATEGORY': 'Home Textile',
      'SUB CATEGORY': 'Fabrics',
      'CATEGORY': 'Cotton Satin',
      'BRAND': 'Al Rehman',
      'PURCHASE PRICE': 350,
      'SALES PRICE': 480,
      'UOM': 'MTR',
      'MINIMUM': 50,
      'Allow Loose Sales (Yes/No)': 'No',
      'Loose / Secondary UOM': '',
      'Loose Conversion Ratio': '',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Products Template');
  XLSX.writeFile(wb, 'arb-products-template.xlsx');
};
