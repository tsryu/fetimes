import '@fontsource/league-gothic/400.css';
import '@fontsource/do-hyeon/400.css';
import './rdr.css';
import { pageTurn } from '../transitions';
import type { Theme } from '../types';

export const rdr: Theme = {
  id: 'rdr',
  label: 'Red Dead',
  themeColor: '#17100b',
  transition: pageTurn,
  copy: {
    title: 'FETIMES',
    kicker: (category, page) => `FETimes & Co. – ${category} – No. ${page}`,
  },
};
