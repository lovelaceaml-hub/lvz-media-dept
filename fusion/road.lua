-- Native Fusion road insert. Append to base.lua. Optional globals: ROAD_SEED,
-- ROAD_STOP, ROAD_DATE, ROAD_CORAL, ROAD_MINT (RGB arrays).
local seed=tonumber(ROAD_SEED) or 1
local coral=ROAD_CORAL or {0.98,0.28,0.30}
local mint=ROAD_MINT or {0.32,0.90,0.71}
local gold={1.0,0.72,0.23}
local ink={0.055,0.192,0.274}
local cream={1.0,0.94,0.79}
local glass={0.20,0.67,0.77}
local serial=0
local function rn(s) serial=serial+1; return 'Road_'..serial..'_'..s end
local function solid(s,c,a)
 return bg(rn(s),c[1],c[2],c[3],a or 1,(serial%12)*1.1,math.floor(serial/12)*0.7)
end
local function combine(a,b)
 return merge(rn('Merge'),a,b,(serial%12)*1.1,math.floor(serial/12)*0.7)
end
local function oval(s,c,x,y,w,h,alpha)
 local b=solid(s,c,alpha)
 local m=node('EllipseMask',rn('Oval'),0,0)
 m:SetInput('Width',w);m:SetInput('Height',h*.5625);m.Center={x,y}
 b:ConnectInput('EffectMask',m);return b
end
local function box(s,c,x,y,w,h,rad,alpha)
 return matte(rn(s),x,y,w,h,rad or 0,c[1],c[2],c[3],alpha or 1,0,0)
end
-- Polygon coordinates are normalized Fusion coordinates, with origin at lower left.
-- Fall back to a bounding rectangle on older hosts lacking the Polyline constructor.
local function poly(s,c,pts,alpha)
 local b=solid(s,c,alpha)
 local m=node('PolylineMask',rn('Poly'),0,0)
 local p={Closed=true}
 for i,v in ipairs(pts) do p[i]={X=v[1]-.5,Y=v[2]-.5,Linear=true,LX=0,LY=0,RX=0,RY=0} end
 local ok=pcall(function() m:SetInput('Polyline',p) end)
 if not ok then
  local l,r,lo,hi=1,0,1,0
  for _,v in ipairs(pts) do l=math.min(l,v[1]);r=math.max(r,v[1]);lo=math.min(lo,v[2]);hi=math.max(hi,v[2]) end
  local f=node('RectangleMask',rn('PolyFallback'),0,0)
  f:SetInput('Width',math.max(0.001,r-l));f:SetInput('Height',math.max(0.001,hi-lo));f.Center={(l+r)/2,(lo+hi)/2}
  m=f
 end
 b:ConnectInput('EffectMask',m);return b
end
local function P(a,c,pts) return combine(a,poly('Face',c,pts)) end
local function O(a,c,x,y,w,h,alpha) return combine(a,oval('Detail',c,x,y,w,h,alpha)) end
local function B(a,c,x,y,w,h,r,alpha) return combine(a,box('Detail',c,x,y,w,h,r,alpha)) end
local canvas=solid('Night',ink)
canvas=O(canvas,{0.12,0.23,0.34},0.78,0.79,0.24,0.40)
canvas=O(canvas,gold,0.78,0.79,0.10,0.178)
canvas=O(canvas,cream,0.77,0.81,0.065,0.115,0.48)
canvas=P(canvas,{.128,.255,.361},{{0,.688},{0,.795},{.091,.825},{.151,.73},{.294,.788},{.415,.735},{.481,.783},{.544,.722},{.712,.753},{.776,.719},{.886,.775},{1,.806},{1,.689}})
canvas=P(canvas,{.195,.461,.482},{{0,.689},{0,.742},{.068,.773},{.175,.724},{.254,.752},{.348,.706},{.455,.743},{.572,.687},{.721,.715},{.91,.735},{1,.798},{1,.687}})
for i=1,14 do
 local x=.253+i*.0354
 local h=.022+.021*((7*i+2)%5)
 canvas=B(canvas,{.019,.1,.163},x,.69+h/2,.033,h,.004)
 if i%3==0 then canvas=B(canvas,gold,x,.695+.7*h,.017,.004,.05) end
