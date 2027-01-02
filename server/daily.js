// The daily copy of the online database: what the Mac is asked to do, and which copies may go
const KEEP = 30

/** The copies beyond the newest 30, by the day in their name. Any other file is left alone */
export const oldOnes = (files) =>
  files
    .filter((name) => /^cloud-\d{4}-\d\d-\d\d\.sql$/.test(name))
    .sort()
    .slice(0, -KEEP)

const safe = (words) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;')

/** For launchd, which runs programs by the clock on a Mac; one missed while it slept is run when it wakes */
export const schedule = ({ node, script, log }) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>madhil.backup</string>
  <key>ProgramArguments</key><array>
    <string>${safe(node)}</string><string>--disable-warning=ExperimentalWarning</string><string>${safe(script)}</string><string>daily</string>
  </array>
  <key>EnvironmentVariables</key><dict>
    <key>PATH</key><string>${safe(node.replace(/\/[^/]*$/, ''))}:/usr/bin:/bin</string>
    <key>CI</key><string>1</string>
    <key>WRANGLER_SEND_METRICS</key><string>false</string>
  </dict>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>11</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardOutPath</key><string>${safe(log)}</string>
  <key>StandardErrorPath</key><string>${safe(log)}</string>
</dict></plist>
`
