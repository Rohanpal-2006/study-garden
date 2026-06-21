import { useState, useEffect, useRef, useCallback } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────
const TECHNIQUES = [
  { id: "pomodoro",   label: "Pomodoro",      work: 25, break: 5,  desc: "25 min focus, 5 min break" },
  { id: "52-17",      label: "52/17",          work: 52, break: 17, desc: "52 min focus, 17 min break" },
  { id: "90-20",      label: "Ultradian",      work: 90, break: 20, desc: "90 min focus, 20 min break" },
  { id: "flowtime",   label: "Flowtime",       work: 45, break: 10, desc: "45 min deep flow" },
  { id: "custom",     label: "Custom",         work: 30, break: 10, desc: "Set your own" },
];

const PLANT_STAGES = [
  { minPct: 0,   emoji: "🌱", label: "Seed",     desc: "Just planted" },
  { minPct: 20,  emoji: "🌿", label: "Sprout",   desc: "First leaves!" },
  { minPct: 40,  emoji: "☘️", label: "Sapling",  desc: "Growing strong" },
  { minPct: 60,  emoji: "🌳", label: "Young tree",desc: "Almost there!" },
  { minPct: 80,  emoji: "🌲", label: "Full tree", desc: "Nearly complete!" },
  { minPct: 100, emoji: "🌸", label: "Blooming",  desc: "Fully bloomed!" },
];

const PLANT_TYPES = ["🌸","🌻","🌺","🌹","🌷","🪷","🌼","💐","🎋","🌴","🌵","🎄","🍀","🌾","🪴"];

const fmtTime = (s) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
const fmtDur  = (m) => m >= 60 ? `${Math.floor(m/60)}h ${m%60>0?m%60+"m":""}`.trim() : `${m}m`;
const now     = () => Date.now();

const getStage = (pct) => {
  let stage = PLANT_STAGES[0];
  for (const s of PLANT_STAGES) { if (pct >= s.minPct) stage = s; }
  return stage;
};

const pickPlantType = (duration) => PLANT_TYPES[duration % PLANT_TYPES.length];

