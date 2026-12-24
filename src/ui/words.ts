import type { Lang, Text } from '../core/types';

const words = {
  name: { en: 'Museum of Jank', zh: '遊戲 bug 對照館' },
  headline: { en: 'Ten classic game bugs you can play, each next to its fix', zh: '十個經典遊戲 bug，錯的和對的放在一起玩' },
  intro: {
    en: 'Your buttons drive both pictures at once. The crooked one has the bug.',
    zh: '同一個按鍵會同時操作兩邊。掛歪的那幅，就是有 bug 的。',
  },
  broken: { en: 'Broken', zh: '寫錯的' },
  fixed: { en: 'Fixed', zh: '寫對的' },
  demo: { en: 'Demo is playing. Press anything to take over.', zh: '正在示範，按任何按鍵就換你玩。' },
  yours: { en: 'You are playing.', zh: '換你玩了。' },
  replay: { en: 'Watch the demo', zh: '看示範' },
  reset: { en: 'Start over', zh: '重來' },
  replaying: { en: 'This already happened. Press a game button to go on from here.', zh: '這段是剛才的重播。按遊戲按鍵，就從這裡接著玩。' },
  stopped: { en: 'Stopped. Press a game button to go on from here.', zh: '已暫停。按遊戲按鍵，就從這裡接著玩。' },
  timeline: { en: 'Timeline', zh: '時間軸' },
  pause: { en: 'Pause', zh: '暫停' },
  resume: { en: 'Play', zh: '播放' },
  back: { en: 'One frame back', zh: '退一格' },
  on: { en: 'One frame on', zh: '進一格' },
  slip: { en: 'Show the mistake', zh: '看出錯的瞬間' },
  frame: { en: 'Frame', zh: '第幾格' },
  speed: { en: 'Speed', zh: '速度' },
  more: { en: 'Why it happens, and the code', zh: '看原因和程式碼' },
  gallery: { en: 'The other nine', zh: '其他九個' },
  all: { en: 'All exhibits', zh: '全部展品' },
  prev: { en: 'Previous', zh: '上一個' },
  next: { en: 'Next', zh: '下一個' },
  why: { en: 'What goes wrong', zh: '哪裡出錯' },
  fix: { en: 'The fix', zh: '怎麼修' },
  slips: { en: 'Why nobody notices', zh: '為什麼沒人發現' },
  cost: { en: 'What it costs', zh: '修好的代價' },
  bugCode: { en: 'The bug, as the crooked picture runs it', zh: '有 bug 的寫法，歪的那幅跑的就是這段' },
  fixCode: { en: 'The fix, ready to paste', zh: '正確寫法，可以直接貼上' },
  copy: { en: 'Copy', zh: '複製' },
  copied: { en: 'Copied', zh: '已複製' },
  selectIt: { en: 'Selected, press copy', zh: '已選取，請按複製' },
  checkedTs: { en: 'This exact file drives the straight picture.', zh: '掛正的那幅跑的就是這個檔案。' },
  checkedCs: { en: 'Compiled as C# 9 and compared with the TypeScript version. Not run inside Unity.', zh: '以 C# 9 編譯，並和 TypeScript 版比對過結果。沒有在 Unity 裡跑過。' },
  checkedGd: { en: 'Run in Godot 3.5 and 4.8 and compared with the TypeScript version.', zh: '在 Godot 3.5 和 4.8 執行，並和 TypeScript 版比對過結果。' },
  howTitle: { en: 'How you know the labels are right', zh: '怎麼確定沒有標錯' },
  how1: { en: 'The demo is the test', zh: '示範就是測試' },
  how1b: {
    en: 'Each demo is a list of button presses. The test suite replays the same list and fails unless the crooked side breaks and the straight side does not.',
    zh: '每段示範都是一串按鍵紀錄。測試會重播同一串，歪的那邊一定要出錯、正的那邊一定不能，否則測試不會過。',
  },
  how2: { en: 'The code you copy is the code that runs', zh: '你複製的就是正在跑的程式' },
  how2b: {
    en: 'The TypeScript on each page is loaded from the file that drives the picture. It is not a cleaned-up copy.',
    zh: '頁面上的 TypeScript，就是驅動畫面的那個檔案，不是另外整理過的版本。',
  },
  how3: { en: 'Three languages, one answer', zh: '三種語言，同一個答案' },
  how3b: {
    en: 'The C# and GDScript versions get the same inputs as the TypeScript one, and their results are compared number by number.',
    zh: 'C# 和 GDScript 版會收到和 TypeScript 版一樣的輸入，再逐一比對算出來的數字。',
  },
  foot: { en: 'All pictures are drawn by code. MIT licence.', zh: '所有畫面都由程式畫出。MIT 授權。' },
  other: { en: '中文', zh: 'English' },
} satisfies Record<string, Text>;

export type Word = keyof typeof words;

let current: Lang = 'en';
try {
  const saved = localStorage.getItem('jank-lang');
  current = saved === 'zh' || saved === 'en' ? saved : navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
} catch { /* private mode: stay with English */ }

export const lang = () => current;
export function setLang(l: Lang) {
  current = l;
  try { localStorage.setItem('jank-lang', l); } catch { /* fine */ }
}
export const t = (x: Text) => x[current];
export const w = (k: Word) => words[k][current];
