export interface CreateShadowFeatureType {
  nama?: string;
}

// update is active
export interface UpdateIsActiveShadowFeatureType {
  activedAt?: boolean;
  deactivedAt?: boolean;
}

// response
export interface ResponseShadowFeatureType {
  id: number;
  nama?: string | null;
  isActive: boolean;
  showNavigation: boolean;
  activedAt?: Date | null;
  deactivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
