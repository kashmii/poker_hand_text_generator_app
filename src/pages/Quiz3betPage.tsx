import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import type {
  HandMix,
  HeroPosition,
  QuizAction,
  Quiz3betQuestion,
  Quiz3betResult,
  Verdict,
} from '../types/quiz3bet';
import {
  HERO_POSITIONS,
  correctActions,
  generateQuestion,
  judge,
  matchupsForHero,
  showsMix,
} from '../utils/quiz3bet';

/** 回答アクションの日本語ラベル */
const ACTION_LABEL: Record<QuizAction, string> = {
  raise: '3bet',
  call: 'コール',
  fold: 'フォールド',
};

/** マッチアップの表示（自分 / 相手オープン） */
const MATCHUP_LABEL: Record<Quiz3betQuestion['matchup'], { hero: string; opener: string }> = {
  BTN_vs_CO: { hero: 'BTN', opener: 'CO' },
  HJ_vs_UTG: { hero: 'HJ', opener: 'UTG' },
  CO_vs_UTG: { hero: 'CO', opener: 'UTG' },
  BTN_vs_UTG: { hero: 'BTN', opener: 'UTG' },
  SB_vs_UTG: { hero: 'SB', opener: 'UTG' },
  BB_vs_UTG: { hero: 'BB', opener: 'UTG' },
  SB_vs_BTN: { hero: 'SB', opener: 'BTN' },
  BB_vs_BTN: { hero: 'BB', opener: 'BTN' },
  SB_vs_CO: { hero: 'SB', opener: 'CO' },
  BB_vs_CO: { hero: 'BB', opener: 'CO' },
  BB_vs_SB: { hero: 'BB', opener: 'SB' },
  CO_vs_HJ: { hero: 'CO', opener: 'HJ' },
  BTN_vs_HJ: { hero: 'BTN', opener: 'HJ' },
  SB_vs_HJ: { hero: 'SB', opener: 'HJ' },
  BB_vs_HJ: { hero: 'BB', opener: 'HJ' },
};

/** カテゴリごとの補足（複数アクションが妥当なときだけ出す） */
const VERDICT_NOTE: Record<Verdict, string> = {
  raise: '',
  call: '',
  fold: '',
  'raise-or-call': '3bet でもコールでも正解',
  // 下の 2 つはフォールドだけを正解にしているので、注記も割合も出さない（判定とずれて見えるため）
  'call-or-fold': '',
  'raise-or-fold': '',
  'mixed-all': 'フォールド推奨（3bet・コール・フォールドすべてありうる）',
};

/** 正解アクションの表示（raise-or-call は2つ） */
const actionsLabel = (acts: QuizAction[]) => acts.map((a) => ACTION_LABEL[a]).join(' / ');

/** 混合戦略の内訳（0% は省略） */
const mixText = (mix: HandMix) =>
  (['raise', 'call', 'fold'] as QuizAction[])
    .filter((a) => mix[a] > 0)
    .map((a) => `${ACTION_LABEL[a]} ${mix[a]}%`)
    .join('　');

/** ハンドの表示（'K9s' / 'K9o' / '33'。スートは判断に関係ないので出さない） */
function HandView({ handClass }: { handClass: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        minWidth: 96,
        padding: '12px 18px',
        fontSize: 36,
        fontWeight: 700,
        textAlign: 'center',
        borderRadius: 'var(--radius)',
        background: 'var(--color-surface2)',
        border: '1px solid var(--color-border)',
        color: 'var(--color-text)',
      }}
    >
      {handClass}
    </span>
  );
}

const actionBtnStyle: Record<QuizAction, CSSProperties> = {
  raise: { background: 'var(--color-primary)', color: '#fff' },
  call: { background: 'var(--action-call-bg)', color: 'var(--action-call-fg)' },
  fold: { background: 'var(--action-fold-bg)', color: 'var(--action-fold-fg)' },
};

