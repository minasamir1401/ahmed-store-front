export type SeverityLevel = 'critical' | 'high' | 'medium' | 'low'

export type AuditIssue = {
  code: string
  severity: SeverityLevel
  area: string
  penalty: number
  message: string
}

export type SimilarProductMatch = {
  id: string
  title: string
  titleEn?: string | null
  brand: string
  category: string
  price: number
  url: string
  similarityScore: number
  relationType: 'potential_duplicate' | 'variant_difference' | 'related_alternative'
  tag?: 'duplicate_warning' | 'variant_difference' | 'similar_product'
  duplicateWarning?: boolean
  sameBrand: boolean
  sameCategory: boolean
  strengths: string[]
  packCounts: string[]
  form: string
  differences: string[]
}

export type ProductSeoFields = {
  seoTitle: string
  seoTitleEn: string
  title: string
  titleEn: string
  seoDesc: string
  seoDescEn: string
  seoKeywords: string
  seoKeywordsEn: string
  desc: string
  descEn: string
  imageAlt: string
  features: string
}

export type AuditProductItem = {
  id: string
  title: string
  titleEn: string
  seoTitle: string
  seoTitleEn: string
  renderedMetaTitle: string
  price: number
  image: string
  categoryId: string
  categoryName: string
  brandId: string
  brandName: string
  canonicalUrl: string
  score: number
  statusTier: 'excellent' | 'needs_improvement' | 'needs_review' | 'missing_seo'
  issues: AuditIssue[]
  issueCodes: string[]
  similarProducts: SimilarProductMatch[]
  opportunities: string[]
  currentSeo: ProductSeoFields
  schemaSummary: {
    type: string
    hasBrand: boolean
    hasSpecs: boolean
    hasFaqs: boolean
    missing: string[]
  }
}

export type AuditSummary = {
  totalProducts: number
  auditedProducts: number
  excellentProducts: number
  needsImprovementProducts: number
  missingSeoProducts: number
  duplicateContentProducts: number
  weakTitleProducts: number
  needsReviewProducts: number
  averageScore: number
}

export type SuggestionProposal = {
  seoTitle: string
  seoTitleEn: string
  seoDesc: string
  seoDescEn: string
  seoKeywords: string
  seoKeywordsEn: string
  desc: string
  descEn?: string
  imageAlt: string
  needsDescUpdate?: boolean
  features?: string
  featuresEn?: string
  usage?: string
  usageEn?: string
  ingredients?: string
  ingredientsEn?: string
  warnings?: string
  warningsEn?: string
  dosageCalculator?: any
  faqs?: any
}

export type InternalLinkSuggestion = {
  type: 'category' | 'brand' | 'similar_product' | 'variant_product' | 'duplicate_warning' | 'health_tip'
  url: string
  title: string
  anchor: string
}

export type OpenWebReference = {
  title: string
  link: string
  source?: string
}

export type KeywordResearchData = {
  primaryKeyword: string
  secondaryKeywords: string[]
  longTailKeywords: string[]
  searchIntent: string
  googleWebSuggestions: string[]
  googleShoppingSuggestions: string[]
  otherOpenSuggestions: string[]
  realAutocompleteKeywords: string[]
  competingCatalogPages: Array<{
    id: string
    title: string
    url: string
    relationType: string
    differences: string[]
  }>
  openWebReferences: OpenWebReference[]
  serpCompetitors: OpenWebReference[]
  relatedQuestions: string[]
  searchSourcesUsed: string[]
  dataSourceNote: string
}

export type ProposalStatus = 'none' | 'ready' | 'edited' | 'approved' | 'rejected'

