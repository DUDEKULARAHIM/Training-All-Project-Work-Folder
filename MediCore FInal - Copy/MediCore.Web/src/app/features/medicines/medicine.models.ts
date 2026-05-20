export interface MedicineRequest {
  name: string;
  type: string;
  stock: number;
  expiryDate: string; // ISO date
  status: boolean;
}

export interface Medicine {
  medicineID: number;
  name: string;
  type: string;
  stock: number;
  expiryDate: string;
  status: boolean;
  isLowStock: boolean;
  isExpired: boolean;
}
