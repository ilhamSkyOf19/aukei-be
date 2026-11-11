export interface IShadowFeatureType {
  id: number;
  nama?: string | null;
  isActive: boolean;
  showNavigation: boolean;
  activedAt?: Date | null;
  deactivedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type RequestCreateShadowFeatureType = Pick<IShadowFeatureType, "nama">;

export type RequestUpdateShadowFeatureStatusType = {
  activedAt?: boolean;
  deactivedAt?: boolean;
};

export type ResponseShadowFeatureType = IShadowFeatureType;
