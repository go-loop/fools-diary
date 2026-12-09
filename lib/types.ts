export type Role = 'admin' | 'editor' | 'author';
export type Status = 'draft' | 'pending' | 'scheduled' | 'published' | 'trash';
export type Dict<T = any> = Record<string, T>;

export interface BlockStyle {
  align?: string; mt?: number; mb?: number; pt?: number; pb?: number;
  bg?: string; color?: string; border?: string; radius?: number;
  fontSize?: number; fontFamily?: string; maxWidth?: number;
  className?: string; anchor?: string; hide?: 'none' | 'mobile' | 'desktop';
  /** Declarations only (e.g. "letter-spacing: .05em; opacity: .8"). Sanitised on render. */
  css?: string;
}
export interface Block { id: string; type: string; attrs: Dict; children?: Block[]; style?: BlockStyle }
export interface Seo { title?: string; description?: string; canonical?: string; ogImage?: string; noindex?: boolean; nofollow?: boolean; keywords?: string }
export interface PostDesign {
  template?: string; header?: 'default' | 'transparent' | 'hidden'; footer?: 'default' | 'hidden';
  width?: number; bg?: string; color?: string; accent?: string; fontBody?: string; fontHeading?: string;
  hideTitle?: boolean; hideMeta?: boolean; showToc?: 'default' | 'yes' | 'no'; numberSections?: 'default' | 'yes' | 'no';
}
export interface FeaturedImage { url: string; alt?: string; width?: number; height?: number; mediaId?: string }
export interface Post {
  id: string; type: 'post' | 'page'; title: string; slug: string; status: Status; excerpt: string;
  blocks: Block[]; authorId: string; authorName: string;
  categoryIds: string[]; categorySlugs: string[]; tagIds: string[]; tagSlugs: string[];
  featured?: FeaturedImage | null; publishAt?: number | null; publishedAt?: number | null;
  createdAt: number; updatedAt: number; updatedBy?: string;
  seo: Seo; design: PostDesign; mathMacros?: string;
  wordCount: number; readingTime: number; searchText: string;
  /** Reader features (all optional so existing documents keep working). */
  allowComments?: boolean; lang?: string; translationOf?: string;
  seriesName?: string; seriesSlug?: string; seriesPart?: number | null;
}
export type PostMeta = Omit<Post, 'blocks' | 'searchText'>;
export interface Term { id: string; name: string; slug: string; description?: string; parentId?: string | null }
export interface Media {
  id: string; name: string; url: string; path: string; contentType: string; size: number;
  width?: number; height?: number; alt?: string; title?: string; caption?: string; uploadedBy: string; createdAt: number;
}
export interface ReusableBlock { id: string; title: string; blocks: Block[]; updatedAt: number }
export interface MenuItem { id: string; label: string; href: string; newTab?: boolean; children?: MenuItem[] }
export interface Widget { id: string; type: 'text' | 'menu' | 'recent' | 'categories' | 'tags' | 'search' | 'reusable' | 'subscribe'; title?: string; html?: string; menu?: 'primary' | 'footer'; count?: number; ref?: string }