// ─── SVG Plant Component ──────────────────────────────────────────────────────
function PlantSVG({ pct, dead = false, tiny = false }) {
  const h = tiny ? 80 : 160;
  const w = tiny ? 60 : 120;
  const alive = !dead;
  const stemH = (pct / 100) * (h * 0.65);
  const hasBud   = pct >= 40;
  const hasLeaf1 = pct >= 20;
  const hasLeaf2 = pct >= 55;
  const hasLeaf3 = pct >= 75;
  const hasFlower= pct >= 95;
  const cx = w / 2;
  const groundY = h * 0.82;
  const stemTop = groundY - stemH;

  const leafColor  = dead ? "#6b5a3a" : "#4a9e5c";
  const stemColor  = dead ? "#7a6040" : "#3d8b4e";
  const flowerCol  = dead ? "#7a6040" : "#f4a261";
  const petalCol   = dead ? "#8b7355" : "#e76f51";
  const soilColor  = "#8B6914";
  const potColor   = dead ? "#7a6040" : "#c47c3e";

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow: "visible", filter: dead ? "grayscale(0.6) brightness(0.7)" : "none", transition: "filter 1s" }}>
      {/* Pot */}
      <ellipse cx={cx} cy={groundY+8} rx={w*0.28} ry={5} fill="#5a3e1b" opacity="0.4"/>
      <path d={`M${cx-w*0.22} ${groundY} Q${cx} ${groundY+18} ${cx+w*0.22} ${groundY} Z`} fill={potColor}/>
      <rect x={cx-w*0.26} y={groundY-4} width={w*0.52} height={7} rx={3} fill={dead?"#8b6040":"#d4924e"}/>
      {/* Soil */}
      <ellipse cx={cx} cy={groundY-2} rx={w*0.22} ry={4} fill={soilColor}/>

      {/* Stem */}
      {stemH > 0 && (
        <path
          d={`M${cx} ${groundY-2} Q${cx + (dead?-4:Math.sin(pct/30)*6)} ${groundY - stemH*0.5} ${cx} ${stemTop}`}
          stroke={stemColor} strokeWidth={tiny?2.5:4} fill="none" strokeLinecap="round"
          style={{ transition: "all 1s ease" }}
        />
      )}

      {/* Leaves */}
      {hasLeaf1 && (
        <ellipse cx={cx - (tiny?10:18)} cy={groundY - stemH * 0.35} rx={tiny?8:14} ry={tiny?4:7}
          fill={leafColor} transform={`rotate(-30 ${cx-(tiny?10:18)} ${groundY-stemH*0.35})`}
          style={{ transition: "all 1s ease" }} opacity={dead?0.7:1}/>
      )}
      {hasLeaf2 && (
        <ellipse cx={cx + (tiny?10:18)} cy={groundY - stemH * 0.6} rx={tiny?7:13} ry={tiny?4:6}
          fill={leafColor} transform={`rotate(30 ${cx+(tiny?10:18)} ${groundY-stemH*0.6})`}
          style={{ transition: "all 1s ease" }} opacity={dead?0.7:1}/>
      )}
      {hasLeaf3 && (
        <ellipse cx={cx - (tiny?8:14)} cy={groundY - stemH * 0.8} rx={tiny?6:11} ry={tiny?3:5}
          fill={leafColor} transform={`rotate(-25 ${cx-(tiny?8:14)} ${groundY-stemH*0.8})`}
          style={{ transition: "all 1s ease" }} opacity={dead?0.7:1}/>
      )}

      {/* Bud / Flower */}
      {hasBud && !hasFlower && (
        <circle cx={cx} cy={stemTop} r={tiny?5:8} fill={flowerCol} style={{ transition: "all 1s ease" }}/>
      )}
      {hasFlower && (
        <>
          {[0,60,120,180,240,300].map(a => (
            <ellipse key={a} cx={cx + (tiny?9:15)*Math.cos(a*Math.PI/180)} cy={stemTop + (tiny?9:15)*Math.sin(a*Math.PI/180)}
              rx={tiny?5:8} ry={tiny?3:5} fill={petalCol}
              transform={`rotate(${a} ${cx + (tiny?9:15)*Math.cos(a*Math.PI/180)} ${stemTop + (tiny?9:15)*Math.sin(a*Math.PI/180)})`}
              opacity={dead?0.6:1}/>
          ))}
          <circle cx={cx} cy={stemTop} r={tiny?5:8} fill={flowerCol}/>
        </>
      )}

      {/* Dead wilting */}
      {dead && stemH > 0 && (
        <path d={`M${cx} ${stemTop} Q${cx+20} ${stemTop+10} ${cx+15} ${stemTop+25}`}
          stroke={stemColor} strokeWidth={tiny?2:3} fill="none" strokeLinecap="round" opacity="0.6"/>
      )}
    </svg>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function StudyGarden() {
  const [page, setPage] = useState("home"); // home | timer | garden
  const [technique, setTechnique] = useState(TECHNIQUES[0]);
  const [customWork, setCustomWork] = useState(30);
  const [customBreak, setCustomBreak] = useState(10);

  // Timer state
  const [phase, setPhase] = useState("idle"); // idle | work | break | done
  const [secsLeft, setSecsLeft] = useState(0);
  const [totalSecs, setTotalSecs] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [sessionName, setSessionName] = useState("");
  const [currentPlant, setCurrentPlant] = useState(null);

  // Garden
  const [plants, setPlants] = useState(() => {
    try { const s = localStorage.getItem("sg_plants"); return s ? JSON.parse(s) : []; } catch { return []; }
  });

  const [gardenTab, setGardenTab] = useState("alive"); // alive | dead
  const [toast, setToast] = useState(null);
  const intervalRef = useRef(null);
  const visibleRef = useRef(true);

  useEffect(() => {
    try { localStorage.setItem("sg_plants", JSON.stringify(plants)); } catch {}
  }, [plants]);

  const showToast = (msg, type="info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Page visibility — kill plant if user leaves during work
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && phase === "work" && currentPlant) {
        visibleRef.current = false;
      }
      if (!document.hidden && !visibleRef.current && phase === "work" && currentPlant) {
        // came back — kill
        killCurrentPlant("You left the page 😢");
        visibleRef.current = true;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [phase, currentPlant]);

  const killCurrentPlant = useCallback((reason = "Session abandoned") => {
    if (!currentPlant) return;
    clearInterval(intervalRef.current);
    const pct = Math.round((elapsed / totalSecs) * 100);
    const dead = {
      ...currentPlant,
      status: "dead",
      deathReason: reason,
      finalPct: pct,
      diedAt: now(),
      stage: getStage(pct).label,
    };
    setPlants(p => [...p, dead]);
    setCurrentPlant(null);
    setPhase("idle");
    setElapsed(0);
    showToast(`🪦 ${reason} — plant saved to garden`, "error");
  }, [currentPlant, elapsed, totalSecs]);

  // Timer tick
  useEffect(() => {
    if (phase === "work" || phase === "break") {
      intervalRef.current = setInterval(() => {
        setSecsLeft(s => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            if (phase === "work") {
              // Work done!
              setElapsed(prev => {
                const newEl = prev + 1;
                // Bloom the plant
                if (currentPlant) {
                  const bloomed = { ...currentPlant, status: "alive", finalPct: 100, stage: "Blooming", bloomedAt: now() };
                  setPlants(p => [...p, bloomed]);
                  setCurrentPlant(null);
                }
                return newEl;
              });
              setPhase("break");
              const t = technique.id === "custom" ? customBreak : technique.break;
              setTotalSecs(t * 60);
              return t * 60;
            } else {
              setPhase("done");
              return 0;
            }
          }
          if (phase === "work") setElapsed(e => e + 1);
          return s - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [phase, technique, customBreak, currentPlant]);

  const workMins = technique.id === "custom" ? customWork : technique.work;
  const workSecs = workMins * 60;
  const pct = phase === "work" ? Math.round((elapsed / workSecs) * 100) : (phase === "done" ? 100 : (currentPlant ? Math.round((elapsed / workSecs) * 100) : 0));
  const stage = getStage(Math.min(pct, 100));

  const startSession = () => {
    const wm = technique.id === "custom" ? customWork : technique.work;
    const ws = wm * 60;
    const plant = {
      id: Date.now().toString(),
      name: sessionName || `${technique.label} Session`,
      technique: technique.label,
      duration: wm,
      plantType: pickPlantType(wm),
      startedAt: now(),
      status: "growing",
      finalPct: 0,
    };
    setCurrentPlant(plant);
    setTotalSecs(ws);
    setSecsLeft(ws);
    setElapsed(0);
    setPhase("work");
    setPage("timer");
    visibleRef.current = true;
    showToast("🌱 Your plant is growing — stay focused!");
  };

  const giveUp = () => {
    killCurrentPlant("Session abandoned early");
    setPage("home");
  };

  const finishBreak = () => {
    setPhase("done");
  };

  const alivePlants = plants.filter(p => p.status === "alive");
  const deadPlants  = plants.filter(p => p.status === "dead");

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily:"'Nunito', sans-serif", minHeight:"100vh", background:"#0f1a0f", color:"#e8f5e9", position:"relative", overflowX:"hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;900&family=Playfair+Display:ital,wght@0,700;1,600&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-thumb{background:#2d4a2d;border-radius:4px}
        button{cursor:pointer;font-family:inherit}
        .fade{animation:fd .35s ease}
        @keyframes fd{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        .card{background:#162016;border:1px solid #1f3320;border-radius:20px}
        .glow{box-shadow:0 0 30px #4caf5030}
        .tech-btn{background:#162016;border:1px solid #243824;border-radius:14px;padding:12px 16px;color:#a5d6a7;font-size:13px;font-weight:700;transition:all .2s;text-align:left}
        .tech-btn:hover,.tech-btn.active{background:#1b3a1b;border-color:#4caf50;color:#81c784}
        .big-btn{background:linear-gradient(135deg,#2e7d32,#66bb6a);border:none;border-radius:16px;color:#fff;font-weight:900;font-size:17px;padding:16px 36px;transition:all .2s;letter-spacing:.03em}
        .big-btn:hover{transform:translateY(-2px);box-shadow:0 8px 24px #4caf5055}
        .big-btn:disabled{opacity:.4;transform:none;cursor:not-allowed}
        .quit-btn{background:#1a0a0a;border:1px solid #3d1515;border-radius:12px;color:#ef9a9a;padding:10px 22px;font-weight:700;font-size:14px;transition:all .2s}
        .quit-btn:hover{background:#2d1010;border-color:#e57373}
        .tab-btn{background:none;border:none;color:#558b2f;padding:8px 20px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;border-bottom:2px solid transparent;transition:all .2s}
        .tab-btn.active{color:#a5d6a7;border-color:#4caf50}
        .plant-card{background:#162016;border:1px solid #1f3320;border-radius:16px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:8px;transition:all .2s;cursor:default}
        .plant-card:hover{transform:translateY(-3px);border-color:#2e7d32}
        .dead-card{border-color:#3d1515;background:#130d0d}
        .dead-card:hover{border-color:#5d2020}
        .nav-pill{background:#162016;border:1px solid #1f3320;border-radius:50px;padding:8px 20px;color:#a5d6a7;font-size:13px;font-weight:700;transition:all .2s}
        .nav-pill.active,.nav-pill:hover{background:#1b3a1b;border-color:#4caf50}
        .input-f{background:#0f1a0f;border:1px solid #243824;border-radius:12px;padding:10px 14px;color:#e8f5e9;font-family:inherit;font-size:14px;width:100%;transition:border .2s}
        .input-f:focus{outline:none;border-color:#4caf50}
        .num-inp{background:#0f1a0f;border:1px solid #243824;border-radius:10px;padding:8px 12px;color:#e8f5e9;font-family:inherit;font-size:14px;width:70px;text-align:center}
        .num-inp:focus{outline:none;border-color:#4caf50}
        .pulse{animation:pulse 2s infinite}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:.6}}
        .leaf-bg{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:0}
        .leaf{position:absolute;opacity:.04;font-size:80px;animation:drift 20s linear infinite}
        @keyframes drift{from{transform:translateY(100vh) rotate(0deg)}to{transform:translateY(-120px) rotate(360deg)}}
        .toast{position:fixed;bottom:28px;left:50%;transform:translateX(-50%);background:#1b3a1b;border:1px solid #2e7d32;padding:11px 26px;border-radius:50px;font-size:13px;font-weight:700;z-index:999;animation:fd .2s;box-shadow:0 8px 32px #0008;white-space:nowrap}
        @media(max-width:600px){.grid3{grid-template-columns:repeat(2,1fr)!important}}
      `}</style>

      {/* Floating leaf bg */}
      <div className="leaf-bg">
        {["🍃","🌿","🍀","🌱","🌾"].map((l,i) => (
          <div key={i} className="leaf" style={{ left:`${10+i*20}%`, animationDelay:`${i*4}s`, animationDuration:`${15+i*3}s` }}>{l}</div>
        ))}
      </div>

      {/* Nav */}
      <nav style={{ position:"relative", zIndex:10, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"18px 28px", borderBottom:"1px solid #1f3320" }}>
        <div>
          <div style={{ fontFamily:"'Playfair Display',serif", fontWeight:700, fontSize:22, color:"#a5d6a7", letterSpacing:"-.01em" }}>🌿 StudyGarden</div>
          <div style={{ fontSize:10, color:"#558b2f", letterSpacing:".12em", textTransform:"uppercase" }}>Grow while you learn</div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          {[["home","🏠 Home"],["timer","⏱ Focus"],["garden","🌸 Garden"]].map(([p,l]) => (
            <button key={p} className={`nav-pill ${page===p?"active":""}`} onClick={() => {
              if (p === "timer" && phase === "idle") return;
              setPage(p);
            }}>{l}</button>
          ))}
        </div>
      </nav>

      {/* ── HOME PAGE ─────────────────────────────────────────────────── */}
      {page === "home" && (
        <div className="fade" style={{ position:"relative", zIndex:1, maxWidth:700, margin:"0 auto", padding:"36px 20px" }}>
          <div style={{ textAlign:"center", marginBottom:40 }}>
            <div style={{ fontFamily:"'Playfair Display',serif", fontStyle:"italic", fontSize:40, color:"#81c784", lineHeight:1.1, marginBottom:10 }}>
              Plant your focus,<br/>harvest your growth.
            </div>
            <div style={{ color:"#558b2f", fontSize:15 }}>Choose a technique, set your goal, and watch your garden bloom 🌸</div>
          </div>

          {/* Technique picker */}
          <div className="card" style={{ padding:24, marginBottom:20 }}>
            <div style={{ fontSize:11, color:"#558b2f", letterSpacing:".1em", textTransform:"uppercase", marginBottom:14, fontWeight:700 }}>Study Technique</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10 }}>
              {TECHNIQUES.map(t => (
                <button key={t.id} className={`tech-btn ${technique.id===t.id?"active":""}`} onClick={() => setTechnique(t)}>
                  <div style={{ fontSize:15, marginBottom:2 }}>{t.label}</div>
                  <div style={{ fontSize:11, color:"#558b2f", fontWeight:400 }}>{t.desc}</div>
                </button>
              ))}
            </div>

            {technique.id === "custom" && (
              <div style={{ display:"flex", gap:20, marginTop:16, alignItems:"center", flexWrap:"wrap" }}>
                <div>
                  <div style={{ fontSize:11, color:"#558b2f", marginBottom:6 }}>Work (min)</div>
                  <input className="num-inp" type="number" min={5} max={180} value={customWork} onChange={e => setCustomWork(+e.target.value)} />
                </div>
                <div>
                  <div style={{ fontSize:11, color:"#558b2f", marginBottom:6 }}>Break (min)</div>
                  <input className="num-inp" type="number" min={1} max={60} value={customBreak} onChange={e => setCustomBreak(+e.target.value)} />
                </div>
              </div>
            )}
          </div>

          {/* Session name */}
          <div className="card" style={{ padding:20, marginBottom:24 }}>
            <div style={{ fontSize:11, color:"#558b2f", letterSpacing:".1em", textTransform:"uppercase", marginBottom:10, fontWeight:700 }}>Session Name (optional)</div>
            <input className="input-f" value={sessionName} onChange={e => setSessionName(e.target.value)}
              placeholder={`e.g. "Math Chapter 3" or "React revision"…`} />
          </div>

          {/* Plant preview */}
          <div className="card glow" style={{ padding:28, marginBottom:28, display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
            <div style={{ color:"#558b2f", fontSize:12, letterSpacing:".08em", textTransform:"uppercase", fontWeight:700 }}>Your plant will grow like this</div>
            <div style={{ display:"flex", gap:16, alignItems:"flex-end" }}>
              {[0, 40, 75, 100].map(p => (
                <div key={p} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                  <PlantSVG pct={p} tiny />
                  <div style={{ fontSize:9, color:"#558b2f" }}>{p}%</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize:13, color:"#81c784", fontWeight:600 }}>
              {fmtDur(workMins)} session → {pickPlantType(workMins)} full bloom!
            </div>
          </div>

          <div style={{ display:"flex", justifyContent:"center" }}>
            <button className="big-btn" onClick={startSession}>
              🌱 Start Growing
            </button>
          </div>

          {/* Stats bar */}
          <div style={{ display:"flex", justifyContent:"center", gap:32, marginTop:36 }}>
            <Stat val={alivePlants.length} label="Plants Grown" icon="🌸" />
            <Stat val={deadPlants.length} label="Plants Lost" icon="🪦" />
            <Stat val={plants.length} label="Total Sessions" icon="📚" />
          </div>
        </div>
      )}

      {/* ── TIMER PAGE ────────────────────────────────────────────────── */}
      {page === "timer" && (
        <div className="fade" style={{ position:"relative", zIndex:1, maxWidth:540, margin:"0 auto", padding:"36px 20px", display:"flex", flexDirection:"column", alignItems:"center", gap:28 }}>

          {phase === "idle" && (
            <div style={{ textAlign:"center", color:"#558b2f" }}>
              <div style={{ fontSize:20 }}>No active session</div>
              <button className="big-btn" style={{ marginTop:20 }} onClick={() => setPage("home")}>← Go set one up</button>
            </div>
          )}

          {(phase === "work" || phase === "break") && (
            <>
              {/* Phase badge */}
              <div style={{
                background: phase === "work" ? "#1b3a1b" : "#1a2a3a",
                border: `1px solid ${phase === "work" ? "#2e7d32" : "#1565c0"}`,
                borderRadius: 50, padding: "6px 20px",
                fontSize: 12, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase",
                color: phase === "work" ? "#81c784" : "#64b5f6",
              }}>
                {phase === "work" ? "🌿 Focus Time" : "☕ Break Time"}
              </div>

              {/* Session name */}
              <div style={{ fontFamily:"'Playfair Display',serif", fontSize:22, color:"#a5d6a7", textAlign:"center" }}>
                {currentPlant?.name || "Study Session"}
              </div>

              {/* Plant */}
              <div style={{ position:"relative" }}>
                <PlantSVG pct={phase === "work" ? Math.min(pct, 99) : 100} />
                <div style={{ position:"absolute", top:-12, right:-12, background:"#162016", border:"1px solid #2e7d32", borderRadius:50, padding:"4px 10px", fontSize:12, fontWeight:700, color:"#81c784" }}>
                  {stage.emoji} {stage.label}
                </div>
              </div>

              {/* Timer ring */}
              <div style={{ position:"relative", width:180, height:180 }}>
                <svg width="180" height="180" viewBox="0 0 180 180">
                  <circle cx="90" cy="90" r="78" fill="none" stroke="#1f3320" strokeWidth="10"/>
                  <circle cx="90" cy="90" r="78" fill="none"
                    stroke={phase === "work" ? "#4caf50" : "#42a5f5"}
                    strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={`${2*Math.PI*78}`}
                    strokeDashoffset={`${2*Math.PI*78*(secsLeft/totalSecs)}`}
                    transform="rotate(-90 90 90)" style={{ transition:"stroke-dashoffset 1s linear" }}/>
                </svg>
                <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
                  <div style={{ fontSize:38, fontWeight:900, color:"#e8f5e9", letterSpacing:"-.02em" }}>{fmtTime(secsLeft)}</div>
                  <div style={{ fontSize:11, color:"#558b2f", letterSpacing:".08em" }}>{phase === "work" ? `${Math.round(pct)}% grown` : "rest up"}</div>
                </div>
              </div>

              {/* Progress bar */}
              {phase === "work" && (
                <div style={{ width:"100%", maxWidth:320 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"#558b2f", marginBottom:6 }}>
                    <span>Plant growth</span><span>{Math.round(pct)}%</span>
                  </div>
                  <div style={{ height:8, background:"#162016", borderRadius:8, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${pct}%`, background:"linear-gradient(90deg,#2e7d32,#81c784)", borderRadius:8, transition:"width 1s linear" }}/>
                  </div>
                  <div style={{ display:"flex", justifyContent:"space-between", marginTop:8 }}>
                    {PLANT_STAGES.map(s => (
                      <div key={s.label} style={{ fontSize:16, opacity: pct >= s.minPct ? 1 : 0.2, transition:"opacity .5s", title:s.label }}>{s.emoji}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Warning */}
              {phase === "work" && (
                <div style={{ background:"#1a100a", border:"1px solid #3d2010", borderRadius:12, padding:"10px 18px", fontSize:12, color:"#ff8a65", textAlign:"center", maxWidth:320 }}>
                  ⚠️ Leaving this tab will <strong>kill your plant</strong>. Stay focused!
                </div>
              )}

              {phase === "break" && (
                <button className="big-btn" onClick={finishBreak}>✅ Done resting</button>
              )}

              {phase === "work" && (
                <button className="quit-btn" onClick={giveUp}>🪦 Give up (kills plant)</button>
              )}
            </>
          )}

          {phase === "done" && (
            <div className="fade" style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:20, textAlign:"center" }}>
              <div style={{ fontSize:60 }}>🎉</div>
              <div style={{ fontFamily:"'Playfair Display',serif", fontSize:28, color:"#81c784" }}>Session Complete!</div>
              <PlantSVG pct={100} />
              <div style={{ color:"#a5d6a7", fontSize:15 }}>Your plant is fully bloomed and saved to the garden! 🌸</div>
              <div style={{ display:"flex", gap:12 }}>
                <button className="big-btn" onClick={() => { setPhase("idle"); setPage("home"); }}>🌱 New Session</button>
                <button className="nav-pill" onClick={() => { setPhase("idle"); setPage("garden"); }}>🌸 See Garden</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── GARDEN PAGE ───────────────────────────────────────────────── */}
      {page === "garden" && (
        <div className="fade" style={{ position:"relative", zIndex:1, maxWidth:800, margin:"0 auto", padding:"32px 20px" }}>
          <div style={{ fontFamily:"'Playfair Display',serif", fontSize:30, color:"#81c784", marginBottom:6 }}>🌿 My Garden</div>
          <div style={{ color:"#558b2f", fontSize:14, marginBottom:24 }}>Every plant is a study session — yours to keep forever.</div>

          {/* Stats */}
          <div style={{ display:"flex", gap:16, flexWrap:"wrap", marginBottom:28 }}>
            <StatCard icon="🌸" val={alivePlants.length} label="Bloomed" color="#2e7d32" />
            <StatCard icon="🪦" val={deadPlants.length} label="Lost" color="#7d2e2e" />
            <StatCard icon="⏱️" val={fmtDur(plants.reduce((s,p)=>s+(p.duration||0),0))} label="Total studied" color="#1a5276" />
          </div>

          {/* Tabs */}
          <div style={{ display:"flex", gap:0, borderBottom:"1px solid #1f3320", marginBottom:24 }}>
            <button className={`tab-btn ${gardenTab==="alive"?"active":""}`} onClick={() => setGardenTab("alive")}>🌸 Grown Plants ({alivePlants.length})</button>
            <button className={`tab-btn ${gardenTab==="dead"?"active":""}`} onClick={() => setGardenTab("dead")}>🪦 Lost Plants ({deadPlants.length})</button>
          </div>

          {/* Alive */}
          {gardenTab === "alive" && (
            alivePlants.length === 0
              ? <Empty msg="No plants yet! Complete a session to grow your first plant 🌱" />
              : <div className="grid3" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
                  {alivePlants.slice().reverse().map(p => (
                    <div key={p.id} className="plant-card">
                      <PlantSVG pct={100} tiny />
                      <div style={{ fontWeight:700, fontSize:14, color:"#a5d6a7", textAlign:"center" }}>{p.name}</div>
                      <div style={{ fontSize:11, color:"#558b2f" }}>{p.technique} · {fmtDur(p.duration)}</div>
                      <div style={{ fontSize:10, color:"#2e7d32", background:"#0a1f0a", borderRadius:20, padding:"3px 10px", marginTop:2 }}>🌸 Bloomed</div>
                      <div style={{ fontSize:10, color:"#3a5a3a" }}>{p.bloomedAt ? new Date(p.bloomedAt).toLocaleDateString() : ""}</div>
                    </div>
                  ))}
                </div>
          )}

          {/* Dead */}
          {gardenTab === "dead" && (
            deadPlants.length === 0
              ? <Empty msg="No lost plants! Keep up the great work 💪" />
              : <div className="grid3" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
                  {deadPlants.slice().reverse().map(p => (
                    <div key={p.id} className="plant-card dead-card">
                      <PlantSVG pct={p.finalPct || 0} dead tiny />
                      <div style={{ fontWeight:700, fontSize:14, color:"#ef9a9a", textAlign:"center" }}>{p.name}</div>
                      <div style={{ fontSize:11, color:"#7f5050" }}>{p.technique} · {fmtDur(p.duration)}</div>
                      <div style={{ fontSize:11, color:"#e57373", textAlign:"center" }}>Reached {p.finalPct}%</div>
                      <div style={{ fontSize:10, color:"#c62828", background:"#1a0808", borderRadius:20, padding:"3px 10px" }}>🪦 {p.deathReason || "Abandoned"}</div>
                      <div style={{ fontSize:10, color:"#5a3030" }}>{p.diedAt ? new Date(p.diedAt).toLocaleDateString() : ""}</div>
                    </div>
                  ))}
                </div>
          )}

          {/* Clear garden */}
          {plants.length > 0 && (
            <div style={{ marginTop:40, textAlign:"center" }}>
              <button className="quit-btn" style={{ fontSize:12 }} onClick={() => {
                if (window.confirm("Clear entire garden? This cannot be undone.")) { setPlants([]); showToast("Garden cleared","error"); }
              }}>🗑️ Clear garden</button>
            </div>
          )}
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="toast" style={{ color: toast.type==="error" ? "#ef9a9a" : "#a5d6a7", borderColor: toast.type==="error"?"#7d2e2e":"#2e7d32", background: toast.type==="error"?"#1a0808":"#0a1f0a" }}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function Stat({ val, label, icon }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
      <div style={{ fontSize:28 }}>{icon}</div>
      <div style={{ fontFamily:"'Playfair Display',serif", fontWeight:700, fontSize:22, color:"#81c784" }}>{val}</div>
      <div style={{ fontSize:11, color:"#558b2f", letterSpacing:".06em", textTransform:"uppercase" }}>{label}</div>
    </div>
  );
}

function StatCard({ icon, val, label, color }) {
  return (
    <div style={{ background:"#162016", border:`1px solid ${color}44`, borderRadius:14, padding:"14px 20px", display:"flex", gap:12, alignItems:"center" }}>
      <div style={{ fontSize:26 }}>{icon}</div>
      <div>
        <div style={{ fontFamily:"'Playfair Display',serif", fontWeight:700, fontSize:20, color:"#e8f5e9" }}>{val}</div>
        <div style={{ fontSize:11, color:"#558b2f" }}>{label}</div>
      </div>
    </div>
  );
}

function Empty({ msg }) {
  return (
    <div style={{ textAlign:"center", padding:"60px 20px", color:"#2d4a2d", fontSize:15 }}>
      <div style={{ fontSize:50, marginBottom:12 }}>🌱</div>
      {msg}
    </div>
  );
}
