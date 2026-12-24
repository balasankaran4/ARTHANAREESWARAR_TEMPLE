export type HistoryChapterId =
  | 'background'
  | 'inscriptions'
  | 'royal'
  | 'architecture'
  | 'literature'
  | 'photographs'
  | 'oral'

export type HistoryEntry = {
  id: string
  slug: string
  chapter: HistoryChapterId
  titleEn: string
  titleTa: string
  summaryEn: string
  summaryTa: string
  contentEn: string
  contentTa: string
  originalTamil?: string
  date?: string
  datePrecision?: 'year' | 'decade' | 'century' | 'period'
  image?: string
  imageCaption?: string
  audio?: string
  sourceIds: string[]
  verificationStatus: 'verified' | 'pending' | 'disputed'
  contentType:
    | 'documented-history'
    | 'inscription'
    | 'traditional-narrative'
    | 'literature'
    | 'oral-history'
    | 'photograph'
  relatedEntries: string[]
}

export const historyChapters: Array<{
  id: HistoryChapterId
  titleEn: string
  titleTa: string
  type: HistoryEntry['contentType']
}> = [
  { id: 'background', titleEn: 'Historical Background', titleTa: 'வரலாற்றுப் பின்னணி', type: 'documented-history' },
  { id: 'inscriptions', titleEn: 'Historical Inscriptions', titleTa: 'வரலாற்றுக் கல்வெட்டுகள்', type: 'inscription' },
  { id: 'royal', titleEn: 'Royal Contributions', titleTa: 'அரச ஆதரவுகள்', type: 'documented-history' },
  { id: 'architecture', titleEn: 'Architecture Through Time', titleTa: 'காலப்போக்கில் கட்டிடக்கலை', type: 'documented-history' },
  { id: 'literature', titleEn: 'Literary References', titleTa: 'இலக்கியக் குறிப்புகள்', type: 'literature' },
  { id: 'photographs', titleEn: 'Historical Photographs', titleTa: 'வரலாற்றுப் புகைப்படங்கள்', type: 'photograph' },
  { id: 'oral', titleEn: 'Oral History', titleTa: 'வாய்மொழி வரலாறு', type: 'oral-history' },
]

// Deliberately empty until source material is supplied and reviewed. The page renders
// the chapter structure as clearly marked development placeholders in the meantime.
export const historyEntries: HistoryEntry[] = []
