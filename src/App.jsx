
// couple-trip-matching-app: カップル向け旅行マッチングアプリ メイン実装
import React, { useState, useEffect } from 'react';
import { MapPin, Info, ExternalLink, Sparkles, X, Bookmark, Navigation, Utensils, Camera, Shuffle, Clock, Plus, Calendar, ChevronRight, Home, ArrowLeft, Heart, CheckCircle2, SlidersHorizontal, Search } from 'lucide-react';

// --- Firebase Configuration & Initialization (couple-trip-matching-app統合版) ---
// ※本来は src/firebase.js に記述して import { auth, db, functions } from './firebase'; で読み込みます。
// ※このプレビュー環境で動作させるため、ここに直接記述しています。

import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, updateDoc, arrayUnion, onSnapshot } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';

// --- 重要: 環境変数の設定 ---
// Viteで開発する際は、以下の `firebaseConfig` を import.meta.env を使う形に戻してください。
// このプレビュー環境ではビルドエラーを避けるため、直接文字列（ダミー）を使用しています。

/* 本番用設定（VS Codeではこちらを使用してください）
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};
*/

// プレビュー用ダミー設定
const firebaseConfig = {
  apiKey: "demo-key",
  authDomain: "demo.firebaseapp.com",
  projectId: "demo-project",
  storageBucket: "demo.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

// 安全に初期化（設定が正しい場合のみFirebaseを有効化）
let auth, db, functions;
try {
  // 実際の開発環境でAPIキーが設定されている場合のみ初期化
  // ※プレビュー環境では常にモックモードで動作するように意図的に初期化をスキップします
  if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "demo-key") {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    functions = getFunctions(app);
  } else {
    console.log("Firebase config is dummy. Running in Mock Mode.");
  }
} catch (e) {
  console.warn("Firebase initialization failed (Mock Mode):", e);
}

// --- 設定: 旅行のムード ---
const MOOD_OPTIONS = [
  { id: 'relax', label: 'まったり', emoji: '🌿', color: 'bg-green-100 text-green-600 border-green-200' },
  { id: 'romantic', label: 'ロマンチック', emoji: '❤️', color: 'bg-pink-100 text-pink-600 border-pink-200' },
  { id: 'foodie', label: '食べ歩き', emoji: '🍡', color: 'bg-orange-100 text-orange-600 border-orange-200' },
  { id: 'active', label: 'アクティブ', emoji: '👟', color: 'bg-blue-100 text-blue-600 border-blue-200' },
  { id: 'photo', label: '映え重視', emoji: '📸', color: 'bg-purple-100 text-purple-600 border-purple-200' },
];

// --- 開発用モックデータ (couple-trip-matching-app バックエンド未接続時のフォールバック用) ---
const MOCK_SPOTS_DATA = [
  { id: 'm1', name: "天空のカフェテラス", category: "カフェ・絶景", tags: ["#絶景", "#パンケーキ"], distance: "車で15分", imageUrl: "https://images.unsplash.com/photo-1594179047519-f347310d3322?q=80&w=1000&auto=format&fit=crop", description: "海を一望できるテラス席が人気。", highlights: [{title: "絶景", text: "パノラマビュー"}], link: "https://google.com" },
  { id: 'm2', name: "森のスパリゾート", category: "温泉", tags: ["#癒し", "#サウナ"], distance: "車で30分", imageUrl: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?q=80&w=1000&auto=format&fit=crop", description: "森の中に佇む露天風呂。", highlights: [{title: "泉質", text: "美肌の湯"}], link: "https://google.com" },
  { id: 'm3', name: "古民家ビストロ", category: "ディナー", tags: ["#古民家", "#フレンチ"], distance: "徒歩10分", imageUrl: "https://images.unsplash.com/photo-1514362545857-3bc16549766b?q=80&w=1000&auto=format&fit=crop", description: "築100年の古民家を改装したレストラン。", highlights: [{title: "雰囲気", text: "落ち着いた空間"}], link: "https://google.com" },
];

// --- コンポーネント群 ---
const Confetti = () => {
  const [pieces, setPieces] = useState([]);
  useEffect(() => {
    const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'];
    const newPieces = Array.from({ length: 40 }).map((_, i) => ({
      id: i, left: Math.random() * 100 + '%', animationDelay: Math.random() * 0.5 + 's', backgroundColor: colors[Math.floor(Math.random() * colors.length)], rotation: Math.random() * 360 + 'deg',
    }));
    setPieces(newPieces);
  }, []);
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-50">
      {pieces.map((p) => (
        <div key={p.id} className="absolute w-3 h-3 rounded-sm opacity-0" style={{ left: p.left, top: '-20px', backgroundColor: p.backgroundColor, transform: `rotate(${p.rotation})`, animation: `fall 2.5s ease-out forwards ${p.animationDelay}` }} />
      ))}
      <style>{`@keyframes fall { 0% { transform: translateY(-20px) rotate(0deg); opacity: 1; } 100% { transform: translateY(100vh) rotate(720deg); opacity: 0; } }`}</style>
    </div>
  );
};

