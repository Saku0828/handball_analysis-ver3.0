/* ===============================
   xGモデル
================================ */
let xgTable = {};
let xgReady = false;

/* ===============================
   定数
================================ */
const AREA = 18;

/* 半円内に正しく収まる角度 */
const ANGLES = [
  [-150, -120],
  [-120, -95],
  [-95, -85],
  [-85, -75],
  [-75, -50],
  [-50, -30],
];

const R6 = 70;
const R7 = 100;
const R9 = 135;
const RMAX = 170;

/* ===============================
   チーム別データ
================================ */
const teams = {
  A: { shots: Array(AREA).fill(0), xg: Array(AREA).fill(0), g: 0, s: 0 },
  B: { shots: Array(AREA).fill(0), xg: Array(AREA).fill(0), g: 0, s: 0 }
};

let mode = "shot";

/* ===============================
   CSV読み込み（あなたのCSV対応版）
================================ */
fetch("xg_table.csv")
  .then(res => res.text())
  .then(csv => {
    const lines = csv.trim().split("\n");
    const headers = lines.shift().split(",");

    lines.forEach(line => {
      const values = line.split(",");
      const row = {};
      headers.forEach((h, i) => row[h.trim()] = values[i]?.trim());

      /* 列名は日本語、コースは文字列 */
      const d = Number(row["距離"]);
      const a = Number(row["角度"]);
      const f = Number(row["フリー"]);
      const rate = Number(row["確率"]);

      let c = 0;
      if (row["コース"] === "pull") c = 1;
      if (row["コース"] === "center") c = 2;
      if (row["コース"] === "push") c = 3;

      if (!d || !a || !c) return;

      xgTable[d] ??= {};
      xgTable[d][a] ??= {};
      xgTable[d][a][c] ??= {};
      xgTable[d][a][c][f] = rate;
    });

    xgReady = true;
    document.getElementById("loading").style.display = "none";
    console.log("xGモデル読み込み完了", xgTable);
  });

function calcXG(d, a, c, f) {
  return xgTable?.[d]?.[a]?.[c]?.[f] ?? 0;
}

function areaIndex(d, a) {
  return (d - 1) * 6 + (a - 1);
}

/* ===============================
   シュート追加
================================ */
function addShot() {
  if (!xgReady) {
    alert("xGモデルを読み込み中です。");
    return;
  }

  const t = team.value;
  const d = Number(distance.value);
  const a = Number(angle.value);
  const c = Number(course.value);
  const f = Number(free.value);
  const g = Number(goal.value);

  const xg = calcXG(d, a, c, f);
  const idx = areaIndex(d, a);

  teams[t].shots[idx]++;
  teams[t].xg[idx] += xg;
  teams[t].g += g;
  teams[t].s++;

  updateStats();
  draw();
  autoComment();
}

/* ===============================
   集計
================================ */
function updateStats() {
  ["A", "B"].forEach(T => {
    const totalXG = teams[T].xg.reduce((a, b) => a + b, 0);

    document.getElementById("g" + T).textContent = teams[T].g;
    document.getElementById("xg" + T).textContent = totalXG.toFixed(2);
    document.getElementById("diff" + T).textContent =
      (teams[T].g - totalXG).toFixed(2);
    document.getElementById("rate" + T).textContent =
      teams[T].s ? Math.round((teams[T].g / teams[T].s) * 100) + "%" : "0%";
  });
}

/* ===============================
   ヒートマップ
================================ */
function draw() {
  drawTeam("A", "courtA");
  drawTeam("B", "courtB");
}

function drawTeam(T, id) {
  const c = document.getElementById(id);
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);

  const cx = c.width / 2;
  const gy = c.height - 15;

  [R6, R9].forEach(r => {
    ctx.beginPath();
    ctx.arc(cx, gy, r, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  });

  const data = mode === "shot" ? teams[T].shots : teams[T].xg;
  const max = Math.max(...data, 1);

  data.forEach((v, i) => {
    if (!v) return;

    const d = Math.floor(i / 6);
    const a = i % 6;

    const r1 = d === 0 ? R6 : d === 1 ? R7 : R9;
    const r2 = d === 0 ? R7 : d === 1 ? R9 : RMAX;

    const ang1 = ANGLES[a][0] * Math.PI / 180;
    const ang2 = ANGLES[a][1] * Math.PI / 180;

    ctx.beginPath();
    ctx.arc(cx, gy, r2, ang1, ang2);
    ctx.arc(cx, gy, r1, ang2, ang1, true);
    ctx.closePath();

    ctx.fillStyle = `rgba(255,0,0,${v / max})`;
    ctx.fill();
  });
}

/* ===============================
   自動コメント
================================ */
function autoComment() {
  const xgA = teams.A.xg.reduce((a, b) => a + b, 0);
  const diff = teams.A.g - xgA;

  comment.textContent =
    diff > 1 ? "自チームは決定力が非常に高い試合です。"
    : diff < -1 ? "自チームはxGに対して得点が不足しています。"
    : "xG通りの妥当な試合展開です。";
}
