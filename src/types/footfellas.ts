export type ProductStatus = 'draft' | 'published' | 'archived';
export type ProductImageType = 'main' | 'detail1' | 'detail2' | 'detail3';
export type MailStatus = 'sent' | 'failed' | 'draft';
export type ProductLabelKey = 'men' | 'women';

export type ProductImage = {
  id: string;
  productId: string;
  type: ProductImageType;
  url: string;
  fileName: string;
  alt: string;
};

export type Product = {
  id: string;
  articleName: string;
  articleNumber: string;
  colour: string;
  sizeRange: string;
  appliedStandard: string;
  safetyClass: string;
  protectionCategory: string;
  protectionCodes: string;
  upper: string;
  lining: string;
  outsole: string;
  toecap: string;
  insole: string;
  inlaySole: string;
  versionNumber: string;
  productUrl: string;
  categoryId: string;
  labelKey: ProductLabelKey;
  additionalRequirementIds: string[];
  status: ProductStatus;
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type DatasheetColors = {
  beige: string;
  imageBackground: string;
  orange: string;
  text: string;
};

export type LabelSetting = {
  name: string;
  url: string;
};

export type CompanySettings = {
  companyName: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  website: string;
  logoUrl: string;
  footerText: string;
  defaultAppliedStandard: string;
  defaultSafetyClassText: string;
  defaultClassIText: string;
  versionFormat: string;
  smtp: SmtpSettings;
  labels: Record<ProductLabelKey, LabelSetting>;
  datasheetColors: DatasheetColors;
};

export type SmtpSettings = {
  host: string;
  port: number;
  secure: boolean;
  ignoreCertificateErrors: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  testRecipient: string;
};

export type AdditionalRequirement = {
  id: string;
  code: string;
  description: string;
  active: boolean;
  sortOrder: number;
};

export type MailTemplate = {
  id: string;
  name: string;
  subject: string;
  introText: string;
  closingText: string;
  footerText: string;
  logoUrl: string;
  headerColor: string;
  buttonColor: string;
  footerColor: string;
  buttonText: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

export type MailMessage = {
  id: string;
  to: string;
  cc: string;
  subject: string;
  message: string;
  templateId: string;
  selectedProductIds: string[];
  status: MailStatus;
  sentAt?: string;
  createdAt: string;
};

export type FootFellasState = {
  products: Product[];
  categories: Category[];
  settings: CompanySettings;
  requirements: AdditionalRequirement[];
  mailTemplates: MailTemplate[];
  mailMessages: MailMessage[];
};

export type ProductFormValues = Omit<Product, 'id' | 'images' | 'createdAt' | 'updatedAt'> & {
  images: Record<ProductImageType, ProductImage | null>;
};
