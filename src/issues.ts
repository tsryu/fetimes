import type { Issue, IssueRef } from './types';

const BASE = `${process.env.PUBLIC_URL}/issues`;

async function getJson<T>(path: string): Promise<T> {
  // 발행 직후에도 새 호가 보이도록 항상 서버에 바뀐 것이 있는지 묻는다
  const response = await fetch(`${BASE}/${path}`, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.json();
}

/** 오래된 호부터. 왼쪽으로 넘기면 과거, 오른쪽으로 넘기면 최신 */
export async function fetchIssueRefs(): Promise<IssueRef[]> {
  const { issues } = await getJson<{ issues: IssueRef[] }>('index.json');
  return [...issues].sort((a, b) => a.date.localeCompare(b.date));
}

const cache = new Map<string, Promise<Issue>>();

export function fetchIssue(date: string): Promise<Issue> {
  const cached = cache.get(date);
  if (cached) return cached;
  const request = getJson<Issue>(`${date}.json`);
  cache.set(date, request);
  // 실패한 요청은 남겨두지 않아야 다시 시도할 수 있다
  request.catch(() => cache.delete(date));
  return request;
}

const toDate = (date: string) => new Date(`${date}T00:00:00+09:00`);

export const formatDate = (date: string) =>
  toDate(date).toLocaleDateString('ko-KR', {
    dateStyle: 'full',
    timeZone: 'Asia/Seoul',
  });

export const formatMonth = (date: string) =>
  toDate(date).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    timeZone: 'Asia/Seoul',
  });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleString('ko-KR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Seoul',
  });
