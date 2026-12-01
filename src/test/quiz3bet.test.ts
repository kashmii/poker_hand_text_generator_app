import { describe, it, expect } from 'vitest';
import type { HandMix } from '../types/quiz3bet';
import {
  HERO_POSITIONS,
  MATCHUPS,
  matchupsForHero,
  classify,
  correctActions,
  generateQuestion,
  getMix,
  judge,
  quizCandidates,
  showsMix,
} from '../utils/quiz3bet';

const mix = (raise: number, call: number, fold: number): HandMix => ({ raise, call, fold });

describe('getMix (BTN_vs_CO)', () => {
  it('表にあるハンドの混合を返す', () => {
    expect(getMix('BTN_vs_CO', 'AA')).toEqual(mix(100, 0, 0));
    expect(getMix('BTN_vs_CO', 'AJs')).toEqual(mix(50, 50, 0));
    expect(getMix('BTN_vs_CO', '76s')).toEqual(mix(25, 25, 50));
  });

  it('表に無いハンドは fold 100%', () => {
    expect(getMix('BTN_vs_CO', '72o')).toEqual(mix(0, 0, 100));
    expect(getMix('BTN_vs_CO', 'J4o')).toEqual(mix(0, 0, 100));
  });
});

describe('classify', () => {
  it('単独 100% はそのアクション', () => {
    expect(classify(mix(100, 0, 0))).toBe('raise');
    expect(classify(mix(0, 100, 0))).toBe('call');
    expect(classify(mix(0, 0, 100))).toBe('fold');
  });

  it('raise + call（fold なし）は raise-or-call', () => {
    expect(classify(mix(50, 50, 0))).toBe('raise-or-call');
    expect(classify(mix(25, 75, 0))).toBe('raise-or-call');
  });

  it('call + fold（raise なし）は call-or-fold', () => {
    expect(classify(mix(0, 25, 75))).toBe('call-or-fold');
  });

  it('raise + fold（call なし）は raise-or-fold', () => {
    expect(classify(mix(50, 0, 50))).toBe('raise-or-fold');
  });

  it('3 色すべては mixed-all', () => {
    expect(classify(mix(25, 25, 50))).toBe('mixed-all');
  });
});

describe('correctActions', () => {
  it('raise-or-call のみ 2 アクション正解', () => {
    expect(correctActions('raise-or-call')).toEqual(['raise', 'call']);
  });

  it('単独カテゴリは 1 アクション', () => {
    expect(correctActions('raise')).toEqual(['raise']);
    expect(correctActions('call')).toEqual(['call']);
  });

  it('混合（call-or-fold / raise-or-fold / mixed-all）はすべて fold 正解', () => {
    expect(correctActions('call-or-fold')).toEqual(['fold']);
    expect(correctActions('raise-or-fold')).toEqual(['fold']);
    expect(correctActions('mixed-all')).toEqual(['fold']);
    expect(correctActions('fold')).toEqual(['fold']);
  });
});

describe('judge', () => {
  const q = (hc: string) => generateQuestionFor(hc);

  it('raise-or-call は 3bet でもコールでも正解、fold は不正解', () => {
    const question = q('AJs'); // mix 50/50/0
    expect(judge(question, 'raise').correct).toBe(true);
    expect(judge(question, 'call').correct).toBe(true);
    expect(judge(question, 'fold').correct).toBe(false);
  });

  it('mixed-all は fold のみ正解', () => {
    const question = q('76s'); // mix 25/25/50
    expect(judge(question, 'fold').correct).toBe(true);
    expect(judge(question, 'raise').correct).toBe(false);
    expect(judge(question, 'call').correct).toBe(false);
  });

  it('pure raise は 3bet のみ正解', () => {
    const question = q('AA');
    expect(judge(question, 'raise').correct).toBe(true);
    expect(judge(question, 'call').correct).toBe(false);
  });
});

