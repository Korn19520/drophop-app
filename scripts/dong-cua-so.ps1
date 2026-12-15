# Gửi WM_CLOSE vào cửa sổ DropHop (giống bấm nút X) rồi báo cửa sổ còn hiện không. Dùng cho scripts/kiem-cdp.mjs.
Add-Type -Name W -Namespace U -MemberDefinition @'
[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern System.IntPtr FindWindow(string c, string t);
[DllImport("user32.dll")] public static extern bool PostMessage(System.IntPtr h, uint m, System.IntPtr w, System.IntPtr l);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(System.IntPtr h);
'@
$h = (Get-Process electron,DropHop -ErrorAction SilentlyContinue | Where-Object MainWindowTitle -eq "DropHop" | Select-Object -First 1).MainWindowHandle
"hwnd=$h visible=$([U.W]::IsWindowVisible($h))"
if ($args[0] -eq 'dong') { [U.W]::PostMessage($h, 0x10, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null; Start-Sleep -Milliseconds 800; "sau: visible=$([U.W]::IsWindowVisible($h))" }
