import { RANKS } from './card';
import type {
  HandClass,
  HandMix,
  HeroPosition,
  Matchup,
  QuizAction,
  Quiz3betQuestion,
  Quiz3betResult,
  Verdict,
} from '../types/quiz3bet';
import { MIX_TABLES } from './quiz3betMix';

/** 表に無いハンドのデフォルト（fold 100%） */
const FOLD_ONLY: HandMix = { raise: 0, call: 0, fold: 100 };

/** マッチアップとハンドクラスから混合戦略を返す（未定義は fold 100%） */
export function getMix(matchup: Matchup, handClass: HandClass): HandMix {
  return MIX_TABLES[matchup][handClass] ?? FOLD_ONLY;
}

/** 混合戦略から採点カテゴリを導出する */
export function classify(mix: HandMix): Verdict {
  if (mix.raise === 100) return 'raise';
  if (mix.call === 100) return 'call';
  if (mix.fold === 100) return 'fold';
  const r = mix.raise > 0;
  const c = mix.call > 0;
  const f = mix.fold > 0;
  if (r && c && f) return 'mixed-all';
  if (r && c) return 'raise-or-call';
  if (c && f) return 'call-or-fold';
  if (r && f) return 'raise-or-fold';
  return 'fold';
}

/**
 * 正解とみなすアクションの集合。
 * raise-or-call のみ 2 つ正解、それ以外は単一。
 * 混合（call-or-fold / raise-or-fold / mixed-all）は低レート方針で fold を正解とする。
 */
export function correctActions(verdict: Verdict): QuizAction[] {
  switch (verdict) {
    case 'raise':
      return ['raise'];
    case 'call':
      return ['call'];
    case 'raise-or-call':
      return ['raise', 'call'];
    default:
      return ['fold'];
  }
}

/**
 * 答え合わせで混合の割合を出すか。
 * フォールドだけを正解にする混合（call-or-fold / raise-or-fold）は判定とずれて見えるので基本は出さない。
 * ただし 3bet の方が多い raise-or-fold（例: 3bet 75%・フォールド 25%）は、実際の頻度として出す。
 */
export function showsMix(verdict: Verdict, mix: HandMix): boolean {
  if (verdict === 'call-or-fold') return false;
  if (verdict === 'raise-or-fold') return mix.raise > mix.fold;
  return true;
}

/** データのあるマッチアップ一覧 */
export const MATCHUPS = Object.keys(MIX_TABLES) as Matchup[];

/** 選べる自分のポジション（アクション順） */
export const HERO_POSITIONS: HeroPosition[] = ['HJ', 'CO', 'BTN', 'SB', 'BB'];

/** 自分のポジションで出題するマッチアップを絞る（'all' は全部） */
export function matchupsForHero(hero: HeroPosition | 'all'): Matchup[] {
  if (hero === 'all') return MATCHUPS;
  return MATCHUPS.filter((m) => m.startsWith(`${hero}_vs_`));
}

/**
 * 13x13 のレンジ表の (行, 列) にあるハンドクラス。
 * 対角がペア、右上がスーテッド、左下がオフスート（RANKS の並び = 強い順）。
 */
function handClassAt(row: number, col: number): HandClass {
  if (row === col) return `${RANKS[row]}${RANKS[col]}`;
  return row < col ? `${RANKS[row]}${RANKS[col]}s` : `${RANKS[col]}${RANKS[row]}o`;
}

/** ペア / スーテッド / オフスートの区別 */
function cellKind(row: number, col: number): 'pair' | 'suited' | 'offsuit' {
  if (row === col) return 'pair';
  return row < col ? 'suited' : 'offsuit';
}

/**
 * 出題対象のハンド（判断が際どいハンド）を返す。
 * - 混合戦略のハンド（どれか 1 アクションが 100% ではない）
 * - 100% のハンドでも、レンジ表で隣り合う同じ種類のハンドとカテゴリが違うもの（境界）
 * 隣は、ペアならペア（斜め）、スーテッド・オフスートは上下左右の同じ種類だけを比べる。
 * AA や 72o のように同じカテゴリに囲まれたハンドは対象外になる。
 */
export function quizCandidates(matchup: Matchup): HandClass[] {
  const verdictAt = (r: number, c: number) => classify(getMix(matchup, handClassAt(r, c)));
  const result: HandClass[] = [];
  for (let r = 0; r < 13; r++) {
    for (let c = 0; c < 13; c++) {
      const v = verdictAt(r, c);
      const mixed = v !== 'raise' && v !== 'call' && v !== 'fold';
      const kind = cellKind(r, c);
      const dirs: [number, number][] =
        kind === 'pair' ? [[1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const onEdge = dirs.some(([dr, dc]) => {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr > 12 || nc < 0 || nc > 12) return false;
        return cellKind(nr, nc) === kind && verdictAt(nr, nc) !== v;
      });
      if (mixed || onEdge) result.push(handClassAt(r, c));
    }
  }
  return result;
}

/** 配列からランダムに 1 つ選ぶ */
function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

/** ランダムに 1 問出題する（マッチアップと、その出題対象ハンドからランダム） */
export function generateQuestion(
  rng: () => number = Math.random,
  matchups: readonly Matchup[] = MATCHUPS,
): Quiz3betQuestion {
  const matchup = pick(matchups, rng);
  const handClass = pick(quizCandidates(matchup), rng);
  const mix = getMix(matchup, handClass);
  return { matchup, handClass, mix, verdict: classify(mix) };
}

/** 回答を採点する */
export function judge(question: Quiz3betQuestion, answer: QuizAction): Quiz3betResult {
  const correct = correctActions(question.verdict).includes(answer);
  return { question, answer, correct };
}
