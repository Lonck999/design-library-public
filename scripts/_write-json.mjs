/**
 * _write-json.mjs — 原子寫入 JSON
 *
 * 為什麼要這支（2026-09-09）：
 *   probe-* 全都用 `writeFile(目標路徑, JSON.stringify(...))` 直接寫。
 *   行程在寫檔中途被中斷（Ctrl-C、pkill、逾時被 kill、機器休眠）時，
 *   目標檔會停在「已清空但還沒寫完」的狀態 —— **0 bytes**。
 *
 *   實際發生：我用 pkill 清瀏覽器行程時連帶砍掉背景的 probe，
 *   `captures/aeon/responsive.json` 變成 0 bytes，
 *   下一支讀它的工具直接 `JSONDecodeError` 爆掉。
 *
 *   ⚠ 更糟的情況是「截斷但仍是合法 JSON」——
 *     那不會爆，只會少資料，而且沒有任何訊號。
 *
 * 做法：先寫暫存檔，再 rename 覆蓋。
 *   rename 在同一個檔案系統內是原子操作 ——
 *   任何時刻讀到的目標檔，要嘛是舊的完整內容，要嘛是新的完整內容，
 *   不存在「寫到一半」的中間狀態。
 */
import { writeFile, rename, unlink } from 'node:fs/promises';

/**
 * @param {string} filePath 目標檔案路徑
 * @param {any}    data     要序列化的資料
 */
export async function writeJSONAtomic(filePath, data) {
  const json = JSON.stringify(data, null, 2);

  /* 空資料是有意義的結果（例如「沒有有效斷點」），不擋。
     但 undefined / 序列化失敗要當場報錯，不要寫出 "undefined" 這種字串。 */
  if (typeof json !== 'string') {
    throw new Error(`writeJSONAtomic: 無法序列化 ${filePath} 的資料`);
  }

  /* 暫存檔帶 pid，避免同時跑多支 probe 時互相蓋掉 */
  const tmp = `${filePath}.${process.pid}.tmp`;
  try {
    await writeFile(tmp, json);
    await rename(tmp, filePath);
  } catch (e) {
    await unlink(tmp).catch(() => {});
    throw e;
  }
}
