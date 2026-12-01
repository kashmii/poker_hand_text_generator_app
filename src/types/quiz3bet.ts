/** 3bet クイズの回答・アクション（3bet / コール / フォールド） */
export type QuizAction = 'raise' | 'call' | 'fold';

/** ポジションの組み合わせ（自分 vs オープンした相手） */
export type Matchup =
  | 'BTN_vs_CO'
  | 'HJ_vs_UTG'
  | 'CO_vs_UTG'
  | 'BTN_vs_UTG'
  | 'SB_vs_UTG'
  | 'BB_vs_UTG'
  | 'SB_vs_BTN'
  | 'BB_vs_BTN'
  | 'SB_vs_CO'
  | 'BB_vs_CO'
  | 'BB_vs_SB'
  | 'CO_vs_HJ'
  | 'BTN_vs_HJ'
  | 'SB_vs_HJ'
  | 'BB_vs_HJ';

/** 自分（3bet する側）のポジション */
export type HeroPosition = 'HJ' | 'CO' | 'BTN' | 'SB' | 'BB';

/**
 * 169 のハンドクラス表記。
 * - ペア: 'AA' / 'KK' / '22' ...
 * - スーテッド: 'AKs' / 'KQs' ...（強いランクが先）
 * - オフスート: 'AKo' / 'KQo' ...（強いランクが先）
 */
export type HandClass = string;

/** ソルバーの混合戦略（各アクションの割合%、合計100・25刻み） */
export interface HandMix {
  raise: number;
  call: number;
  fold: number;
}

/**
 * ハンドの判定カテゴリ（低レートライブ向けの採点ルール）。
 * - raise          : 3bet のみ正解
 * - call           : コールのみ正解
 * - fold           : フォールドのみ正解
 * - raise-or-call  : 3bet でもコールでも正解（回答後に%を表示）
 * - call-or-fold   : フォールドが正解（コールもありうる）
 * - raise-or-fold  : フォールドが正解（ソルバー上は 3bet もあり＝ブラフ候補）
 * - mixed-all      : フォールドが正解（3bet・コール・フォールドすべてありうる）
 */
export type Verdict =
  | 'raise'
  | 'call'
  | 'fold'
  | 'raise-or-call'
  | 'call-or-fold'
  | 'raise-or-fold'
  | 'mixed-all';

/** 出題 1 問 */
export interface Quiz3betQuestion {
  matchup: Matchup;
  /** 出題するハンド（'K9s' / 'K9o' / '33' のような 169 クラス表記） */
  handClass: HandClass;
  /** そのハンドの混合戦略 */
  mix: HandMix;
  /** 採点カテゴリ */
  verdict: Verdict;
}

/** 1 問の採点結果 */
export interface Quiz3betResult {
  question: Quiz3betQuestion;
  answer: QuizAction;
  correct: boolean;
}
