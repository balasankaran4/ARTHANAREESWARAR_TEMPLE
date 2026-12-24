export const libraryCategories = [
  'books',
  'research-articles',
  'journals',
  'historical-documents',
  'inscriptions',
  'literature',
  'photographs',
  'newspapers',
  'audio-recordings',
  'website-references',
] as const

export type LibraryCategory = (typeof libraryCategories)[number]
export type LibraryLanguage = 'tamil' | 'english' | 'bilingual'
export type LibraryFormat = 'pdf' | 'image' | 'audio' | 'text' | 'external-link'
export type LibraryVerification = 'verified' | 'pending' | 'disputed'
export type LibraryCopyright =
  | 'public-domain'
  | 'permission-granted'
  | 'restricted'
  | 'unknown'

export interface LibraryDocument {
  id: string
  titleEn: string
  titleTa: string
  author?: string
  publicationYear?: number
  category: LibraryCategory
  language: LibraryLanguage
  descriptionEn: string
  descriptionTa: string
  keywords: string[]
  coverImage?: string
  imageCaption?: string
  fileUrl?: string
  externalSourceUrl?: string
  pageCount?: number
  sourceType: 'local-file' | 'external-reference' | 'transcription' | 'photograph' | 'recording'
  verificationStatus: LibraryVerification
  copyrightStatus: LibraryCopyright
  relatedHistoryIds: string[]
  availableFormats: LibraryFormat[]
  originalTitle?: string
  photographer?: string
  verifiedDate?: string
  transcriptEn?: string
  transcriptTa?: string
}

/** Production records stay empty until source documents are reviewed and approved. */
export const libraryDocuments: LibraryDocument[] = []

/** Visual-only placeholders for demonstrating the 3D shelf. They are not records. */
export const demoShelfObjects = [
  { id: 'shelf-sample-amber', color: '#8b4c27', edge: '#cf9251', tilt: -0.08 },
  { id: 'shelf-sample-forest', color: '#24514a', edge: '#d09c59', tilt: 0.06 },
  { id: 'shelf-sample-ivory', color: '#b59669', edge: '#efe0bb', tilt: -0.04 },
  { id: 'shelf-sample-teal', color: '#0e3740', edge: '#bd7841', tilt: 0.09 },
  { id: 'shelf-sample-russet', color: '#784033', edge: '#d5a766', tilt: -0.06 },
  { id: 'shelf-sample-slate', color: '#435250', edge: '#d6b87e', tilt: 0.04 },
] as const

export function documentSearchText(document: LibraryDocument) {
  return [
    document.id,
    document.titleEn,
    document.titleTa,
    document.originalTitle,
    document.author,
    document.category,
    ...document.keywords,
  ]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase()
}
