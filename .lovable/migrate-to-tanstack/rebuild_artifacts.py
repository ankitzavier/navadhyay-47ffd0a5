# Rebuilds the auth-wrapper inventory (as returned by the inventory subagent) and the coverage table.
import re,json,os
bak='/tmp/migrate-to-tanstack/App.tsx.bak'
L=open(bak).read().split('\n')
beh={"PremiumGate":"redirects users without an active Owner Plan to /admin/subscription?locked=1, with a master-admin bypass",
"AdminRoute":"redirects unauthenticated users to /auth and enforces admin role, account-block, and library/onboarding checks",
"StudentRoute":"redirects unauthenticated users to /auth and enforces student role; blocks blocked accounts",
"AuthedRoute":"redirects unauthenticated users to /auth and requires a role; blocks blocked accounts",
"AdminSubscriptionGate":"no-op passthrough used only inside AdminRoute; always renders children"}
ws=[]
for n,b in beh.items():
    us=[{"file":bak,"line":i+1,"openingTag":"<%s>"%n,"props":[],"context":l.strip()} for i,l in enumerate(L) if "<%s>"%n in l]
    ws.append({"name":n,"file":bak,"behavior":b,"props":[],"usages":us})
inv={"library":"custom","wrappers":ws,"notes":[
 "Authentication uses the project custom useAuth hook (Supabase JS is present, but no @supabase/auth-* dependency is listed).",
 "NeedsRoleCheck has auth-dependent conditional rendering but has no JSX opening-tag usages. AdminOnboardingRoute is a page-level route component rather than a children/Outlet wrapper and was excluded.",
 "AdminSubscriptionGate was excluded by the subagent as a no-op and added after verify_wrapper_tags flagged its name pattern; it is used only inside AdminRoute, which moved verbatim to src/components/routing/RouteGuards.tsx."]}
json.dump(inv,open('/tmp/migrate-to-tanstack/auth-wrapper-inventory.json','w'),indent=1)
names=["PremiumGate","AdminRoute","StudentRoute","AuthedRoute"]
def conv(s): return '$' if s=='*' else '$'+s[1:] if s.startswith(':') else '['+s+']' if s.startswith('.') else s
routes=[(m.group(1),m.group(2),i+1) for i,l in enumerate(L) for m in [re.match(r'\s*<Route path="([^"]+)" element=\{(.*)\} />\s*$',l)] if m and m.group(1)!='*']
paths=[r[0] for r in routes]; cov=[]
for p,el,ln in routes:
    segs=[conv(x) for x in p.split('/') if x]
    kids=any(q!=p and q.startswith(p.rstrip('/')+'/') for q in paths)
    f='index.tsx' if p=='/' else '/'.join(segs)+('/index.tsx' if kids else '.tsx')
    assert os.path.exists('src/routes/'+f),f
    w=[]
    for t in re.findall(r'<([A-Z]\w*)',el):
        if t in names and t not in [x['name'] for x in w]:
            w.append({"name":t,"openingTag":"<%s>"%t,"props":[],"sourceUsage":{"file":bak,"line":ln,"openingTag":"<%s>"%t}})
    cov.append({"routePath":p,"routeFile":'src/routes/'+f,"wrappers":w})
json.dump(cov,open('/tmp/migrate-to-tanstack/wrapper-coverage.json','w'),indent=1)
print(len(ws),[len(w['usages']) for w in ws],len(cov))
