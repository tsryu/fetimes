import { useCallback, useEffect, useRef, useState } from 'react';
import { ArticleItem } from './ArticleItem';
import { fetchIssue, formatDate } from './issues';
import type { Issue, IssueRef } from './types';

interface IssuePageProps {
  issueRef: IssueRef;
  /** 지금 보는 장과 바로 옆 장만 미리 받는다 */
  shouldLoad: boolean;
  kicker?: (category: string, page: number) => string;
  onResize: () => void;
}

export function IssuePage({
  issueRef,
  shouldLoad,
  kicker,
  onResize,
}: IssuePageProps) {
  const { date, no, count } = issueRef;
  const [issue, setIssue] = useState<Issue>();
  const [hasFailed, setHasFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    setHasFailed(false);
    fetchIssue(date).then(setIssue, () => setHasFailed(true));
  }, [date]);

  useEffect(() => {
    if (shouldLoad) load();
  }, [shouldLoad, load]);

  // 내용을 받거나 요약을 펼치면 종이 높이를 다시 맞춘다
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(onResize);
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onResize]);

  return (
    <div ref={ref}>
      {kicker && <div className="category-kicker">{kicker('news', no)}</div>}
      <h2 className="category-title">{formatDate(date)}</h2>
      {issue ? (
        <>
          <p className="issue-lede">
            <span className="issue-no">
              제{no}호 · {count}건
            </span>
            {issue.headline}
          </p>
          <div className="grid-container" data-sections={issue.sections.length}>
            {issue.sections.map(section => (
              <section key={section.id} className={`column ${section.id}`}>
                <h3 className="headline">
                  <span className="text">{section.name}</span>
                </h3>
                {section.articles.map(article => (
                  <ArticleItem
                    key={article.id}
                    article={article}
                    idPrefix={date}
                  />
                ))}
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="issue-status" role="status">
          {hasFailed ? (
            <>
              <p>이 호를 불러오지 못했습니다.</p>
              <button type="button" className="toggle-button" onClick={load}>
                다시 시도
              </button>
            </>
          ) : (
            <p>신문을 펼치는 중입니다…</p>
          )}
        </div>
      )}
    </div>
  );
}
