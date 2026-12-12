import MerchInternalVariant from '../enum/MerchInternalVariant';

type Color = 'red' | 'green' | 'creme' | 'dark';

export interface ToteBagCustomizationOptions {
  variant: MerchInternalVariant.TOTE_BAG_SMALL;
  lat: number;
  lng: number;
  style?: 'outline' | 'solid';
  foregroundColor?: Color;
  backgroundColor?: Color;
}

// Written out rather than derived from the catalog: tsoa cannot resolve the indexed-access type the
// derivation uses, and route generation aborts on it. merchCatalog.test holds this list to the
// catalog's, so the prints are still stated in one place.
export type PrintVariant =
  | MerchInternalVariant.PRINT_4X6
  | MerchInternalVariant.PRINT_8X12
  | MerchInternalVariant.PRINT_10X15
  | MerchInternalVariant.FRAMED_PRINT_8X12_WALL
  | MerchInternalVariant.FRAMED_PRINT_12X18_WALL
  | MerchInternalVariant.FRAMED_PRINT_16X24_WALL
  | MerchInternalVariant.FRAMED_PRINT_5X7_EASEL;

export interface PrintCustomizationOptions {
  variant: PrintVariant;
  photoIdentifier: string;
  colorize: boolean;
}

type MerchCustomizationOptions =
  ToteBagCustomizationOptions | PrintCustomizationOptions;

export default MerchCustomizationOptions;
