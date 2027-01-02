// Scores and ranks come from the match engine. Keep voice hooks on the player
// hit target so changing the presentation never starts a second stream.
function paintStandings(players, myId, total) {
  const podium = document.getElementById('victory-podium');
  const maxScore = typeof state !== 'undefined' && state.roomData
    ? roundScore(total * roomMarks(state.roomData.settings).positiveMark)
    : total;
  podium.innerHTML = players.map((player, i) => {
    const id = escapeHtml(player.id);
    const score = formatScore(player.score);
    const percent = Math.max(0, Math.min(100, Math.round(100 * player.correctCount / Math.max(1, total))));
    const tag = player.isBot ? 'article' : 'button';
    const voice = player.isBot ? '' : `type="button" data-voice-player="${id}"`;
    const speaking = VoiceEngine.speakingSet.has(player.id);
    const isMe = player.id === myId;
    return `<${tag} ${voice} class="finish-person" data-rank="${i + 1}" data-is-me="${isMe ? '1' : '0'}">
      <span class="finish-position">${toBnNum(i + 1)}</span>
      <span class="finish-face ${speaking ? 'voice-speaking' : ''}" data-voice-card="${id}">
        ${renderAvatarHtml(player.avatar, 'w-10 h-10')}
        ${player.isBot ? '' : VoiceEngine.buildAvatarWavePillHtml()}
      </span>
      <span class="finish-ident">
        <span class="finish-name-row"><strong>${escapeHtml(player.name)}</strong>${isMe ? '<span class="finish-me-chip">তুমি</span>' : ''}</span>
        <span class="finish-meta-row">${VoiceEngine.buildMicBadgeHtml(player, false)}</span>
      </span>
      <strong class="finish-score">${score}<small> / ${toBnNum(maxScore)}</small></strong>
      <span class="finish-details">
        <span class="finish-stat-group"><em class="is-ok">সঠিক ${toBnNum(player.correctCount)}</em> · <em class="is-bad">ভুল ${toBnNum(player.wrongCount)}</em> · <em class="is-skip">ফাঁকা ${toBnNum(player.unansweredCount)}</em></span>
        <span class="finish-time-group">উত্তর ${formatSecondsBn(player.totalTimeTaken)} · বিশ্লেষণ ${formatSecondsBn(player.totalAnalysisTime)}</span>
      </span>
      <span class="finish-rate">
        <span class="finish-rate-track" role="progressbar" aria-label="নির্ভুলতা" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">
          <span class="finish-rate-fill" style="--rate:${(percent / 100).toFixed(4)}"></span>
        </span>
        <span class="finish-rate-pct">${toBnNum(percent)}%</span>
      </span>
    </${tag}>`;
  }).join('');
}