end
canvas=B(canvas,{.035,.163,.221},.492,.727,.015,.085,.1)
canvas=O(canvas,cream,.492,.764,.027,.016)
canvas=B(canvas,cream,.492,.773,.0017,.018,.05)
canvas=combine(canvas,poly('Ground',{0.09,0.274,0.303},{{0,0},{1,0},{1,0.69},{0,0.69}}))
local function bend(q) return 0.105*(1-q)^2 end
local function point(x,d)
 local q=1/(1+math.max(-0.9,d)*0.22)
 return 0.5+bend(q)+x*0.36*q,0.69-0.72*q,q
end
local function roadedge(x)
 local a={}
 for i=0,12 do local q=1-i/12; a[#a+1]={0.5+bend(q)+x*0.36*q,0.69-0.72*q} end
 return a
end
local function ribbon(c,l,r)
 local a=roadedge(l);local b=roadedge(r)
 for i=#b,1,-1 do a[#a+1]=b[i] end
 return poly('RoadSurface',c,a)
end
canvas=combine(canvas,ribbon({0.225,0.35,0.382},-1.10,1.10))
canvas=combine(canvas,ribbon({0.045,0.091,0.15},-1,1))
canvas=combine(canvas,ribbon(gold,-0.97,-0.945))
canvas=combine(canvas,ribbon(gold,0.945,0.97))
canvas=combine(canvas,ribbon({0.20,0.32,0.37},-0.035,0.035))

-- Reusable models, centered at (0.5,0.5), instanced with native Transform.
local clear=solid('Clear',{0,0,0},0)
local house=O(clear,ink,0.50,0.405,0.18,0.036,0.65)
house=P(house,{0.13,0.42,0.43},{{0.435,0.415},{0.515,0.43},{0.515,0.575},{0.435,0.56}})
house=P(house,mint,{{0.515,0.43},{0.557,0.405},{0.557,0.55},{0.515,0.575}})
house=P(house,cream,{{0.435,0.56},{0.478,0.585},{0.557,0.55},{0.515,0.575}})
for row=0,2 do
 for col=0,1 do
  house=B(house,gold,0.454+col*0.033,0.46+row*0.031,0.019,0.013,0.16)
 end
end
local tree=O(clear,ink,0.5,0.448,0.09,0.022,0.7)
tree=B(tree,{0.47,0.27,0.15},0.5,0.48,0.012,0.071,0.2)
tree=O(tree,{0.10,0.44,0.36},0.5,0.535,0.083,0.095)
tree=P(tree,mint,{{0.46,0.527},{0.475,0.567},{0.508,0.58},{0.535,0.552},{0.505,0.524}})
tree=O(tree,cream,0.483,0.552,0.014,0.014,0.8)
local landmark=O(clear,ink,0.5,0.422,0.17,0.037,0.7)
landmark=P(landmark,{0.15,0.40,0.43},{{0.43,0.43},{0.52,0.415},{0.57,0.434},{0.48,0.45}})
landmark=O(landmark,mint,0.50,0.516,0.11,0.17)
landmark=O(landmark,ink,0.50,0.518,0.070,0.115)
landmark=O(landmark,gold,0.515,0.56,0.026,0.045)
local dash=B(clear,gold,0.5,0.5,0.014,0.040,0.3)
local function instance(model,label,keys)
 local tr=node('Transform',rn(label),0,0)
 tr:ConnectInput('Input',model)
 local centers={};local sizes={}
 for _,k in ipairs(keys) do centers[#centers+1]={k[1],k[2],k[3]};sizes[#sizes+1]={k[1],k[4]} end
 slide(tr,centers);anim(tr,'Size',sizes)
 return tr
end
-- Project the scenery at each sampled frame. Close objects pass faster because
-- the projection grows nonlinearly as the camera approaches.
local function motion(x,d,scale)
 local k={}
 for f=0,114,6 do
  local u=f/114
  local travel=6.3*(0.55*u+0.45*ease(u))
  local sx,sy,q=point(x,d-travel)
  k[#k+1]={f,sx,sy,math.max(0.015,scale*q/0.68)}
 end
 return k
end
-- Far objects first. Seed changes the alternating skyline without changing layout.
for i=7,1,-1 do
 local d=5+i*3.6
 for side=-1,1,2 do
  local x=side*(1.35+0.16*((i+seed)%3))
  local model=((i+seed)%3==0) and house or tree
  canvas=combine(canvas,instance(model,'Scenery',motion(x,d,model==house and 0.9 or 0.72)))
 end
end
for side=-1,1,2 do
 canvas=combine(canvas,instance(tree,'ForegroundTree',motion(side*1.55,4.8,0.76)))
end
canvas=combine(canvas,instance(landmark,'RoadsideSculpture',motion(1.15,6.2,0.98)))
for i=9,1,-1 do
 local d=1.6+i*1.6
 local k={}
 for f=0,114,6 do
  local u=f/114;local travel=6.3*(0.55*u+0.45*ease(u))
  local sx,sy,q=point(-0.17,d-travel)
  k[#k+1]={f,sx,sy,math.max(0.01,q*q*1.35)}
 end
 canvas=combine(canvas,instance(dash,'RouteMark',k))
end
-- Car body, wheels, hood and glass are separate editable native layers.
local car=O(clear,{.009,.025,.06},0.51,0.153,0.23,0.053,0.72)
for _,x in ipairs({0.434,0.586}) do
 for _,y in ipairs({0.176,0.228}) do
  car=O(car,{0.018,0.027,0.055},x,y,0.025,0.048)
  car=O(car,{0.24,0.40,0.46},x,y,0.015,0.032)
  car=O(car,cream,x,y,0.007,0.014)
 end
end
car=P(car,{0.52,0.09,0.17},{{0.419,0.194},{0.438,0.166},{0.582,0.166},{0.602,0.194},{0.588,0.273},{0.441,0.273}})
car=P(car,coral,{{0.419,0.209},{0.445,0.249},{0.576,0.249},{0.602,0.209},{0.578,0.184},{0.443,0.184}})
car=P(car,{0.99,0.48,0.39},{{0.445,0.249},{0.457,0.278},{0.564,0.278},{0.576,0.249}})
car=P(car,{0.53,0.13,0.21},{{0.445,0.249},{0.455,0.294},{0.563,0.294},{0.576,0.249}})
car=P(car,glass,{{0.451,0.256},{0.461,0.288},{0.558,0.288},{0.570,0.256}})
car=P(car,{0.60,0.92,0.88},{{0.462,0.285},{0.492,0.285},{0.474,0.259},{0.454,0.259}})
car=P(car,coral,{{0.455,0.294},{0.467,0.302},{0.552,0.302},{0.563,0.294}})
car=P(car,{1.0,0.64,0.48},{{0.447,0.239},{0.467,0.247},{0.548,0.247},{0.569,0.239}})
car=B(car,ink,0.51,0.183,0.11,0.013,0.35)
car=B(car,gold,0.447,0.201,0.034,0.017,0.35)
car=B(car,gold,0.573,0.201,0.034,0.017,0.35)
car=B(car,cream,0.51,0.178,0.12,0.006,0.3)
-- The body is fixed to the tracking camera, with a tiny suspension settle.
car=B(car,cream,.509,.192,.046,.023,.28)
car=B(car,ink,.509,.192,.023,.004,.14)
car=B(car,coral,.422,.254,.02,.011,.36)
car=B(car,coral,.596,.254,.02,.011,.36)
local bounce=node('Transform',rn('CarSuspension'),0,0)
bounce:ConnectInput('Input',car)
local bkeys={}
for f=0,114,6 do bkeys[#bkeys+1]={f,0.5,0.5+0.0025*math.sin(f*0.22)} end
slide(bounce,bkeys)
canvas=combine(canvas,bounce)
-- Anchor the leader to the tracked car. Keep the text on a separate plane.
canvas=B(canvas,{.005,.031,.074},.356,.467,.153,.101,.24,.947)
canvas=combine(canvas,poly('Leader',gold,{{0.509,0.306},{0.511,0.306},{0.511,0.351},{0.399,0.418},{0.398,0.416},{0.509,0.349}}))
canvas=O(canvas,gold,0.51,0.307,0.012,0.021)
local stop=ROAD_STOP or 'CITY'
local date=ROAD_DATE or 'OUR CITY'
local title=words(rn('StandingTitle'),'Off to our next stop',0.040,0.50,0.912,'Avenir Next','Bold',cream[1],cream[2],cream[3],0,0)
local stopText=words(rn('Stop'),stop,0.035,0.356,0.485,'Avenir Next','Bold',cream[1],cream[2],cream[3],0,0)
local dateText=words(rn('Date'),date,0.019,0.356,0.444,'Avenir Next','Regular',mint[1],mint[2],mint[3],0,0)
local tagline=words("RoadGospel","A day in the city",.047,.50,.817,"Baskerville","Italic",1,.83,.407,10,8)
canvas=combine(canvas,tagline);canvas=combine(canvas,title);canvas=combine(canvas,stopText);canvas=combine(canvas,dateText)
outlet():ConnectInput('Input',canvas)
return 'Road insert connected'
