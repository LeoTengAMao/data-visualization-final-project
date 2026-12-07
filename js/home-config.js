/* 四位組員的頁面連結統一在這裡修改。href 請使用相對於 index.html 的路徑。 */
window.VisualDexHomeConfig = {
  modules: [
    { id:'AC1', title:'戰鬥定位與能力分析', en:'STAT & ROLE EXPLORER', description:'比較種族值與能力分布，探索不同寶可夢的戰鬥定位與培育方向。', icon:'◎', theme:'blue', status:'ready', href:'pages/ac1/index.html', keywords:['種族值','定位比較','能力視覺化'] },
    { id:'AC3', title:'隊伍屬性互補與弱點分析', en:'TEAM TYPE ANALYZER', description:'組建最多六隻寶可夢的隊伍，找出共同弱點、抗性與替換改善方案。', icon:'⬡', theme:'purple', status:'ready', href:'pages/ac3/index.html', keywords:['隊伍組建','克制熱力圖','What-if'] },
    { id:'AC5', title:'蛋招式遺傳路徑分析', en:'BREEDING PATH EXPLORER', description:'追蹤指定蛋招式的可能來源與合法遺傳路徑，探索繁殖網路。', icon:'✳', theme:'orange', status:'placeholder', href:'pages/placeholders/ac5.html', keywords:['蛋群','遺傳路徑','關係網路'] },
    { id:'AC9', title:'戰鬥情形分析', en:'BATTLE SCENARIO ANALYSIS', description:'設定雙方能力、招式與戰場條件，透過傷害分布、HP 門檻、道具及能力階級探索單回合戰術。', icon:'◈', theme:'green', status:'ready', href:'pages/ac9/index.html', keywords:['傷害分布','HP 門檻','階級敏感度'] }
  ],
  // 原創 Web Audio 音樂預設不播放。若你有授權可用的本機音檔，填入相對路徑，例如 'assets/audio/my-own-bgm.mp3'。
  licensedBgmPath: 'assets/audio/littleroot-town.mp3'
};