export interface Palette { bg: string; surface: string; text: string; muted: string; primary: string; primaryText: string; accent: string; border: string; link: string; code: string; mark: string }
export interface Theme {
  name: string; mode: 'light' | 'dark' | 'auto'; light: Palette; dark: Palette;
  fonts: { body: string; heading: string; mono: string; baseSize: number; lineHeight: number; headingLineHeight: number; headingWeight: number; scale: number; letterSpacing: number; paragraphSpacing: number };
  layout: { contentWidth: number; wideWidth: number; pageWidth: number; radius: number; density: 'compact' | 'comfortable' | 'spacious'; homeLayout: 'list' | 'grid' | 'magazine' | 'compact'; cardStyle: 'plain' | 'bordered' | 'elevated'; sidebar: 'none' | 'left' | 'right' };
  math: { fontScale: number; displayMargin: number; theoremStyle: 'boxed' | 'rule' | 'plain'; qed: string };
  vars: { name: string; value: string }[];
}
export interface TheoremKind { id: string; label: string; style: 'plain' | 'definition' | 'remark' }
export interface MathPackageDef { id: string; name: string; description?: string; macros: string }
export interface MathSettings {
  macros: string; packages: string[]; customPackages: MathPackageDef[];
  output: 'htmlAndMathml' | 'html' | 'mathml'; leqno: boolean; fleqn: boolean; maxExpand: number;
  numberWithin: 'none' | 'section'; sharedCounter: boolean; numberSections: boolean; theoremKinds: TheoremKind[];
}
export interface ArticleTemplate {
  id: string; name: string; sections: string[]; width: 'content' | 'wide' | 'page';
  toc: 'none' | 'top' | 'sidebar'; titleAlign: 'left' | 'center'; titleSize: number;
}
export interface SiteSettings {
  general: { title: string; tagline: string; language: string; logoUrl: string; faviconUrl: string; footerText: string; socials: { id: string; label: string; url: string }[] };
  reading: { postsPerPage: number; homepage: 'latest' | 'page'; homepageId: string; showExcerpts: boolean; feedItems: number };
  writing: { requireReview: boolean; autosaveSeconds: number; defaultTemplate: string; hiddenBlocks: string[]; editorFont: 'theme' | 'serif' | 'sans' | 'mono'; editorWidth: number; spellcheck: boolean; matchTheme: boolean; editorCss: string };
  seo: { titleTemplate: string; description: string; ogImage: string; twitter: string; robots: string; noindexSite: boolean; googleVerification: string; bingVerification: string; jsonLd: boolean };
  header: { layout: 'classic' | 'centered' | 'split' | 'minimal'; sticky: boolean; style: 'solid' | 'blur' | 'transparent'; showSearch: boolean; showThemeToggle: boolean; showTagline: boolean; ctaLabel: string; ctaUrl: string };
  footer: { layout: 'columns' | 'centered' | 'minimal'; columns: { id: string; title: string; widgets: Widget[] }[]; showCredit: boolean };
  sidebar: { widgets: Widget[] };
  nav: { primary: MenuItem[]; footer: MenuItem[] };
  theme: Theme;
  math: MathSettings;
  templates: ArticleTemplate[];
  engagement: { comments: boolean; moderation: 'all' | 'auto'; closeAfterDays: number; blockedWords: string; notifyEmail: string; likes: boolean; views: boolean; share: boolean; progressBar: boolean; authorBox: boolean };
  analytics: { gaId: string; askConsent: boolean };
  newsletter: { enabled: boolean; heading: string; blurb: string; footerNote: string };
}
export type CommentStatus = 'pending' | 'approved' | 'spam';
export interface Comment {
  id: string; postId: string; postSlug: string; postTitle: string; parentId: string | null; name: string; email: string; body: string;
  status: CommentStatus; createdAt: number; isStaff?: boolean; ipHash?: string; avatar?: string;
}
export interface PublicComment { id: string; parentId: string | null; name: string; avatar: string; html: string; createdAt: number; isStaff: boolean }
export interface Profile { uid: string; slug: string; displayName: string; bio: string; avatar: string; website: string }
export type CodeType = 'css' | 'js' | 'html';
export type CodeLocation = 'head' | 'body-start' | 'footer' | 'inline';
export interface CodeScope { kind: 'global' | 'posts' | 'pages' | 'post' | 'category' | 'tag' | 'path'; value?: string }
export interface CodeEntry {
  id: string; name: string; type: CodeType; location: CodeLocation; scope: CodeScope; enabled: boolean; priority: number;
  content: string; draft?: string | null; version: number; updatedAt: number; updatedBy?: string; publishedAt?: number;
}
export interface CodeVersion { id: string; content: string; note?: string; by?: string; at: number; version: number }
