export type ItemCategory = "reagent" | "equipment" | "glassware";

export type GHSHazard =
  | "flammable"
  | "corrosive"
  | "toxic"
  | "irritant"
  | "oxidizer"
  | "health"
  | "environment";

export type ItemStatus =
  | "available"
  | "in_use"
  | "low_stock"
  | "maintenance"
  | "empty";

export interface MapZone {
  id: string;
  code: string;
  label: string;
  shortLabel: string;
  sector: string;
  type: "cabinet" | "bench" | "hood" | "fridge" | "flammable" | "sink";
  // Coordenadas percentuais/SVG na planta baixa interativa (viewBox 0 0 800 480)
  x: number;
  y: number;
  width: number;
  height: number;
  description: string;
}

export interface LabLocation {
  id: string;
  code: string; // Ex: MIC-ARM01-P1
  sector: string;
  furniture: string;
  subdivision: string;
  mapZoneId: string;
}

export interface LabItem {
  id: string;
  code: string; // Ex: FCE-R-0001
  category: ItemCategory;
  name: string;
  presentation: string; // Ex: '1000 g', '500 mL', '220V'
  purityOrBrand?: string; // Ex: 'PA', 'Puríssimo', 'Quimis'
  synonyms?: string; // Ex: 'NaOAc, CH3COONa'
  casNumber?: string;
  patrimonyUnb?: string;
  chemicalNature: string;
  ghsHazards: GHSHazard[];
  isControlled?: boolean;
  quantity: number;
  unitLabel: string; // 'frasco(s)' | 'unid.'
  status: ItemStatus;
  locationId: string;
  storageRule: string;
  expirationDate?: string;
  observations: string;
}

export interface LabAlert {
  id: string;
  itemId: string;
  itemName: string;
  itemCode: string;
  alertType: "low_stock" | "empty" | "damaged_label" | "defect" | "other";
  message: string;
  reporterName: string;
  reporterRole: string;
  resolved: boolean;
  createdAt: string;
}

export interface PracticalKit {
  id: string;
  title: string;
  discipline: string;
  professor: string;
  description: string;
  itemCodes: string[];
}

export type DevFeedbackCategory =
  | "bug"
  | "improvement"
  | "data_correction"
  | "question";

export type DevFeedbackPriority = "low" | "medium" | "high" | "critical";

export type DevFeedbackStatus =
  | "open"
  | "in_progress"
  | "resolved"
  | "approved"
  | "wont_fix";

export interface DevFeedbackAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  kind: "image" | "file";
}

export interface DevFeedbackReply {
  id: string;
  author: string;
  role: "tester" | "developer";
  message: string;
  createdAt: string;
}

export interface DevFeedbackMessage {
  id: string;
  title: string;
  category: DevFeedbackCategory;
  priority: DevFeedbackPriority;
  status: DevFeedbackStatus;
  description: string;
  senderName: string;
  senderRole: string;
  pageContext?: string;
  attachments: DevFeedbackAttachment[];
  replies: DevFeedbackReply[];
  createdAt: string;
  updatedAt: string;
}
