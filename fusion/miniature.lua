local src=node("MediaIn","MiniRoad",0,-4)
src.MediaSource="MediaPool";src.MediaID="__P15__"
src.GlobalIn=0;src.ClipTimeStart=0
local function travel(input,name,amount,x,y)
 local tr=node("Transform",name,x,y)
 tr:ConnectInput("Input",input)
 local keys={}
 for f=0,95,5 do
  local u=ease(f/95)
  keys[#keys+1]={f,0.5+amount*u,0.5+amount*0.18*u}
 end
 keys[#keys+1]={95,0.5+amount,0.5+amount*0.18}
 slide(tr,keys)
 anim(tr,"Size",{{0,1},{12,1+amount*0.10},{24,1+amount*0.33},{48,1+amount*0.70},{72,1+amount*0.94},{95,1+amount}})
 return tr
end
local road=travel(src,"MiniRoadPush",0.035,1,-4)
local last=road
-- A soft focus band leaves the center of the source road clear.
local soft=node("Blur","MiniOpticalSoft",2,-5)
soft:ConnectInput("Input",road)
soft:SetInput("XBlurSize",3.2);soft:SetInput("YBlurSize",3.2)
local upper=rect("MiniFocusFar",1.5,0.36,0.5,0.98,0,3,-6)
upper:SetInput("SoftEdge",0.12)
local lower=rect("MiniFocusNear",1.5,0.32,0.5,0.02,0,3,-8)
lower:SetInput("SoftEdge",0.10)
local far=merge("MiniFarFocus",last,soft,4,-4)
far:ConnectInput("EffectMask",upper)
local near=merge("MiniNearFocus",far,soft,5,-4)
near:ConnectInput("EffectMask",lower)
last=near
local function polygon(tag,pts,col,alpha,x,y)
 local m=node("PolylineMask",tag.."Mask",x,y-1)
 local p={}
 for _,v in ipairs(pts) do p[#p+1]={X=v[1],Y=v[2],Linear=true} end
 m.Polyline=Polyline{Flags={Closed=true},Points=p}
 local c=bg(tag.."Fill",col[1],col[2],col[3],alpha,x,y)
 c:ConnectInput("EffectMask",m)
 return c
end
local roof={0.73,0.75,0.68}
local left={0.35,0.42,0.43}
local right={0.47,0.53,0.52}
local shadow={0.11,0.16,0.19}
local function building(tag,x,y,w,d,h,px,py)
 local a={x-w,y};local b={x,y+d};local c={x+w,y};local e={x,y-d}
 local at={a[1],a[2]+h};local bt={b[1],b[2]+h}
 local ct={c[1],c[2]+h};local et={e[1],e[2]+h}
 local sh=polygon(tag.."Shadow",{{x-w*0.9,y},{x,y-d},{x+w*1.75,y-d*1.15},{x+w*0.75,y+d*0.35}},shadow,0.32,px,py)
 local l=polygon(tag.."Left",{a,b,bt,at},left,0.94,px+1,py)
 local r=polygon(tag.."Right",{b,c,ct,bt},right,0.94,px+2,py)
 local t=polygon(tag.."Roof",{at,bt,ct,et},roof,0.98,px+3,py)
 local g=merge(tag.."A",sh,l,px+4,py)
 g=merge(tag.."B",g,r,px+5,py)
 return merge(tag.."C",g,t,px+6,py)
end
-- Architectural models sit outside the road's central sightline.
local back=building("MiniFar01",0.16,0.77,0.034,0.018,0.065,6,-8)
local b2=building("MiniFar02",0.26,0.83,0.027,0.015,0.048,6,-12)
back=merge("MiniFarGroup",back,b2,13,-8)
back=travel(back,"MiniFarParallax",0.018,14,-8)
last=merge("MiniFarComposite",last,back,6,-4)
local mid=building("MiniMid01",0.85,0.63,0.040,0.021,0.082,6,-16)
local m2=building("MiniMid02",0.93,0.55,0.028,0.016,0.052,6,-20)
mid=merge("MiniMidGroup",mid,m2,13,-16)
mid=travel(mid,"MiniMidParallax",0.035,14,-16)
last=merge("MiniMidComposite",last,mid,7,-4)
local front=building("MiniNear01",0.12,0.23,0.065,0.030,0.10,6,-24)
local f2=building("MiniNear02",0.23,0.17,0.040,0.020,0.07,6,-28)
front=merge("MiniNearGroup",front,f2,13,-24)
front=travel(front,"MiniNearParallax",0.060,14,-24)
local compNear=merge("MiniNearComposite",last,front,8,-4)
last=compNear
-- A restrained moving wash stays above the models, away from the road.
local gl=matte("MiniSun",0.0,0.94,0.42,0.08,0.04,0.93,0.78,0.54,0.055,9,-5)
slide(comp:FindTool("MiniSunBox"),{{0,0.12,0.94},{24,0.20,0.94},{48,0.31,0.94},{72,0.40,0.94},{95,0.48,0.94}})
local lit=merge("MiniSunComposite",last,gl,10,-4)
last=lit
local o=outlet()
o:ConnectInput("Input",last)
return "Miniature city journey"

