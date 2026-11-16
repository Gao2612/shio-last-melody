(function(root){
  'use strict';
  const stages=[
    {id:'prologue',chapter:'序章',title:'你听见了我的歌',day:1,bpm:112,beats:28,difficulty:1,color:'#9bc8dd',blurb:'一段不知名的旋律，让两个人在海边车站相遇。',dialogue:[['汐','你也听到了吗？'],['我','是你在哼的歌？很好听。'],['汐','……那，要不要把它听到最后？']],melody:[0,2,4,7,4,2,0,-3]},
    {id:'daily',chapter:'第一章',title:'平凡的每一天',day:29,bpm:118,beats:32,difficulty:2,color:'#ddb6a9',blurb:'唱片店、便利店，以及比想象中更长的散步。',dialogue:[['汐','今天的云有点像棉花糖。'],['我','你今天已经说了三遍了。'],['汐','那你要陪我再看一遍。']],melody:[0,4,7,9,7,4,2,0]},
    {id:'rain',chapter:'第二章',title:'耳机里的雨声',day:61,bpm:126,beats:36,difficulty:3,color:'#a6b4d4',blurb:'医院走廊里的雨声，掩盖了一段没能说出口的话。',dialogue:[['我','你为什么总说自己只是累了？'],['汐','……因为我想把今天，过得像普通的一天。'],['汐','不要现在就用告别的眼神看我，好吗？']],melody:[0,2,3,7,5,3,2,-2]},
    {id: 'summer',chapter:'第三章',title:'不该结束的夏天',day:95,bpm:134,beats:40,difficulty:4,color:'#caabca',blurb:'海风掠过夏天的最后一晚。烟花留下短暂的余光。',dialogue:[['汐','烟花是不是很狡猾？'],['我','怎么说？'],['汐','明明只亮一瞬间，却让人记那么久。']],melody:[0,5,7,12,10,7,5,2]},
    {id:'finale',chapter:'终章',title:'请听完最后一首歌',day:120,bpm:142,beats:44,difficulty:4,color:'#e9b7c1',blurb:'无论曾走得多快，最后一首歌都需要你亲自演奏。',dialogue:[['汐','这是我们最后一首歌。'],['汐','可以答应我一件事吗？'],['汐','这次……不要松开我的手。']],melody:[0,2,5,9,7,5,4,0]}
  ];
  function chartFor(index){
    const s=stages[index], notes=[];
    for(let beat=2;beat<s.beats-2;beat+=1){
      if(beat%8===5&&index>0){
        notes.push({type:'arc',beat,endBeat:Math.min(beat+2,s.beats-1),fromX:beat%16===5?-.7:.7,toX:beat%16===5?.7:-.7});
        continue;
      }
      if(beat%8===6&&index>0) continue;
      if(beat%6===0){notes.push({type:'sky',beat});}
      else if(index>1&&beat%8===3){notes.push({type:'tap',beat,lane:(beat+1)%4});notes.push({type:'tap',beat,lane:(beat+3)%4});}
      else notes.push({type:'tap',beat,lane:(beat+index)%4});
    }
    return notes;
  }
  root.ShioData={stages,chartFor};
})(window);
