# The phone: one that's on this image already, or the first ordinary iPhone there is, on the newest iOS.
mkdir -p "$RUNNER_TEMP/out/start"
udid=$(xcrun simctl list devices available -j | WANT="$(cat .try/kind 2>/dev/null)" node -e '
const d=JSON.parse(require("fs").readFileSync(0)).devices, v=(k)=>(/iOS-([\d-]+)$/.exec(k)||[])[1], all=Object.entries(d).filter(([k])=>v(k)).sort((a,b)=>v(b[0]).localeCompare(v(a[0]),undefined,{numeric:true}));
const names=[process.env.WANT,"iPhone 17e","iPhone 16e","iPhone 17","iPhone 16","iPhone 15"].filter(Boolean);
for(const [k,list] of all) for(const n of names){const it=list.find((x)=>x.name===n); if(it){console.error(n,k,it.state);console.log(it.udid);process.exit();}}')
echo "$udid" > "$RUNNER_TEMP/udid"; time xcrun simctl boot "$udid"; time perl -e 'alarm shift; exec @ARGV' 420 xcrun simctl bootstatus "$udid" -b | tail -2
xcrun simctl list runtimes; uptime
