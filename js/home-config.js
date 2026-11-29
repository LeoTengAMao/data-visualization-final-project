/* 四位組員的頁面連結統一在這裡修改。href 請使用相對於 index.html 的路徑。 */
window.VisualDexHomeConfig = {
  modules: [
    { id:'AC1', title:'戰鬥定位與能力分析', en:'STAT & ROLE EXPLORER', description:'比較種族值與能力分布，探索不同寶可夢的戰鬥定位與培育方向。', icon:'◎', theme:'blue', status:'placeholder', href:'pages/placeholders/ac1.html', keywords:['種族值','定位比較','能力視覺化'] },
    { id:'AC3', title:'隊伍屬性互補與弱點分析', en:'TEAM TYPE ANALYZER', description:'組建最多六隻寶可夢的隊伍，找出共同弱點、抗性與替換改善方案。', icon:'⬡', theme:'purple', status:'placeholder', href:'pages/placeholders/ac3.html', keywords:['隊伍組建','克制熱力圖','What-if'] },
    { id:'AC5', title:'蛋招式遺傳路徑分析', en:'BREEDING PATH EXPLORER', description:'追蹤指定蛋招式的可能來源與合法遺傳路徑，探索繁殖網路。', icon:'✳', theme:'orange', status:'placeholder', href:'pages/placeholders/ac5.html', keywords:['蛋群','遺傳路徑','關係網路'] },
    { id:'AC9', title:'多情境攜帶物戰術決策與風險分析', en:'ITEM STRATEGY LAB', description:'比較傷害、先手速度與生存代價，探索不同對手情境下的道具取捨。', icon:'◈', theme:'green', status:'ready', href:'ac9.html', keywords:['傷害估算','多情境熱力圖','Pareto'] }
  ],
  // 原創 Web Audio 音樂預設不播放。若你有授權可用的本機音檔，填入相對路徑，例如 'assets/audio/my-own-bgm.mp3'。
  licensedBgmPath: 'assets/audio/littleroot-town.mp3'
};
