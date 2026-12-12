'use client';
import { useEffect, useMemo, useState } from 'react';
import { compareSpot, SPOT_CARDS } from '@/lib/spot';
import { replay, rules, PREFIX, type Mode } from '@/lib/rules';
import { Cards, Marks, tr, number, signed, type PanelProps } from './Common';
export default function SpotPanel({ lang, state, update }: PanelProps) {
  const p = state.spot,
    [mode, setMode] = useState<Mode>('finite'),
    [draft, setDraft] = useState({
      pot: String(p.pot),
      call: String(p.call),
      unit: String(p.unit),
    }),
    [error, setError] = useState('');
  useEffect(
    () => setDraft({ pot: String(p.pot), call: String(p.call), unit: String(p.unit) }),
    [p.pot, p.call, p.unit],
  );
  const result = useMemo(() => compareSpot(p.pot, p.call, p.unit), [p.pot, p.call, p.unit]);
  const round = useMemo(() => replay(rules(mode, 6, p.unit), PREFIX).at(-1)!, [mode, p.unit]);
  const selected = result.rows.find((r) => r.mode === mode)!;
  const guess = (action: 'fold' | 'call') =>
    update((s) => ({ ...s, spot: { ...s.spot, guess: action, revealed: true } }));
  const apply = () => {
    try {
      compareSpot(Number(draft.pot), Number(draft.call), Number(draft.unit));
      update((s) => ({
        ...s,
        spot: {
          ...s.spot,
          pot: Number(draft.pot),
          call: Number(draft.call),
          unit: Number(draft.unit),
        },
      }));
      setError('');
    } catch {
      setError(
        tr(
          lang,
          '底池须包含对手下注且不少于跟注额；跟注须大于零，基础奖励为 0–100BB，最多两位小数。',
          'The pot includes the opponent bet and must cover a positive call. Base reward: 0–100BB, at most two decimals.',
        ),
      );
    }
  };
  return (
    <div className="workspace" id="spot-panel">
      <div className="intro-row">
        <div>
          <h2 className="workspace-title">
            {tr(lang, '同样一手牌，三种结果', 'One hand. Three different outcomes.')}
          </h2>
          <p>
            {tr(
              lang,
              '先选一次，再看看底池之外发生了什么。',
              'Make a choice. Then reveal what happens beyond the pot.',
            )}
          </p>
        </div>
        <div className="segmented" aria-label={tr(lang, '当前体验模式', 'Experience mode')}>
          {(['finite', 'infinite'] as const).map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                update((s) => ({ ...s, spot: { ...s.spot, guess: null, revealed: false } }));
              }}
            >
              {tr(
                lang,
                m === 'finite' ? '有限鱿鱼' : '无限鱿鱼',
                m === 'finite' ? 'Finite' : 'Infinite',
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="spot-grid">
        <section className="scene" aria-labelledby="spot-question">
          <div className="scene-top">
            <span>{tr(lang, '河牌 · 六人桌', 'River · six-player round')}</span>
            <span>BB {tr(lang, '对', 'vs')} SB</span>
          </div>
          <Marks round={round} lang={lang} />
          <div className="board-area">
            <p className="caption">{tr(lang, '你的手牌', 'Your hand')}</p>
            <Cards cards={SPOT_CARDS.hero} />
            <div className="community">
              <Cards cards={SPOT_CARDS.board} />
            </div>
            <p className="range-note">
              {tr(lang, '对手范围', 'Opponent range')} <b>QQ 75% · 88 25%</b>
            </p>
          </div>
          <div className="pot-strip">
            <span>
              {tr(lang, '当前底池', 'Pot now')} <strong>{number(p.pot)} BB</strong>
            </span>
            <span>
              {tr(lang, '跟注需要', 'Call costs')} <strong>{number(p.call)} BB</strong>
            </span>
            <span>
              {tr(lang, '获胜概率', 'Win probability')}
              <strong>{number(result.equity.win * 100)}%</strong>
            </span>
          </div>
          <h3 id="spot-question">
            {tr(lang, '轮到你，这手值得跟吗？', 'Your turn. Is this call worth it?')}
          </h3>
          <p className="scene-question-note">
            {tr(
              lang,
              '你和 SB 是最后两位无标者。弃牌或河牌摊牌都会结束本轮。',
              'You and SB are the last unmarked players. A fold or river showdown ends the round.',
            )}
          </p>
          <div className="choice-actions">
            <button onClick={() => guess('fold')} aria-pressed={p.guess === 'fold'}>
              {tr(lang, '我选弃牌', 'I would fold')}
            </button>
            <button
              className="primary"
              onClick={() => guess('call')}
              aria-pressed={p.guess === 'call'}
            >
              {tr(lang, '我选跟注', 'I would call')}
            </button>
          </div>
          <details className="advanced">
            <summary>{tr(lang, '改底池与基础奖励', 'Change the pot and reward')}</summary>
            <div className="form-grid">
              {(['pot', 'call', 'unit'] as const).map((field, i) => (
                <label key={field}>
                  {tr(
                    lang,
                    ['当前底池 BB', '跟注额 BB', '基础奖励 BB'][i],
                    ['Pot BB', 'Call BB', 'Base reward BB'][i],
                  )}
                  <input
                    type="number"
                    value={draft[field]}
                    onChange={(e) => setDraft((v) => ({ ...v, [field]: e.target.value }))}
                    step=".01"
                    min="0"
                    max="1000"
                  />
                </label>
              ))}
            </div>
            <button onClick={apply}>{tr(lang, '应用参数并重算', 'Apply and recalculate')}</button>
            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : null}
          </details>
        </section>
        <section className="result-column" aria-live="polite" aria-labelledby="spot-result-title">
          <h2 id="spot-result-title">
            {p.revealed
              ? tr(lang, '改变的，是额外的结算', 'The difference is in the side ledger')
              : tr(lang, '先做判断，再展开答案', 'Choose first. Then reveal the answer.')}
          </h2>
          {!p.revealed ? (
            <div className="reveal-placeholder">
              <span className="question-mark">?</span>
              <p>
                {tr(
                  lang,
                  '同样 25% 的获胜概率，你会在三种规则下做一样的选择吗？',
                  'With the same 25% win probability, would you make the same choice under all three rules?',
                )}
              </p>
              <span className="caption">
                {tr(
                  lang,
                  '点击左侧「跟注」或「弃牌」揭晓。',
                  'Select call or fold to reveal the comparison.',
                )}
              </span>
            </div>
          ) : (
            <>
              <div className="finding">
                <p>
                  {tr(
                    lang,
                    `你选择了${p.guess === 'call' ? '跟注' : '弃牌'}。在这个${mode === 'finite' ? '有限' : '无限'}限定局面中，${selected.delta >= 0 ? '跟注' : '弃牌'}的模型收益更高。`,
                    `You chose ${p.guess}. In this ${mode} spot, ${selected.delta >= 0 ? 'calling' : 'folding'} has higher modeled value.`,
                  )}
                </p>
                <strong>
                  {number(result.equity.win * 100)}
                  <small>%</small>
                </strong>
                <span className="caption">
                  {tr(
                    lang,
                    '给定范围下的获胜概率；无平局',
                    'Win probability against the given range; no ties',
                  )}
                </span>
              </div>
              <p className="rule-shift">{tr(lang,'手牌和底池不变。普通桌没有额外结算，有限局每人最多拿一个标记，无限局可以累积标记，持有至少三个时结算翻倍。','Same hand and pot. Plain play has no side settlement. Finite play caps each seat at one mark. Infinite play allows stacking and doubles the mark value from three marks.')}</p>
              <div className="comparison-list">
                {result.rows.map((row, i) => (
                  <article
                    className={`comparison-row ${row.mode === mode ? 'selected' : ''}`}
                    key={row.mode}
                  >
                    <div className="comparison-title">
                      <h3>
                        {tr(
                          lang,
                          ['普通德州', '有限鱿鱼', '无限鱿鱼'][i],
                          ['Plain Hold’em', 'Finite squid', 'Infinite squid'][i],
                        )}
                      </h3>
                      <strong>
                        {signed(row.delta)} <small>BB</small>
                      </strong>
                    </div>
                    <p className="caption">
                      {tr(lang, '跟注相对弃牌的价值', 'Call minus fold value')}
                      {i>0 && <b className="rule-delta">{tr(lang, ' · 较上一条规则 ', ' · vs previous rule ')}{signed(row.delta-result.rows[i-1].delta)} BB</b>}
                    </p>
                    <div className="equation">
                      <span>
                        {tr(lang, '底池部分', 'Chip EV')}
                        <b>{signed(row.chip)}</b>
                      </span>
                      <span>＋</span>
                      <span>
                        {tr(lang, '额外结算改善', 'Side-ledger improvement')}
                        <b>{signed(row.extra)}</b>
                      </span>
                    </div>
                    <div className="threshold">
                      <span>{tr(lang, '模型内跟注门槛', 'Modeled call threshold')}</span>
                      <b>{number(row.threshold * 100)}%</b>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
          <details className="method-details">
            <summary>{tr(lang, '把假设和计算摊开看', 'Inspect the assumptions and math')}</summary>
            <p>
              {tr(
                lang,
                '六人本轮此前的主池赢家顺序为 UTG → HJ → CO → BTN → HJ → UTG；两种模式由同一段历史生成。无限模式当前持标为 3、2、1、1、0、0。',
                'The prior winners are UTG → HJ → CO → BTN → HJ → UTG. Both modes replay that history; infinite holdings are 3, 2, 1, 1, 0, 0.',
              )}
            </p>
            <p>
              {tr(
                lang,
                '底池金额已经包含对手下注。河牌没有后续下注；两个无标者单挑，无抽水，无平局。这里展示给定范围和桌规下的比较。',
                'The pot includes the opponent bet. This river has no future betting, rake or ties; the last two unmarked players are heads-up. Results depend on the stated range and rules.',
              )}
            </p>
            <p>
              {tr(
                lang,
                `底池部分：25% × ${p.pot} − 75% × ${p.call} = ${signed(result.rows[0].chip)}BB。`,
                `Chip EV: 25% × ${p.pot} − 75% × ${p.call} = ${signed(result.rows[0].chip)}BB.`,
              )}
            </p>
            <p>
              {tr(
                lang,
                '附加改善：获胜概率 ×（赢牌时你的结算 − 输牌时你的结算）。这是相对弃牌的变化，不能把整笔避免的惩罚直接加到收益上。',
                'Side improvement = win probability × (your win settlement − your loss settlement), measured relative to folding.',
              )}
            </p>
            <p>
              {tr(
                lang,
                `有限：赢时 +${p.unit}BB / 输时 ${signed(selected.mode === 'finite' ? selected.loseSide : result.rows[1].loseSide)}BB。无限：赢时 +${p.unit}BB / 输时 ${signed(result.rows[2].loseSide)}BB。`,
                `Finite: win +${p.unit}BB / lose ${signed(result.rows[1].loseSide)}BB. Infinite: win +${p.unit}BB / lose ${signed(result.rows[2].loseSide)}BB.`,
              )}
            </p>
            <a
              href="https://andyzhang666666.github.io/poker-ev-calculator/"
              target="_blank"
              rel="noreferrer"
            >
              {tr(lang, '到 Poker Lab 检查其他牌面 →', 'Explore other cards in Poker Lab →')}
            </a>
          </details>
        </section>
      </div>
    </div>
  );
}