describe('showsMix', () => {
  it('call-or-fold は割合を出さない', () => {
    expect(showsMix('call-or-fold', mix(0, 75, 25))).toBe(false);
  });

  it('raise-or-fold は 3bet の方が多いときだけ出す', () => {
    expect(showsMix('raise-or-fold', mix(75, 0, 25))).toBe(true);
    expect(showsMix('raise-or-fold', mix(50, 0, 50))).toBe(false);
    expect(showsMix('raise-or-fold', mix(25, 0, 75))).toBe(false);
  });

  it('それ以外は出す', () => {
    expect(showsMix('raise-or-call', mix(50, 50, 0))).toBe(true);
    expect(showsMix('mixed-all', mix(25, 25, 50))).toBe(true);
    expect(showsMix('raise', mix(100, 0, 0))).toBe(true);
  });
});

describe('quizCandidates', () => {
  const btnVsCo = quizCandidates('BTN_vs_CO');

  it('同じカテゴリに囲まれた自明なハンドは出さない', () => {
    for (const hc of ['AA', 'KK', 'AKs', '72o', 'J4o']) {
      expect(btnVsCo).not.toContain(hc);
    }
  });

  it('混合戦略のハンドは出す', () => {
    expect(btnVsCo).toContain('76s'); // 3択
    expect(btnVsCo).toContain('AJs'); // 3bet/コール
    expect(btnVsCo).toContain('22'); // コール/フォールド
  });

  it('100% でも境界にあるハンドは出す', () => {
    expect(getMix('BTN_vs_CO', 'KTo')).toEqual(mix(0, 0, 100));
    expect(btnVsCo).toContain('KTo'); // 隣の KJo が 3bet/フォールド
    expect(getMix('BTN_vs_CO', 'AQs')).toEqual(mix(100, 0, 0));
    expect(btnVsCo).toContain('AQs'); // 隣の AJs が 3bet/コール
  });

  it('全マッチアップで出題対象がある', () => {
    for (const m of MATCHUPS) {
      expect(quizCandidates(m).length).toBeGreaterThan(0);
    }
  });
});

describe('matchupsForHero', () => {
  it('all は全マッチアップ', () => {
    expect(matchupsForHero('all')).toEqual(MATCHUPS);
  });

  it('自分のポジションのマッチアップだけに絞る', () => {
    expect(matchupsForHero('HJ')).toEqual(['HJ_vs_UTG']);
    expect([...matchupsForHero('BB')].sort()).toEqual(
      ['BB_vs_UTG', 'BB_vs_HJ', 'BB_vs_CO', 'BB_vs_BTN', 'BB_vs_SB'].sort(),
    );
  });

  it('選べるポジションはどれも出題対象がある', () => {
    for (const hero of HERO_POSITIONS) {
      expect(matchupsForHero(hero).length).toBeGreaterThan(0);
    }
  });
});

describe('generateQuestion', () => {
  it('指定したマッチアップの出題対象から出す', () => {
    for (let i = 0; i < 50; i++) {
      const q = generateQuestion(Math.random, ['BB_vs_BTN']);
      expect(q.matchup).toBe('BB_vs_BTN');
      expect(quizCandidates('BB_vs_BTN')).toContain(q.handClass);
    }
  });

  it('クラス・混合・カテゴリが一致し、出題対象から選ばれる', () => {
    for (let i = 0; i < 50; i++) {
      const q = generateQuestion();
      expect(quizCandidates(q.matchup)).toContain(q.handClass);
      expect(q.mix).toEqual(getMix(q.matchup, q.handClass));
      expect(q.verdict).toBe(classify(q.mix));
    }
  });
});

/** 指定ハンドクラスの出題を作る（judge テスト用。mix/verdict は本番ロジックで導出） */
function generateQuestionFor(handClass: string) {
  const mixv = getMix('BTN_vs_CO', handClass);
  return {
    matchup: 'BTN_vs_CO' as const,
    handClass,
    mix: mixv,
    verdict: classify(mixv),
  };
}