export type ProductSuggestionState = {
  searchMode: 'google_open_search' | 'manual'
  sourcesUsed: string[]
  matchedLabel?: { source: string; id: string; brand: string; fullName: string; upcSku?: string } | null
  verification?: {
    matchedOfficialBottle?: boolean
    originCountry?: string
    isEgyptianBrand?: boolean
    suggestedCategory?: string
    categoryConflict?: boolean
    notice?: string | null
  } | null
  projectedAudit?: {
    score: number
    statusTier: string
    remainingIssuesCount: number
    issues?: AuditIssue[]
  } | null
  suggestion: SuggestionProposal
  suggestionHash: string
  internalLinks: InternalLinkSuggestion[]
  research: KeywordResearchData
  status: ProposalStatus
}

export type SeoHistoryItem = {
  id: string
  action: 'SEO_AUDITOR_SNAPSHOT' | 'SEO_AUDITOR_ROLLBACK'
  productId: string
  productTitle: string
  operatorEmail: string
  batchId: string | null
  changedFields: string[]
  snapshotBefore: Record<string, string | null>
  appliedAfter: Record<string, string | null>
  reverted: boolean
  revertedAt: string | null
  createdAt: string
}

export type SeoSettingsState = {
  seo_search_country: string
  seo_enable_google_web: boolean
  seo_enable_google_shop: boolean
  seo_enable_ddg: boolean
  seo_enable_yahoo: boolean
  seo_enable_wiki_news: boolean
  searchMode?: string
}

export const ISSUE_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'جميع المشاكل' },
  { value: 'missing_seo', label: 'بدون بيانات SEO' },
  { value: 'missing_meta_desc', label: 'Meta Description مفقود' },
  { value: 'long_meta_desc', label: 'Meta Description طويل (>165)' },
  { value: 'short_meta_desc', label: 'Meta Description قصير (<100)' },
  { value: 'weak_meta_title', label: 'Meta Title ضعيف' },
  { value: 'long_meta_title', label: 'Meta Title طويل (>72)' },
  { value: 'duplicate_title', label: 'عنوان مكرر' },
  { value: 'duplicate_meta_desc', label: 'وصف ميتا مكرر' },
  { value: 'duplicate_content', label: 'محتوى وصف مكرر' },
  { value: 'boilerplate_content', label: 'وصف قالب افتراضي' },
  { value: 'weak_content', label: 'وصف منتج ضعيف/قصير' },
  { value: 'keyword_stuffing', label: 'حشو كلمات مفتاحية' },
  { value: 'irrelevant_keywords', label: 'كلمات مفتاحية غير مناسبة' },
  { value: 'missing_image_alt', label: 'Image ALT مفقود' },
  { value: 'weak_image_alt', label: 'Image ALT ضعيف' },
  { value: 'incomplete_structured_data', label: 'نقص بيانات Schema' },
  { value: 'potential_duplicate_product', label: 'منتجات متطابقة محتملة' },
  { value: 'keyword_opportunity', label: 'فرص تحسين كلمات مفتاحية' },
  { value: 'mismatch_form_usage', label: 'تضارب الشكل الصيدلاني والجرعة' },
  { value: 'mismatch_chemical_variant', label: 'تعارض الصورة الكيميائية للمكون' },
  { value: 'mismatch_pack_count_servings', label: 'تناقض حجم العبوة وعدد الحصص' },
  { value: 'mismatch_category', label: 'تضارب التصنيف التغذوي' },
  { value: 'mismatch_origin_country', label: 'تضارب بلد المنشأ والماركة' },
  { value: 'mismatch_placeholder_brand', label: 'وجود ماركة وهمية (Other)' },
  { value: 'mismatch_vegan_ingredients', label: 'تضارب المكونات النباتية' },
  { value: 'mismatch_cross_brand', label: 'تداخل علامات تجارية' },
]

export function hasSeoProblems(item: Pick<AuditProductItem, 'statusTier' | 'score' | 'issues'>): boolean {
  return (
    item.statusTier !== 'excellent' ||
    item.score < 85 ||
    (item.issues || []).some(
      (iss) => iss.severity === 'critical' || iss.severity === 'high' || iss.code?.startsWith('mismatch_')
    )
  )
}