export default function Quiz3betPage() {
  // 検索エンジンに拾われないよう noindex を付ける（隠しページ）
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  // 出題する自分のポジション（'all' は全部。リロードで全部に戻る）
  const [hero, setHero] = useState<HeroPosition | 'all'>('all');
  const [question, setQuestion] = useState<Quiz3betQuestion>(() => generateQuestion());
  const [result, setResult] = useState<Quiz3betResult | null>(null);
  // セッション中の集計（メモリのみ。リロードで消える）
  const [total, setTotal] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [mistakes, setMistakes] = useState<Quiz3betResult[]>([]);

  const matchup = MATCHUP_LABEL[question.matchup];
  const accuracy = useMemo(
    () => (total > 0 ? Math.round((correctCount / total) * 100) : null),
    [total, correctCount],
  );

  const handleAnswer = (answer: QuizAction) => {
    if (result) return; // 回答後は次へ進むまで無効
    const r = judge(question, answer);
    setResult(r);
    setTotal((t) => t + 1);
    if (r.correct) setCorrectCount((c) => c + 1);
    else setMistakes((m) => [r, ...m]);
  };

  const handleNext = () => {
    setQuestion(generateQuestion(Math.random, matchupsForHero(hero)));
    setResult(null);
  };

  // ポジションを切り替える。未回答なら今の問題もすぐ差し替え、回答後なら次の問題から反映する
  const selectHero = (h: HeroPosition | 'all') => {
    setHero(h);
    if (!result) setQuestion(generateQuestion(Math.random, matchupsForHero(h)));
  };

  const resetStats = () => {
    setTotal(0);
    setCorrectCount(0);
    setMistakes([]);
  };

  const note = result ? VERDICT_NOTE[result.question.verdict] : '';

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: 16 }}>
      <h1 style={{ fontSize: 20, margin: '8px 0 16px' }}>3bet クイズ</h1>

      {/* 集計 */}
      <div
        style={{
          display: 'flex',
          gap: 16,
          padding: '10px 14px',
          marginBottom: 16,
          borderRadius: 'var(--radius)',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          fontSize: 14,
        }}
      >
        <span>正答率: <strong>{accuracy === null ? '—' : `${accuracy}%`}</strong></span>
        <span>{correctCount} / {total}</span>
        {total > 0 && (
          <button
            onClick={resetStats}
            style={{ marginLeft: 'auto', background: 'transparent', color: 'var(--color-text-muted)', border: 'none', cursor: 'pointer' }}
          >
            リセット
          </button>
        )}
      </div>

      {/* 自分のポジションの選択 */}
      <div role="group" aria-label="自分のポジション" style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {(['all', ...HERO_POSITIONS] as const).map((h) => {
          const selected = hero === h;
          return (
            <button
              key={h}
              onClick={() => selectHero(h)}
              aria-pressed={selected}
              style={{
                flex: 1,
                padding: '8px 0',
                fontSize: 14,
                fontWeight: 700,
                borderRadius: 'var(--radius)',
                cursor: 'pointer',
                border: `1px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                background: selected ? 'var(--color-primary)' : 'var(--color-surface)',
                color: selected ? '#fff' : 'var(--color-text)',
              }}
            >
              {h === 'all' ? '全部' : h}
            </button>
          );
        })}
      </div>

      {/* 出題 */}
      <div
        style={{
          padding: 20,
          borderRadius: 'var(--radius)',
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          textAlign: 'center',
        }}
      >
        <div style={{ marginBottom: 12 }}>
          <div style={{ color: 'var(--color-text-muted)' }}>
            <strong style={{ color: 'var(--color-text)' }}>{matchup.opener}</strong> がオープン
          </div>
          <div style={{ color: 'var(--color-text-muted)', marginTop: 4 }}>
            あなた <strong style={{ color: 'var(--color-text)' }}>{matchup.hero}</strong>
          </div>
        </div>
        <div style={{ margin: '12px 0 4px' }}>
          <HandView handClass={question.handClass} />
        </div>
      </div>

      {/* 回答 or 結果。答え合わせで高さが変わって下の一覧が動かないよう、高さを固定する */}
      <div data-testid="answer-area" style={{ minHeight: 240 }}>
        {!result ? (
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            {(['raise', 'call', 'fold'] as QuizAction[]).map((a) => (
              <button
                key={a}
                onClick={() => handleAnswer(a)}
                style={{
                  flex: 1,
                  padding: '16px 0',
                  fontSize: 16,
                  fontWeight: 700,
                  border: 'none',
                  borderRadius: 'var(--radius)',
                  cursor: 'pointer',
                  ...actionBtnStyle[a],
                }}
              >
                {ACTION_LABEL[a]}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ marginTop: 16, textAlign: 'center' }}>
            {/* 指を動かさずに続けられるよう、選択肢ボタンと同じ位置・高さに置く */}
            <button
              onClick={handleNext}
              style={{
                display: 'block',
                width: '100%',
                padding: '16px 0',
                fontSize: 16,
                fontWeight: 700,
                color: '#fff',
                background: 'var(--color-primary)',
                border: 'none',
                borderRadius: 'var(--radius)',
                cursor: 'pointer',
              }}
            >
              次へ
            </button>
            <div
              style={{
                marginTop: 14,
                fontSize: 18,
                fontWeight: 700,
                color: result.correct ? 'var(--color-success)' : 'var(--color-danger)',
              }}
            >
              {result.correct ? '正解' : '不正解'}
            </div>
            <div style={{ marginTop: 6, color: 'var(--color-text-muted)' }}>
              正解:{' '}
              <strong style={{ color: 'var(--color-text)' }}>
                {actionsLabel(correctActions(result.question.verdict))}
              </strong>
              {!result.correct && <> （あなた: {ACTION_LABEL[result.answer]}）</>}
            </div>
            {note && (
              <div style={{ marginTop: 4, fontSize: 13, color: 'var(--color-text-muted)' }}>{note}</div>
            )}
            {/* 混合戦略の内訳。3bet が多いのにフォールド正解のときは「実際は」と添える */}
            {showsMix(result.question.verdict, result.question.mix) && (
              <div style={{ marginTop: 10, fontSize: 14 }}>
                {result.question.verdict === 'raise-or-fold' && '実際は '}
                {mixText(result.question.mix)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 間違えた組み合わせ */}
      {mistakes.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h2 style={{ fontSize: 15, color: 'var(--color-text-muted)', marginBottom: 8 }}>
            間違えた組み合わせ
          </h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 14 }}>
            {mistakes.map((m, i) => (
              <li
                key={i}
                style={{
                  display: 'flex',
                  gap: 8,
                  padding: '6px 10px',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <strong style={{ minWidth: 48 }}>{m.question.handClass}</strong>
                <span style={{ color: 'var(--color-text-muted)' }}>
                  {MATCHUP_LABEL[m.question.matchup].hero} vs {MATCHUP_LABEL[m.question.matchup].opener}
                </span>
                <span style={{ marginLeft: 'auto' }}>
                  選: {ACTION_LABEL[m.answer]} / 正: {actionsLabel(correctActions(m.question.verdict))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
