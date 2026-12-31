import type { Swiper as SwiperInstance } from 'swiper';
import { Swiper, SwiperSlide, SwiperRef } from 'swiper/react';
import { A11y, EffectCreative, Keyboard, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/effect-creative';
import { ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import { ArchiveSelect } from './ArchiveSelect';
import { ColorModeToggle } from './ColorModeToggle';
import { IssuePage } from './IssuePage';
import { ThemeSwitcher } from './ThemeSwitcher';
import usePullToRefresh from './hook/usePullToRefresh';
import { fetchIssueRefs, formatDate } from './issues';
import { Theme } from './themes';
import { revealWhenFontsReady } from './themes/fontGate';
import { PagePeel } from './themes/pagePeel';
import type { IssueRef } from './types';

const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches;
const currentYear = new Date().getFullYear();

/** 주소의 ?date= 와 같은 호. 없으면 가장 최근 호 */
function initialIndex(refs: IssueRef[]): number {
  const date = new URLSearchParams(window.location.search).get('date');
  const found = refs.findIndex(ref => ref.date === date);
  return found === -1 ? refs.length - 1 : found;
}

/** 보고 있는 호를 주소에 남겨 그대로 공유할 수 있게 한다 */
function syncLocation(refs: IssueRef[], index: number): void {
  const url = new URL(window.location.href);
  if (index === refs.length - 1) url.searchParams.delete('date');
  else url.searchParams.set('date', refs[index].date);
  window.history.replaceState(null, '', url);
  document.title = `${formatDate(refs[index].date)} | FETimes`;
}

interface AppProps {
  theme: Theme;
}

function App({ theme }: AppProps): ReactElement {
  const { title, ears, kicker } = theme.copy;
  usePullToRefresh();
  const refSwiper = useRef<SwiperRef>(null);
  const [refs, setRefs] = useState<IssueRef[]>();
  const [hasFailed, setHasFailed] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    fetchIssueRefs().then(
      loaded => {
        setIndex(Math.max(initialIndex(loaded), 0));
        setRefs(loaded);
      },
      () => setHasFailed(true),
    );
  }, []);

  useEffect(() => {
    if (refs?.length) syncLocation(refs, index);
  }, [refs, index]);

  const updateHeight = useCallback((): void => {
    refSwiper.current?.swiper?.updateAutoHeight(0);
  }, []);

  // 웹폰트가 적용되면 줄 높이가 바뀌므로 다시 잰 뒤에 화면을 보여준다
  const isReady = Boolean(refs) || hasFailed;
  useEffect(() => {
    if (isReady) revealWhenFontsReady(updateHeight);
  }, [isReady, updateHeight]);

  return (
    <div className="page">
      <div className="head">
        <header className="masthead">
          {ears && <div className="masthead-ear">{ears[0]}</div>}
          <h1 className="title">
            <a href={`${process.env.PUBLIC_URL}/`}>{title}</a>
          </h1>
          {ears && <div className="masthead-ear">{ears[1]}</div>}
          {theme.darkThemeColor && <ColorModeToggle theme={theme} />}
        </header>
        <div className="subhead">
          {refs?.length ? (
            <ArchiveSelect
              refs={refs}
              index={index}
              onSelect={i => refSwiper.current?.swiper.slideTo(i)}
            />
          ) : (
            <span />
          )}
          <span>매일 아침 8시 발행</span>
        </div>
      </div>
      <main>
        {refs?.length ? (
          <Swiper
            ref={refSwiper}
            autoHeight={true}
            navigation={true}
            keyboard={{ enabled: true }}
            a11y={{
              prevSlideMessage: '이전 날짜',
              nextSlideMessage: '다음 날짜',
              firstSlideMessage: '첫 호입니다',
              lastSlideMessage: '최신 호입니다',
            }}
            modules={[A11y, Keyboard, Navigation, EffectCreative, PagePeel]}
            initialSlide={index}
            // 첫 호와 최신 호의 바깥쪽에는 넘길 장이 없다
            resistanceRatio={0}
            onSlideChange={(swiper: SwiperInstance) =>
              setIndex(swiper.activeIndex)
            }
            {...theme.transition}
            {...(prefersReducedMotion && { speed: 0 })}
          >
            {refs.map((ref, i) => (
              <SwiperSlide key={ref.date}>
                <IssuePage
                  issueRef={ref}
                  shouldLoad={Math.abs(i - index) <= 1}
                  kicker={kicker}
                  onResize={updateHeight}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        ) : (
          <p className="issue-status" role="status">
            {hasFailed && '발행 목록을 불러오지 못했습니다. 새로고침해 주세요.'}
            {refs && '첫 호를 준비하고 있습니다.'}
          </p>
        )}
      </main>
      <footer className="footer">
        <div className="copyright">ⓒ {currentYear} Plainbear.</div>
        <div className="request">
          AI가 고르고 요약한 소식입니다. 정확한 내용은 원문에서 확인해 주세요.
        </div>
        <div className="request">
          링크 삭제 요청은{' '}
          <a href="mailto:plainbear.adm@gmail.com">plainbear.adm@gmail.com</a>로
          부탁드립니다.
        </div>
        {process.env.NODE_ENV === 'development' && (
          <ThemeSwitcher current={theme.id} />
        )}
      </footer>
    </div>
  );
}

export default App;
