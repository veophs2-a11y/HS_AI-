
export enum PageLength {
  AUTO = 'auto',
  SHORT = '5',
  STANDARD = '7',
  LONG = '9'
}

export type TextPosition = 'top' | 'middle' | 'bottom';
export type TextAlign = 'left' | 'center' | 'right';
export type TextStyle = 'plain' | 'bubble';

export interface DetailImageSegment {
  id: string;
  title: string;
  logicalSections: string[];
  keyMessage: string;
  visualPrompt: string;
  imageUrl?: string;
  isGenerating?: boolean;
  // Customization fields
  textPosition: TextPosition;
  textAlign: TextAlign;
  textStyle: TextStyle;
}

export interface ProductInfo {
  name: string;
  category: string;
  price: string;
  promotion: string;
  features: string;
  targetGender: string[];
  targetAge: string[];
  referenceImages: string[]; // Array of Base64 strings
  length: PageLength;
}

export interface ThumbnailOptions {
  productName: string;
  features: string;
  style: 'clean' | 'lifestyle' | 'creative';
  includeModel: boolean;
  referenceImages: string[]; // Array of Base64 strings
}

export enum AppTab {
  DETAIL = 'detail',
  THUMBNAIL = 'thumbnail'
}
