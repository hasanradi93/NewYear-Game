// On Windows the emulator's Java program sometimes keeps running after the tests. Stop it, and only it.
import { spawnSync } from 'node:child_process';

export function stopLocalDatabase() {
  if (process.platform !== 'win32') return;
  const find = "Get-CimInstance Win32_Process -Filter \"Name='java.exe'\" | Where-Object { $_.CommandLine -like '*cloud-firestore-emulator*' -and $_.CommandLine -like '*demo-newyear-game*' }";
  spawnSync('powershell', ['-NoProfile', '-Command', `${find} | ForEach-Object { Stop-Process -Id $_.ProcessId -Confirm:$false }`], { stdio: 'ignore' });
}
