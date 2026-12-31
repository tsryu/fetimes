export interface Article {
  id: string;
  title: string;
  originalTitle: string;
  source: string;
  url: string;
  publishedAt?: string;
  /** 3~5줄 요약. 한 항목이 한 줄 */
  summary: string[];
  /** 원문 전체를 읽지 못하고 공개된 소개글만 보고 요약한 글 */
  excerptOnly?: boolean;
}

export interface TopicSection {
  id: string;
  name: string;
  /** Slack 알림에 쓰는 한두 문장 소개 */
  brief?: string;
  articles: Article[];
}

export interface Issue {
  date: string;
  no: number;
  publishedAt: string;
  headline: string;
  sections: TopicSection[];
}

export interface IssueRef {
  date: string;
  no: number;
  count: number;
}
