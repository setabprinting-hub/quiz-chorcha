// Scores and ranks come from the match engine. Keep voice hooks on the player
// hit target so changing the presentation never starts a second stream.
function paintStandings(players, myId, total) {
  const podium = document.getElementById('victory-podium');
  podium.innerHTML = players.map((player, i) => {
    const id = escapeHtml(player.id);
    const score = formatScore(player.score);
    const percent = Math.round(100 * player.correctCount / Math.max(1,total));
    const tag = player.isBot ? 'article' : 'button';
    const voice = player.isBot ? '' : `type="button" data-voice-player="${id}"`;
    const speaking = VoiceEngine.speakingSet.has(player.id);
    return `<${tag} ${voice} class="finish-person">
      <span class="finish-position">${toBnNum(i + 1)}</span>
      <span class="finish-face ${speaking?'voice-speaking':''}" data-voice-card="${id}">
        ${renderAvatarHtml(player.avatar,'w-10 h-10')}
        ${player.isBot?'':VoiceEngine.buildAvatarWavePillHtml()}
      </span>
      <span class="finish-ident"><strong>${escapeHtml(player.name)}</strong>
        ${player.id===myId?'তুমি':''} ${VoiceEngine.buildMicBadgeHtml(player,false)}
      </span>
      <strong class="finish-score">${score}<small> / ${toBnNum(total)}</small></strong>
      <span class="finish-details">
        <span>সঠিক ${toBnNum(player.correctCount)} · ভুল ${toBnNum(player.wrongCount)} · ফাঁকা ${toBnNum(player.unansweredCount)}</span>
        <span>উত্তর ${formatSecondsBn(player.totalTimeTaken)} · বিশ্লেষণ ${formatSecondsBn(player.totalAnalysisTime)}</span>
      </span>
      <span class="finish-rate"><progress max="100" value="${percent}" aria-label="নির্ভুলতা"></progress>${toBnNum(percent)}%</span>
    </${tag}>`;
  }).join('');
}