const formatDateRange = (startStr, endStr) => {
  if (!startStr) return '';
  const start = new Date(startStr);
  const startFmt = `${start.getFullYear()}.${String(start.getMonth() + 1).padStart(2, '0')}.${String(start.getDate()).padStart(2, '0')}`;
  if (!endStr || startStr === endStr) return startFmt;
  const end = new Date(endStr);
  const endFmt = `${String(end.getMonth() + 1).padStart(2, '0')}.${String(end.getDate()).padStart(2, '0')}`;
  return `${startFmt} - ${endFmt}`;
};

export default function App() {
  const [user, setUser] = useState(null); 
  const [currentStep, setCurrentStep] = useState('home');
  const [sessions, setSessions] = useState([]); 
  const [activeSession, setActiveSession] = useState(null);
  
  // 入力フォーム状態
  const [newTitle, setNewTitle] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newMood, setNewMood] = useState(null);
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // メインロジック状態
  const [spots, setSpots] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [matches, setMatches] = useState([]);
  const [myLikes, setMyLikes] = useState([]);
  const [showMatchPopup, setShowMatchPopup] = useState(false);
  const [matchedSpot, setMatchedSpot] = useState(null);
  const [skipCount, setSkipCount] = useState(0);
  const [showRefineModal, setShowRefineModal] = useState(false);

  // --- 初期化 & 認証 ---
  useEffect(() => {
    // Firebase Authentication: 匿名ログイン (authが初期化されている場合のみ)
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (currentUser) {
          console.log("Logged in as:", currentUser.uid);
          setUser(currentUser);
        } else {
          console.log("Signing in anonymously...");
          signInAnonymously(auth).catch((error) => {
            console.error("Auth Error:", error);
          });
        }
      });
      return () => unsubscribe();
    } else {
      // モックモード
      setTimeout(() => setUser({ uid: 'mock-user-id' }), 500);
    }

    // モック履歴データ
    setSessions([
      { id: 's1', title: '2024.11 京都', location: '京都', mood: MOOD_OPTIONS[0], startDate: '2024-11-15', endDate: '2024-11-17', status: 'completed', matchCount: 5 }
    ]);
  }, []);

  // --- Actions ---

  const handleCreateSession = async () => {
    if (!newTitle || !newLocation || !newMood) return;
    setIsGenerating(true);
    try {
      // TODO: 本番ではここでCloud Functions (createTripPlan) を呼び出す
      // if (functions) { const result = await httpsCallable(functions, 'createTripPlan')({ ... }); }
      
      // --- モック動作: 2秒待機後にダミー作成 ---
      await new Promise(r => setTimeout(r, 2000)); 
      
      const today = new Date().toISOString().split('T')[0];
      const mockSession = {
        id: `session_${Date.now()}`,
        title: newTitle,
        location: newLocation,
        mood: newMood,
        startDate: newStartDate || today,
        endDate: newEndDate || today,
        status: 'active',
        matchCount: 0
      };
      setSessions([mockSession, ...sessions]);
      setActiveSession(mockSession);
      
      // モックデータを使用
      setSpots([...MOCK_SPOTS_DATA, ...MOCK_SPOTS_DATA]); 
      setCurrentIndex(0);
      setMatches([]);
      setMyLikes([]);
      
      setNewTitle(''); setNewLocation(''); setNewMood(null); setNewStartDate(''); setNewEndDate('');
      setCurrentStep('welcome');
    } catch (error) {
      console.error(error);
      alert("エラーが発生しました。設定を確認してください。");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectSession = (session) => {
    setActiveSession(session);
    // TODO: 本番ではFirestoreからデータを取得
    setSpots([...MOCK_SPOTS_DATA]);
    setMatches([]);
    setMyLikes([]);
    setCurrentIndex(0);
    if (session.status === 'completed') setCurrentStep('results');
    else setCurrentStep('welcome');
  };

  const startSession = (categoryType) => {
    setCurrentStep('swiping');
  };

  const handleSwipe = (direction) => {
    const currentSpot = spots[currentIndex];
    if (direction === 'left') setSkipCount(p => p + 1);
    else setSkipCount(0);

    // TODO: Firestoreへの書き込み (arrayUnionなど)

    setTimeout(() => {
      if (direction === 'right') {
        setMyLikes(prev => [...prev, currentSpot]);
        if (Math.random() > 0.6) { // モック用ランダムマッチ
          setMatches(prev => [...prev, currentSpot]);
          setMatchedSpot(currentSpot);
          setShowMatchPopup(true);
        }
      }
      if (currentIndex < spots.length - 1) setCurrentIndex(prev => prev + 1);
      else setCurrentStep('results');
    }, 300);
  };

  const handleRefineSearch = async (text) => {
    setShowRefineModal(false);
    setIsGenerating(true);
    // TODO: Cloud Functions (refineTripPlan) 呼び出し
    await new Promise(r => setTimeout(r, 1500));
    const newMock = { ...MOCK_SPOTS_DATA[0], id: `new_${Date.now()}`, name: "AI提案: 隠れ家レストラン", description: "リクエストに基づいて再検索しました。" };
    setSpots([newMock, ...spots.slice(currentIndex)]);
    setIsGenerating(false);
  };

  return (
    <div className="w-full h-full min-h-screen bg-gray-100 flex items-center justify-center p-0 sm:p-4">
      <div className="w-full h-[100dvh] sm:h-[800px] max-w-md bg-white shadow-2xl overflow-hidden font-sans text-slate-800 sm:rounded-3xl border-0 sm:border border-gray-200 relative flex flex-col">
        
        <RefineModal isOpen={showRefineModal} onClose={() => setShowRefineModal(false)} onRefine={handleRefineSearch} currentSkipCount={skipCount} />
        
        {isGenerating && (
          <div className="absolute inset-0 z-[100] bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in">
            <div className="relative">
              <div className="absolute inset-0 bg-indigo-200 rounded-full animate-ping opacity-75"></div>
              <div className="bg-indigo-600 p-4 rounded-full relative shadow-xl"><Sparkles className="text-white w-8 h-8 animate-pulse" /></div>
            </div>
            <h3 className="mt-6 text-lg font-bold text-slate-800">AIがプランを作成中...</h3>
            <p className="text-sm text-slate-500 mt-2">クチコミと雰囲気を分析しています</p>
          </div>
        )}

        {currentStep === 'home' && <HomeScreen onCreateClick={() => setCurrentStep('create')} sessions={sessions} onSelectSession={handleSelectSession} />}
        {currentStep === 'create' && <CreateSessionScreen newTitle={newTitle} setNewTitle={setNewTitle} newLocation={newLocation} setNewLocation={setNewLocation} newMood={newMood} setNewMood={setNewMood} newStartDate={newStartDate} setNewStartDate={setNewStartDate} newEndDate={newEndDate} setNewEndDate={setNewEndDate} handleCreateSession={handleCreateSession} onBack={() => setCurrentStep('home')} />}
        {currentStep === 'welcome' && <WelcomeScreen activeSession={activeSession} startSession={startSession} onHomeClick={() => setCurrentStep('home')} />}
        {currentStep === 'swiping' && <SwipingScreen spots={spots} currentIndex={currentIndex} handleSwipe={handleSwipe} showMatchPopup={showMatchPopup} matchedSpot={matchedSpot} closeMatchPopup={() => setShowMatchPopup(false)} activeSession={activeSession} onBack={() => setCurrentStep('welcome')} onOpenRefine={() => setShowRefineModal(true)} skipCount={skipCount} />}
        {currentStep === 'results' && <ResultsScreen matches={matches} myLikes={myLikes} activeSession={activeSession} onHomeClick={() => setCurrentStep('home')} onReset={() => { setCurrentIndex(0); setSkipCount(0); setCurrentStep('welcome'); }} onOpenRefine={() => setShowRefineModal(true)} />}
      
      </div>
    </div>
  );
}

// --- Sub Components ---
// 以下、表示用コンポーネント（ロジック変更なしのため省略せず記述）

const HomeScreen = ({ onCreateClick, sessions, onSelectSession }) => (
  <div className="flex flex-col h-full bg-[#fdfbf7]">
    <div className="p-6 pb-2">
      <h1 className="text-2xl font-black text-slate-800">My Trips</h1>
      <p className="text-xs text-slate-500 font-medium">旅行の計画と履歴</p>
    </div>
    <div className="flex-1 overflow-y-auto p-6 pt-2 space-y-4">
      <button onClick={onCreateClick} className="w-full bg-slate-800 text-white p-4 rounded-2xl shadow-lg flex justify-between items-center group active:scale-95 transition">
        <div className="flex items-center space-x-3">
          <div className="bg-slate-700 p-2 rounded-full"><Plus size={20} /></div>
          <div className="text-left"><span className="block font-bold text-sm">新しい旅行を計画</span><span className="text-[10px] text-slate-300">AIがスポットを提案</span></div>
        </div>
        <ChevronRight size={18} className="text-slate-500 group-hover:text-white" />
      </button>
      <div className="pt-4 space-y-3">
        {sessions.map((s) => (
          <button key={s.id} onClick={() => onSelectSession(s)} className="w-full bg-white p-3 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3 active:scale-95 transition text-left hover:shadow-md">
            <div className="w-16 h-16 bg-gray-200 rounded-xl flex items-center justify-center text-2xl border border-gray-100">{s.mood?.emoji || '✈️'}</div>
            <div className="flex-1">
              <div className="flex justify-between items-center"><h3 className="font-bold text-sm text-slate-800">{s.title}</h3>{s.mood && <span className="text-sm">{s.mood.emoji}</span>}</div>
              <div className="flex items-center text-[10px] text-slate-400 mt-1"><MapPin size={10} className="mr-1"/>{s.location}</div>
              <div className="flex items-center text-[10px] text-slate-400 mt-0.5"><Calendar size={10} className="mr-1"/>{formatDateRange(s.startDate, s.endDate)}</div>
            </div>
            <ChevronRight size={16} className="text-gray-300" />
          </button>
        ))}
      </div>
    </div>
  </div>
);

const CreateSessionScreen = ({ newTitle, setNewTitle, newLocation, setNewLocation, newMood, setNewMood, newStartDate, setNewStartDate, newEndDate, setNewEndDate, handleCreateSession, onBack }) => (
  <div className="flex flex-col h-full bg-[#fdfbf7] p-6 overflow-y-auto">
    <div className="flex items-center mb-6"><button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-gray-100"><ArrowLeft size={20} className="text-slate-600"/></button><span className="font-bold text-lg ml-2">新しい計画</span></div>
    <div className="space-y-5">
      <div><label className="block text-xs font-bold text-slate-500 mb-2">エリア</label><div className="relative"><MapPin size={18} className="absolute left-4 top-4 text-slate-400"/><input type="text" placeholder="例: 箱根" value={newLocation} onChange={(e)=>setNewLocation(e.target.value)} className="w-full p-4 pl-11 bg-white rounded-xl border border-gray-200 font-bold focus:border-slate-800 focus:ring-0 outline-none"/></div></div>
      <div><label className="block text-xs font-bold text-slate-500 mb-2">日程 (任意)</label><div className="flex space-x-2"><input type="date" value={newStartDate} onChange={(e)=>setNewStartDate(e.target.value)} className="flex-1 p-4 bg-white rounded-xl border border-gray-200 text-sm font-bold focus:border-slate-800 outline-none"/><span className="py-4 text-slate-400">~</span><input type="date" value={newEndDate} min={newStartDate} onChange={(e)=>setNewEndDate(e.target.value)} className="flex-1 p-4 bg-white rounded-xl border border-gray-200 text-sm font-bold focus:border-slate-800 outline-none"/></div></div>
      <div><label className="block text-xs font-bold text-slate-500 mb-2">タイトル (管理用)</label><input type="text" placeholder="例: 記念日旅行" value={newTitle} onChange={(e)=>setNewTitle(e.target.value)} className="w-full p-4 bg-white rounded-xl border border-gray-200 font-bold focus:border-slate-800 focus:ring-0 outline-none"/></div>
      <div><label className="block text-xs font-bold text-slate-500 mb-2">テーマ (Mood)</label><div className="grid grid-cols-2 gap-3">{MOOD_OPTIONS.map(m=><button key={m.id} onClick={()=>setNewMood(m)} className={`p-3 rounded-xl border-2 flex items-center space-x-2 transition ${newMood?.id===m.id ? m.color + ' ring-1 ring-offset-1 ' + m.color.replace('text','ring') : 'bg-white border-gray-100 text-slate-500 hover:border-gray-200'}`}><span className="text-xl">{m.emoji}</span><span className="text-sm font-bold">{m.label}</span>{newMood?.id===m.id && <CheckCircle2 size={16} className="ml-auto"/>}</button>)}</div></div>
      <button onClick={handleCreateSession} disabled={!newTitle || !newLocation || !newMood} className={`w-full py-4 rounded-xl font-bold text-white shadow-lg mt-4 transition active:scale-95 flex justify-center items-center space-x-2 ${(!newTitle || !newLocation || !newMood) ? 'bg-gray-300 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700'}`}><span>AIでプランを作成</span><Sparkles size={18}/></button>
    </div>
  </div>
);

const WelcomeScreen = ({ activeSession, startSession, onHomeClick }) => (
  <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-[#fdfbf7] relative">
    <button onClick={onHomeClick} className="absolute top-4 left-4 p-2 bg-white/50 rounded-full hover:bg-white transition"><Home size={20} className="text-slate-400"/></button>
    <div className="mb-2"><h1 className="text-2xl font-black mb-1 text-slate-800">{activeSession?.title}</h1><div className="flex justify-center items-center text-xs text-slate-400 font-medium space-x-3"><span className="flex items-center"><MapPin size={10} className="mr-0.5"/>{activeSession?.location}</span><span className="flex items-center"><Calendar size={10} className="mr-0.5"/>{formatDateRange(activeSession?.startDate, activeSession?.endDate)}</span></div></div>
    {activeSession?.mood && <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full mb-8 border ${activeSession.mood.color.replace('bg-','bg-opacity-20 ')}`}><span className="text-lg">{activeSession.mood.emoji}</span><span className="text-sm font-bold">{activeSession.mood.label}な旅</span></div>}
    <div className="w-full max-w-xs space-y-3">
      <button onClick={()=>startSession('food')} className="w-full bg-white p-4 rounded-xl shadow-sm border border-gray-200 font-bold flex items-center justify-center space-x-3 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 transition group"><div className="bg-orange-100 p-2 rounded-full group-hover:bg-orange-200"><Utensils size={18} className="text-orange-500"/></div><span>ごはん・カフェ</span></button>
      <button onClick={()=>startSession('spot')} className="w-full bg-white p-4 rounded-xl shadow-sm border border-gray-200 font-bold flex items-center justify-center space-x-3 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition group"><div className="bg-blue-100 p-2 rounded-full group-hover:bg-blue-200"><Camera size={18} className="text-blue-500"/></div><span>観光・遊ぶ</span></button>
      <button onClick={()=>startSession('all')} className="w-full bg-slate-800 text-white p-4 rounded-xl shadow-lg font-bold flex items-center justify-center space-x-3 hover:bg-slate-700 transition active:scale-95"><div className="bg-slate-700 p-2 rounded-full"><Shuffle size={18}/></div><span>全部おまかせ</span></button>
    </div>
  </div>
);

const SwipingScreen = ({ spots, currentIndex, handleSwipe, showMatchPopup, matchedSpot, closeMatchPopup, activeSession, onBack, onOpenRefine, skipCount }) => {
  if (!spots || spots.length === 0 || currentIndex >= spots.length) {
    return (
      <div className="flex flex-col h-full bg-[#fdfbf7] items-center justify-center p-8 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4"><Search size={32} className="text-gray-300"/></div>
        <p className="text-slate-800 font-bold mb-1">候補がなくなりました</p>
        <p className="text-xs text-slate-500 mb-6">条件を変更して再検索してみましょう</p>
        <button onClick={onOpenRefine} className="bg-indigo-600 text-white px-6 py-3 rounded-full font-bold text-sm shadow-lg hover:bg-indigo-700 transition mb-4">条件を変更して探す</button>
        <button onClick={onBack} className="text-xs text-slate-400 underline font-bold">戻る</button>
      </div>
    );
  }
  const spot = spots[currentIndex];
  return (
    <div className="flex flex-col h-full bg-[#f2f4f6] relative">
      {showMatchPopup && <Confetti />}
      <div className="h-14 bg-white/80 backdrop-blur flex justify-between items-center px-4 sticky top-0 z-20 border-b border-gray-100">
        <button onClick={onBack} className="flex items-center font-extrabold text-sm text-slate-700 hover:opacity-70"><ArrowLeft size={16} className="mr-1"/>{activeSession.title}</button>
        <div className="flex items-center space-x-2">
          <button onClick={onOpenRefine} className={`flex items-center space-x-1 px-3 py-1.5 rounded-full border text-xs font-bold transition shadow-sm relative ${skipCount>=3 ? 'bg-indigo-50 text-indigo-600 border-indigo-200 animate-pulse' : 'bg-white text-slate-600 border-gray-200'}`}><SlidersHorizontal size={14}/><span>条件変更</span>{skipCount>=3 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>}</button>
        </div>
      </div>
      {skipCount >= 3 && <div className="absolute top-16 left-0 right-0 z-30 flex justify-center px-4 pointer-events-none"><div className="bg-indigo-600 text-white text-xs font-bold py-2 px-4 rounded-full shadow-lg flex items-center space-x-2 animate-in slide-in-from-top-2 pointer-events-auto cursor-pointer" onClick={onOpenRefine}><Sparkles size={12} className="text-yellow-300"/><span>好みが合わない？ 条件を変更しよう</span><ChevronRight size={12}/></div></div>}
      <div className="flex-1 p-4 flex flex-col justify-center overflow-hidden relative">
        <div className="w-full bg-white rounded-2xl shadow-xl overflow-hidden h-[65vh] flex flex-col border border-gray-100">
          <div className="relative h-1/2 bg-gray-200 shrink-0">
            <img src={spot.imageUrl} className="w-full h-full object-cover" alt={spot.name}/>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-white pt-12">
              <div className="flex items-center space-x-2 mb-1"><span className="bg-white/20 backdrop-blur px-2 py-0.5 rounded text-xs border border-white/30">{spot.category}</span><span className="text-xs flex items-center opacity-90"><MapPin size={10} className="mr-0.5"/> {spot.distance}</span></div>
              <h2 className="text-2xl font-bold leading-tight shadow-sm">{spot.name}</h2>
            </div>
          </div>
          <div className="flex-1 p-5 overflow-y-auto">
            <div className="flex flex-wrap gap-2 mb-4">{spot.tags?.map(t=><span key={t} className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded font-medium">{t}</span>)}</div>
            <p className="text-sm text-slate-600 mb-4 leading-relaxed">{spot.description}</p>
            <div className="space-y-2">{spot.highlights?.map((h,i)=><div key={i} className="bg-orange-50/50 p-2.5 rounded-xl border border-orange-100"><span className="font-bold text-xs text-orange-600 block mb-0.5">{h.title}</span><span className="text-xs text-slate-700">{h.text}</span></div>)}</div>
          </div>
          <div className="p-4 border-t border-gray-100 flex justify-center space-x-6 pb-6 bg-gradient-to-t from-white via-white to-transparent">
            <button onClick={()=>handleSwipe('left')} className="flex items-center px-6 py-3 rounded-full bg-white border border-gray-200 text-slate-600 font-bold text-sm hover:bg-gray-50 transition shadow-md active:scale-95"><X size={18} className="mr-1.5"/>Skip</button>
            <button onClick={()=>handleSwipe('right')} className="flex items-center px-6 py-3 rounded-full bg-slate-800 text-white font-bold text-sm hover:bg-slate-700 transition shadow-xl active:scale-95"><Heart size={18} className="mr-1.5 fill-pink-400 text-pink-400"/>Keep</button>
          </div>
        </div>
      </div>
      {showMatchPopup && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-in zoom-in-95">
          <div className="bg-white p-6 rounded-3xl w-[85%] max-w-xs text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-blue-50 to-white -z-10"></div>
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg border-4 border-blue-50 text-4xl">🎉</div>
            <h3 className="text-2xl font-black text-slate-800 mb-1">It's a Match!</h3>
            <p className="text-xs text-slate-500 mb-4 font-bold uppercase tracking-wider">パートナーと意見が一致しました</p>
            <div className="bg-slate-50 p-3 rounded-xl mb-6 flex items-center space-x-3 text-left border border-slate-100"><img src={matchedSpot?.imageUrl} className="w-12 h-12 rounded-lg object-cover" alt=""/><div className="overflow-hidden"><p className="text-xs text-slate-400 font-bold">スポット名</p><p className="text-sm font-bold text-slate-800 truncate">{matchedSpot?.name}</p></div></div>
            <button onClick={closeMatchPopup} className="w-full bg-slate-800 text-white py-3.5 rounded-xl font-bold shadow-lg flex justify-center items-center hover:bg-slate-700 transition"><span>リストに追加して次へ</span><ChevronRight size={16} className="ml-1 opacity-60"/></button>
          </div>
        </div>
      )}
    </div>
  );
};

const ResultsScreen = ({ matches, myLikes, activeSession, onHomeClick, onReset, onOpenRefine }) => {
  const [tab, setTab] = useState('matches');
  return (
    <div className="flex flex-col h-full bg-[#fdfbf7]">
      <div className="bg-white/80 backdrop-blur p-4 sticky top-0 z-10 border-b border-gray-100 flex justify-center relative items-center"><button onClick={onHomeClick} className="absolute left-4 text-slate-400 p-2 hover:bg-gray-100 rounded-full transition"><Home size={20}/></button><div className="text-center"><h2 className="font-bold text-slate-800">{activeSession.title}</h2><p className="text-[10px] text-slate-400 font-medium">{formatDateRange(activeSession.startDate, activeSession.endDate)}</p></div></div>
      <div className="flex p-4 pb-0 space-x-2">
        <button onClick={()=>setTab('matches')} className={`flex-1 py-2 rounded-xl text-sm font-bold flex justify-center items-center space-x-2 border transition ${tab==='matches'?'bg-slate-800 text-white border-slate-800 shadow-md':'bg-white text-slate-500 border-gray-200'}`}><Sparkles size={14} className={tab==='matches'?'text-yellow-400':'text-slate-400'}/><span>Matches</span>{matches.length>0&&<span className={`text-xs px-1.5 py-0.5 rounded-full ${tab==='matches'?'bg-white/20':'bg-slate-100'}`}>{matches.length}</span>}</button>
        <button onClick={()=>setTab('likes')} className={`flex-1 py-2 rounded-xl text-sm font-bold flex justify-center items-center space-x-2 border transition ${tab==='likes'?'bg-white border-slate-800 text-slate-800 shadow-md ring-1 ring-slate-800':'bg-white text-slate-500 border-gray-200'}`}><Bookmark size={14} className={tab==='likes'?'text-pink-500':'text-slate-400'}/><span>My Keeps</span>{myLikes.length>0&&<span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded-full text-slate-500">{myLikes.length}</span>}</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {(tab==='matches' ? matches : myLikes).map((spot, i)=>(
          <div key={i} className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm flex h-24 animate-in slide-in-from-bottom-2" style={{animationDelay: `${i*0.05}s`}}>
            <div className="relative w-20 shrink-0"><img src={spot.imageUrl} className="w-full h-full rounded-lg object-cover bg-gray-200" alt=""/>{tab==='likes' && matches.some(m=>m.id===spot.id) && <div className="absolute top-1 left-1 bg-yellow-400 text-white rounded-full p-0.5 border border-white shadow-sm"><Sparkles size={10} fill="currentColor"/></div>}</div>
            <div className="flex-1 ml-3 flex flex-col justify-between">
              <div><h3 className="font-bold text-sm text-slate-800 line-clamp-1">{spot.name}</h3><div className="flex gap-2 mt-1"><span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">{spot.category}</span></div></div>
              <a href={spot.link} target="_blank" rel="noreferrer" className="text-xs text-blue-500 font-bold flex items-center justify-end hover:underline">詳細 <ExternalLink size={10} className="ml-1"/></a>
            </div>
          </div>
        ))}
        {(tab==='matches' ? matches : myLikes).length === 0 && <div className="text-center py-12 text-slate-400 text-sm"><p className="mb-4">リストは空です</p><button onClick={onReset} className="text-indigo-600 font-bold underline">スポットを探す</button></div>}
      </div>
      {matches.length > 0 && tab==='matches' && <div className="p-4 bg-white border-t border-gray-100"><button onClick={()=>window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(matches[matches.length-1].name)}`)} className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold shadow-lg flex justify-center items-center space-x-2 transition hover:bg-slate-700 active:scale-95"><Navigation size={18}/><span>Googleマップでルート</span></button></div>}
    </div>
  );
};

const RefineModal = ({ isOpen, onClose, onRefine, currentSkipCount }) => {
  const [text, setText] = useState('');
  if(!isOpen) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 relative shadow-2xl animate-in zoom-in-95">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1"><X size={20}/></button>
        <h3 className="font-bold text-lg mb-4 flex items-center text-slate-800"><SlidersHorizontal size={20} className="mr-2 text-indigo-600"/>条件を調整</h3>
        {currentSkipCount >= 3 && <div className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs p-3 rounded-xl mb-4 flex items-start"><Info size={14} className="mr-1.5 mt-0.5 shrink-0"/>好みが合わないようです。具体的な要望を教えてください！</div>}
        <textarea value={text} onChange={(e)=>setText(e.target.value)} placeholder="例: もっと安いお店がいい、雨でも楽しめる場所、予算3000円以内など..." className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 text-sm h-32 mb-4 focus:ring-2 ring-indigo-500 outline-none resize-none"/>
        <button onClick={()=>onRefine(text)} className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold flex justify-center items-center hover:bg-slate-700 transition shadow-lg"><Search size={18} className="mr-2"/>再検索</button>
      </div>
    </div>
  );
};
