/*
 * 《汐声》内容数据：关卡元数据、剧情事件脚本、结局文本、占位谱面生成。
 * 对白原文来自 V0.1 原作者；新增的旁白只做场景交代，不改动主线设定。
 *
 * 剧情事件（与说明书 9.5 节一致的简化版）：
 *   {t:'bg', id}                               切换背景（见 assets.js 的 SCENES）
 *   {t:'char', expr, pose?, outfit?}           显示/切换汐的立绘
 *   {t:'hide'}                                 隐藏立绘
 *   {t:'say', who, text}                       对白（who 为 '汐' 或 '@player'）
 *   {t:'narr', text}                           旁白
 *   {t:'play'}                                 进入本关演奏（launchRhythm）
 */
(function(root){
  'use strict';
  const stages = [
    { id:'prologue', chapter:'序章', chapterEn:'PROLOGUE', title:'你听见了我的歌', day:1, bpm:112, beats:28, difficulty:1, color:'#9bc8dd', scene:'station-dusk',
      blurb:'一段不知名的旋律，让两个人在海边车站相遇。', place:'海滨车站 · 傍晚 17:42', melody:[0,2,4,7,4,2,0,-3],
      story:[
        {t:'bg', id:'station-dusk'},
        {t:'narr', text:'海滨车站，傍晚五点四十二分。下一班电车还没有来。'},
        {t:'narr', text:'海风里，夹着一段很轻、很轻的旋律。'},
        {t:'char', expr:'listening', pose:'headphones', outfit:'casual'},
        {t:'say', who:'汐', text:'你也听到了吗？'},
        {t:'char', expr:'smile', pose:'stand'},
        {t:'say', who:'@player', text:'是你在哼的歌？很好听。'},
        {t:'char', expr:'shy', pose:'stand'},
        {t:'say', who:'汐', text:'……那，要不要把它听到最后？'},
        {t:'play'}
      ]},
    { id:'daily', chapter:'第一章', chapterEn:'CHAPTER 1', title:'平凡的每一天', day:29, bpm:118, beats:32, difficulty:2, color:'#ddb6a9', scene:'record-shop',
      blurb:'唱片店、便利店，以及比想象中更长的散步。', place:'唱片店「潮间带」· 午后', melody:[0,4,7,9,7,4,2,0],
      story:[
        {t:'bg', id:'record-shop'},
        {t:'narr', text:'唱片店、便利店，以及比想象中更长的散步。'},
        {t:'char', expr:'smile', pose:'stand', outfit:'casual'},
        {t:'say', who:'汐', text:'今天的云有点像棉花糖。'},
        {t:'say', who:'@player', text:'你今天已经说了三遍了。'},
        {t:'char', expr:'pout', pose:'lean'},
        {t:'say', who:'汐', text:'那你要陪我再看一遍。'},
        {t:'play'}
      ]},
    { id:'rain', chapter:'第二章', chapterEn:'CHAPTER 2', title:'耳机里的雨声', day:61, bpm:126, beats:36, difficulty:3, color:'#a6b4d4', scene:'hospital-rain',
      blurb:'医院走廊里的雨声，掩盖了一段没能说出口的话。', place:'汐川市立医院 · 雨', melody:[0,2,3,7,5,3,2,-2],
      story:[
        {t:'bg', id:'hospital-rain'},
        {t:'narr', text:'医院走廊很安静。只有窗外的雨，一直没有停。'},
        {t:'char', expr:'tired', pose:'stand', outfit:'casual'},
        {t:'say', who:'@player', text:'你为什么总说自己只是累了？'},
        {t:'char', expr:'sadsmile', pose:'headphones'},
        {t:'say', who:'汐', text:'……因为我想把今天，过得像普通的一天。'},
        {t:'char', expr:'sad', pose:'stand'},
        {t:'say', who:'汐', text:'不要现在就用告别的眼神看我，好吗？'},
        {t:'play'}
      ]},
    { id:'summer', chapter:'第三章', chapterEn:'CHAPTER 3', title:'不该结束的夏天', day:95, bpm:134, beats:40, difficulty:4, color:'#caabca', scene:'summer-night',
      blurb:'海风掠过夏天的最后一晚。烟花留下短暂的余光。', place:'海边步道 · 夏夜', melody:[0,5,7,12,10,7,5,2],
      story:[
        {t:'bg', id:'summer-night'},
        {t:'narr', text:'夏天的最后一晚。海面上，烟花一朵接一朵地亮起来。'},
        {t:'char', expr:'laugh', pose:'lean', outfit:'summer'},
        {t:'say', who:'汐', text:'烟花是不是很狡猾？'},
        {t:'say', who:'@player', text:'怎么说？'},
        {t:'char', expr:'sadsmile', pose:'stand'},
        {t:'say', who:'汐', text:'明明只亮一瞬间，却让人记那么久。'},
        {t:'play'}
      ]},
    { id:'finale', chapter:'终章', chapterEn:'FINALE', title:'请听完最后一首歌', day:120, bpm:142, beats:44, difficulty:4, color:'#e9b7c1', scene:'stage-finale',
      blurb:'无论曾走得多快，最后一首歌都需要你亲自演奏。', place:'Live House「余响」· 终演', melody:[0,2,5,9,7,5,4,0],
      story:[
        {t:'bg', id:'stage-finale'},
        {t:'narr', text:'第一百二十天。灯光暗下来，台下很安静。'},
        {t:'char', expr:'smile', pose:'stand', outfit:'stage'},
        {t:'say', who:'汐', text:'这是我们最后一首歌。'},
        {t:'char', expr:'determined', pose:'stand'},
        {t:'say', who:'汐', text:'可以答应我一件事吗？'},
        {t:'char', expr:'teary', pose:'stand'},
        {t:'say', who:'汐', text:'这次……不要松开我的手。'},
        {t:'play'}
      ]}
  ];

  // 结局文本：来自开发说明书 3.4 节与 V0.1 原文
  const endings = {
    HAPPY: {
      title:'春天仍会到来', en:'THE LAST MELODY · HAPPY END', scene:'seaside-spring',
      lines:[
        '最后一首歌结束后，汐被送往医院。',
        '此前完整的音乐干预，与一直没有中断的治疗，终于让她的病情迎来了转机。',
        '漫长的康复之后——数月后，你们再一次来到海边。',
        {who:'汐', text:'这次不用数还剩多少天了。'},
        {who:'汐', text:'我们还有很多很多首歌，可以一起听。'}
      ],
      tagline:'距离下一次相遇：明天'
    },
    BAD: {
      title:'无声的汐', en:'THE FINAL SILENCE · BAD END', scene:'empty-room',
      lines:[
        '最后的灯光渐渐熄灭。',
        '汐的病情没有得到逆转。她在医院，走完了生命最后的旅程。',
        '几天后，你收到一段她留下的录音。',
        {who:'汐', text:'谢谢你陪我走到最后。'},
        {who:'汐', text:'只是……真希望我们能再多听几首歌。'}
      ],
      tagline:'她的耳机还在，歌声却已经停了。'
    }
  };

  function chartFor(index){
    const s = stages[index], notes = [];
    for (let beat = 2; beat < s.beats - 2; beat += 1){
      if (beat % 8 === 5 && index > 0){
        notes.push({type:'arc', beat, endBeat:Math.min(beat + 2, s.beats - 1), fromX:beat % 16 === 5 ? -.7 : .7, toX:beat % 16 === 5 ? .7 : -.7});
        continue;
      }
      if (beat % 8 === 6 && index > 0) continue;
      if (beat % 6 === 0){ notes.push({type:'sky', beat}); }
      else if (index > 1 && beat % 8 === 3){ notes.push({type:'tap', beat, lane:(beat + 1) % 4}); notes.push({type:'tap', beat, lane:(beat + 3) % 4}); }
      else notes.push({type:'tap', beat, lane:(beat + index) % 4});
    }
    return notes;
  }

  root.ShioData = { stages, endings, chartFor };
})(typeof window !== 'undefined' ? window : globalThis);
