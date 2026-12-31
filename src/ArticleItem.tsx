import { useState } from 'react';
import type { Article } from './types';

interface ArticleItemProps {
  article: Article;
  /** 같은 글이 다른 날짜에 있어도 겹치지 않는 id 접두사 */
  idPrefix: string;
}

/** 제목을 누르면 요약이 펼쳐지고, 원문은 "자세히 보기"로만 연다 */
export function ArticleItem({ article, idPrefix }: ArticleItemProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { id, title, originalTitle, source, url, summary, excerptOnly } =
    article;
  const buttonId = `${idPrefix}-${id}-title`;
  const panelId = `${idPrefix}-${id}-summary`;

  return (
    <article className="story">
      <h4 className="story-heading">
        <button
          type="button"
          id={buttonId}
          className="story-toggle"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className="story-title">{title}</span>
          <span className="story-source">{source}</span>
          <span className="story-mark" aria-hidden="true" />
        </button>
      </h4>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        className="story-panel"
        data-open={isOpen}
      >
        <div className="story-body">
          {summary.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {originalTitle !== title && (
            <p className="story-original">
              원제: <cite>{originalTitle}</cite>
            </p>
          )}
          {excerptOnly && (
            <p className="story-original">
              공개된 소개글을 바탕으로 요약했습니다.
            </p>
          )}
          <a
            className="toggle-button"
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            자세히 보기
            <span className="sr-only">: {title} (원문, 새 창)</span>
          </a>
        </div>
      </div>
    </article>
  );
}
