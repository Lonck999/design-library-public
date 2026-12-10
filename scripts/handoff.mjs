#!/usr/bin/env node
/**
 * handoff.mjs —— 階段性寫入 .last-auto-run.json
 *
 * ## 為什麼存在（2026-08-31 建立）
 *
 * 夜間 cron（job 666e4a7f0ae4）原本「全部做完才寫交接檔」。
 * 2026-08-29 與 08-30 兩晚 gateway 中途重啟，行程在最後一步前被砍：
 *
 *   - foundry-grid（8/29 23:50）與 wobble-orchard（8/30 23:33）**確實做出來了**
 *   - 但 .last-auto-run.json 停留在 2026-08-28
 *   - 隔天 09:35 的推播看到舊日期 → 判定「連續多天沒跑」→ 拒推
 *   - Lonck 連續三天收到錯誤訊息，成果躺在硬碟裡沒人知道
 *
 * 根因不是判斷邏輯錯，是**交接檔的寫入時機錯**：
 * 狀態只在終點寫一次，過程中被砍就什麼都不留。
 *
 * 正解：每完成一步就落地一次。行程隨時被砍，都還原得出「做到哪」。
 *
 * ## 用法
 *
 *   node scripts/handoff.mjs start --slug ibm --style corporate-neutral \
 *        --url https://api.example.com/ --task new --why "配額補企業風"
 *   node scripts/handoff.mjs stage capture
 *   node scripts/handoff.mjs stage probe
 *   node scripts/handoff.mjs stage extract
 *   node scripts/handoff.mjs set --bundle carbon-enterprise
 *   node scripts/handoff.mjs stage bundle
 *   node scripts/handoff.mjs set --verify-status passed --screenshot /abs/path.png
 *   node scripts/handoff.mjs push --highlight "..." --highlight "..."
 *   node scripts/handoff.mjs done
 *   node scripts/handoff.mjs fail --error "capture 逾時"
 *
 * ## 規則
 *
 * - `start` 之外的所有指令都是 **merge**，不覆蓋既有欄位
 * - 寫入一律 tmp + rename（原子性），避免被砍在寫到一半留下壞 JSON
 * - `date` 只在 `start` 設定，取自系統時間
 * - 每個 stage 都記時間戳，進 `stages[]`，死在哪一步看得出來
 */
import { readFileSync, writeFileSync, renameSync, existsSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const HANDOFF = join(ROOT, ".last-auto-run.json");

const STAGES = ["start", "capture", "probe", "extract", "bundle", "verify", "push", "done"];

function readHandoff() {
  if (!existsSync(HANDOFF)) return {};
  try {
    return JSON.parse(readFileSync(HANDOFF, "utf-8"));
  } catch (e) {
    console.error(`⚠ 既有交接檔壞掉（${e.message}），視為空白重新開始`);
    return {};
  }
}

function writeHandoff(obj) {
  // 原子寫入：先寫暫存檔再 rename，行程被砍不會留下半截 JSON
  const tmp = join(mkdtempSync(join(tmpdir(), "handoff-")), "h.json");
  writeFileSync(tmp, JSON.stringify(obj, null, 2) + "\n", "utf-8");
  renameSync(tmp, HANDOFF);
}

function nowIso() {
  // 本機時間（+08:00），與 cron 排程同時區
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? "+" : "-";
  const oh = pad(Math.floor(Math.abs(off) / 60));
  const om = pad(Math.abs(off) % 60);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${oh}:${om}`
  );
}

function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const val = argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") ? argv[++i] : true;
      // 可重複的旗標收成陣列
      if (key === "highlight" || key === "warning") {
        out[key] = out[key] || [];
        out[key].push(val);
      } else {
        out[key] = val;
      }
    } else {
      out._.push(a);
    }
  }
  return out;
}

function recordStage(data, name) {
  data.stage = name;
  data.stageAt = nowIso();
  data.stages = data.stages || [];
  data.stages.push({ stage: name, at: nowIso() });
  return data;
}

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];

if (!cmd) {
  console.error("用法：handoff.mjs <start|stage|set|done|fail|show> [--flags]");
  process.exit(2);
}

let data = readHandoff();

switch (cmd) {
  case "start": {
    // start 是唯一會重置交接檔的指令
    data = {
      date: today(),
      startedAt: nowIso(),
      status: "in_progress",
      slug: args.slug || null,
      bundle: args.bundle || null,
      style: args.style || null,
      url: args.url || null,
      task: args.task || "new",
      why: args.why || null,
      highlights: [],
      warnings_handled: [],
      verify_status: null,
      screenshot: null,
      stages: [],
    };
    recordStage(data, "start");
    break;
  }

  case "stage": {
    const name = args._[1];
    if (!name) {
      console.error("stage 需要階段名稱，建議用：" + STAGES.join(" / "));
      process.exit(2);
    }
    if (!data.date) {
      // 沒 start 過就 stage —— 補一份最小骨架，總比什麼都不留好
      data.date = today();
      data.status = "in_progress";
      data.stages = [];
      console.error("⚠ 尚未 start 就呼叫 stage，已補建骨架");
    }
    recordStage(data, name);
    break;
  }

  case "set": {
    if (!data.date) {
      data.date = today();
      data.status = data.status || "in_progress";
      console.error("⚠ 尚未 start 就呼叫 set，已補建骨架");
    }
    const map = {
      slug: "slug",
      bundle: "bundle",
      style: "style",
      url: "url",
      task: "task",
      why: "why",
      screenshot: "screenshot",
      "verify-status": "verify_status",
      error: "error",
    };
    for (const [flag, field] of Object.entries(map)) {
      if (args[flag] !== undefined) data[field] = args[flag];
    }
    if (args.highlight) {
      data.highlights = (data.highlights || []).concat(args.highlight);
    }
    if (args.warning) {
      data.warnings_handled = (data.warnings_handled || []).concat(args.warning);
    }
    data.updatedAt = nowIso();
    break;
  }

  case "done": {
    data.status = "completed";
    recordStage(data, "done");
    data.finishedAt = nowIso();
    break;
  }

  case "fail": {
    // 失敗前停在哪一步才是有用的資訊。
    // 舊寫法把 stage 蓋成 "failed"，推播印出「死在階段：failed」——
    // 是廢話，等於沒告訴任何人問題在哪。
    data.failedAtStage = data.stage || null;
    data.status = "failed";
    data.error = args.error || "（未說明）";
    recordStage(data, "failed");
    data.stage = data.failedAtStage; // stage 保留最後一個真實階段
    data.finishedAt = nowIso();
    break;
  }

  case "show": {
    console.log(JSON.stringify(data, null, 2));
    process.exit(0);
  }

  default:
    console.error(`未知指令：${cmd}`);
    process.exit(2);
}

writeHandoff(data);
console.log(
  `✔ handoff ${cmd}${args._[1] ? " " + args._[1] : ""} → ` +
    `status=${data.status} stage=${data.stage || "-"} bundle=${data.bundle || "-"}`
);
