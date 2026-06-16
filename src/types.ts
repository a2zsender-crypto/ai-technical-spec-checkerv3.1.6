export interface SpecRow {
  id: string;
  stt: string;           
  category: string;      
  model: string;         
  specName: string;      
  requiredSpec: string;  
  builderSpec: string;   
  extractedCatalog: string; 
  complianceLevel: 'Đáp ứng' | 'Không đáp ứng' | 'Vượt trội' | 'Chưa đánh giá' | ''; 
  notes: string;         
}

export interface CatalogItem {
  id: string;
  name: string;
  content: string;
}

export interface DemoProduct {
  id: string;
  name: string;
  model: string;
  specs: Omit<SpecRow, 'id' | 'extractedCatalog' | 'complianceLevel' | 'notes'>[];
  catalogText: string;
}

export interface ProjectSession {
  id: string;
  name: string;
  updatedAt: number;
  rows: SpecRow[];
  catalogs: CatalogItem[];
  mapping: Record<string, string[]>;
}