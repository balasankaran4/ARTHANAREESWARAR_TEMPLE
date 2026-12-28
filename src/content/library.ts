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
export const libraryDocuments: LibraryDocument[] = [
  {"id": "D01", "titleEn": "Arulmigu Arthanareeswarar Temple, Tiruchengode – A Historical, Architectural and Epigraphical Study", "titleTa": "திருச்செங்கோடு அருள்மிகு அர்த்தநாரீஸ்வரர் திருக்கோயில் – வரலாறு, கட்டிடக்கலை, கல்வெட்டு ஆய்வு", "category": "historical-documents", "language": "english", "descriptionEn": "A preliminary compilation from secondary sources. Its own limitations section asks for dates and donor names to be checked against primary records.", "descriptionTa": "இரண்டாம் நிலை ஆதாரங்களிலிருந்து தொகுக்கப்பட்ட முதற்கட்ட ஆவணம். தேதிகளையும் கொடையாளர் பெயர்களையும் முதன்மைப் பதிவுகளுடன் சரிபார்க்க வேண்டும்.", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": ["inscriptions", "royal"], "availableFormats": []},
  {"id": "D02", "titleEn": "Tiruchengode Arthanareeswarar Temple – history (Tamil article)", "titleTa": "திருச்செங்கோடு அருள்மிகு அர்த்தநாரீஸ்வரர் திருக்கோயில் – வரலாறு", "category": "historical-documents", "language": "tamil", "descriptionEn": "A Tamil overview covering the name, sthala puranam, architecture, literature, theerthams and festivals. No author or citations.", "descriptionTa": "பெயர்க்காரணம், தல புராணம், கட்டிடக்கலை, இலக்கியம், தீர்த்தங்கள், திருவிழாக்கள் பற்றிய தமிழ்க் கட்டுரை. ஆசிரியர் பெயரும் மேற்கோள்களும் இல்லை.", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": ["literature", "background", "architecture"], "availableFormats": []},
  {"id": "D03", "titleEn": "Study of Sri Arthanareeswarar Temple, Tiruchengode, with a comparison with Sri Kamakshi Amman Temple", "titleTa": "திருச்செங்கோடு அர்த்தநாரீஸ்வரர் திருக்கோயில் ஆய்வு – காஞ்சி காமாட்சி அம்மன் கோயிலுடன் ஒப்பீடு", "category": "research-articles", "language": "english", "descriptionEn": "An unattributed study based on secondary information, with a comparison section.", "descriptionTa": "இரண்டாம் நிலைத் தகவல்களைக் கொண்ட, ஆசிரியர் பெயரற்ற ஒப்பீட்டு ஆய்வு.", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": [], "availableFormats": []},
  {"id": "D04", "titleEn": "Ardhanareeswarar Temple at Tiruchangode – A Historical Study", "titleTa": "திருச்செங்கோடு அர்த்தநாரீஸ்வரர் கோயில் – ஒரு வரலாற்று ஆய்வு", "category": "journals", "language": "english", "descriptionEn": "Published journal paper (Paripex Indian Journal of Research, Vol. 6, Issue 3, March 2017) on names, legends, temple structure and festivals.", "descriptionTa": "பெயர்கள், புராணங்கள், கோயில் அமைப்பு, திருவிழாக்கள் பற்றி வெளியிடப்பட்ட ஆய்விதழ்க் கட்டுரை (2017).", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": ["background", "architecture", "inscriptions", "royal", "literature"], "availableFormats": [], "author": "K. Kumaresan", "publicationYear": 2017},
  {"id": "D11", "titleEn": "Thiruchengodu history", "titleTa": "திருச்செங்கோடு வரலாறு", "category": "books", "language": "bilingual", "descriptionEn": "Book reference. The book has not yet been read or checked by the project team.", "descriptionTa": "நூல் குறிப்பு. இந்நூல் திட்டக் குழுவால் இன்னும் படித்துச் சரிபார்க்கப்படவில்லை.", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": ["royal"], "availableFormats": [], "author": "S. K. Narayanasamy Mudaliar", "publicationYear": 1942},
  {"id": "D12", "titleEn": "Tiruchengode Thiruppanimalai", "titleTa": "திருச்செங்கோட்டுத் திருப்பணிமாலை", "category": "books", "language": "tamil", "descriptionEn": "Tamil Digital Library reference (No. 4472). The book has not yet been read or checked by the project team.", "descriptionTa": "தமிழ் இணைய மின்னூலகக் குறிப்பு (நூல்-4472). இந்நூல் இன்னும் படித்துச் சரிபார்க்கப்படவில்லை.", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": ["royal"], "availableFormats": []},
  {"id": "D15", "titleEn": "Sacred Symmetry: The Architectural Marvels and Artistic Origins of Ardhanareeswarar Temple", "titleTa": "புனிதச் சமச்சீர்: அர்த்தநாரீஸ்வரர் கோயிலின் கட்டிடக்கலையும் கலைத் தோற்றமும்", "category": "journals", "language": "english", "descriptionEn": "Published journal paper on architecture and symbolism. Its introduction is off-topic, so check it carefully before citing.", "descriptionTa": "கட்டிடக்கலை, குறியீடுகள் பற்றிய ஆய்விதழ்க் கட்டுரை. முன்னுரை தலைப்புக்குத் தொடர்பில்லாததால், மேற்கோள் காட்டும் முன் சரிபார்க்கவும்.", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": [], "availableFormats": [], "author": "Chandrashekhar Dande & Ravindra Singh", "publicationYear": 2022},
  {"id": "D20", "titleEn": "Ardhanārīśvara in Tiruchengode, Tamil Nadu: A Case Study", "titleTa": "தமிழ்நாட்டின் திருச்செங்கோட்டில் அர்த்தநாரீஸ்வரர்: ஒரு கள ஆய்வு", "category": "research-articles", "language": "english", "descriptionEn": "MA thesis (University of Saskatchewan) based on fieldwork: the town, temple, devotional practice and religious topography.", "descriptionTa": "களப்பணி அடிப்படையிலான முதுகலை ஆய்வேடு (சஸ்காட்செவன் பல்கலைக்கழகம்): ஊர், கோயில், வழிபாட்டு முறைகள், சமய நிலப்பரப்பு.", "keywords": ["Tiruchengode", "திருச்செங்கோடு", "Arthanareeswarar", "அர்த்தநாரீஸ்வரர்"], "sourceType": "external-reference", "verificationStatus": "pending", "copyrightStatus": "unknown", "relatedHistoryIds": ["background"], "availableFormats": [], "author": "Phil Lagace", "publicationYear": 2016},
]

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
